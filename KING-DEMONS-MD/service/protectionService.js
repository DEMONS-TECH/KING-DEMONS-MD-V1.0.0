
'use strict';

const settingsStore = require('../src/settingsStore');
const config = require('../config');
const pino = require('pino');

const {
    downloadMediaMessage
} = require('@whiskeysockets/baileys');

class ProtectionService {
    constructor(sessionId = 'default') {
        this.socket = null;
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(sessionId);

        // Cache pou evite verifye menm gwoup la twòp fwa.
        this.groupCache = new Map();

        // Swivi mesaj chak manm.
        this.userActivity = new Map();

        // Evite trete menm mesaj la de fwa.
        this.processedMessages = new Set();

        // Evite voye twòp avètisman bay menm manm nan.
        this.warningCooldown = new Map();

        // ANTI DELETE
        this.deletedMessageCache = new Map();
        this.processedRevokes = new Set();

        this.messageCacheLimit = 500;
        this.messageCacheTTL = 24 * 60 * 60 * 1000;
        this.mediaLogger = pino({ level: 'silent' });

        this.MESSAGE_WINDOW = 30000;
        this.REPEAT_WINDOW = 60000;
        this.GROUP_CACHE_TIME = 30000;
        this.WARNING_COOLDOWN = 15000;
    }

    setSocket(socket) {
        this.socket = socket;
    }

    getSettings() {
        return this.settings.readSettings() || {};
    }

    setSessionId(sessionId) {
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(sessionId);
    }

    getAutomationSettings() {
        return this.getSettings().automation || {};
    }

    normalizeText(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();
    }

    extractText(message) {
        const content =
            message?.message?.ephemeralMessage?.message ||
            message?.message?.viewOnceMessage?.message ||
            message?.message?.viewOnceMessageV2?.message ||
            message?.message?.documentWithCaptionMessage?.message ||
            message?.message ||
            {};

        return (
            content.conversation ||
            content.extendedTextMessage?.text ||
            content.imageMessage?.caption ||
            content.videoMessage?.caption ||
            content.documentMessage?.caption ||
            content.buttonsResponseMessage?.selectedDisplayText ||
            content.listResponseMessage?.title ||
            ''
        );
    }

    getSenderNumber(sender) {
        return String(sender || '')
            .split('@')[0]
            .split(':')[0]
            .replace(/\D/g, '');
    }

    async getGroupMetadata(jid) {
        const cached = this.groupCache.get(jid);

        if (
            cached &&
            Date.now() - cached.time < this.GROUP_CACHE_TIME
        ) {
            return cached.metadata;
        }

        const metadata = await this.socket.groupMetadata(jid);

        this.groupCache.set(jid, {
            metadata,
            time: Date.now()
        });

        return metadata;
    }

    async getGroupRoles(jid, sender) {
        try {
            const metadata = await this.getGroupMetadata(jid);

            const botNumber = this.getSenderNumber(
                this.socket.user?.id
            );

            const senderNumber = this.getSenderNumber(sender);

            const bot = metadata.participants.find(
                participant =>
                    this.getSenderNumber(participant.id) === botNumber
            );

            const member = metadata.participants.find(
                participant =>
                    this.getSenderNumber(participant.id) === senderNumber
            );

            return {
                metadata,
                botIsAdmin: Boolean(
                    bot &&
                    ['admin', 'superadmin'].includes(bot.admin)
                ),
                senderIsAdmin: Boolean(
                    member &&
                    ['admin', 'superadmin'].includes(member.admin)
                )
            };

        } catch (error) {
            console.error('[PROTECTION GROUP]', error.message);

            return {
                metadata: null,
                botIsAdmin: false,
                senderIsAdmin: false
            };
        }
    }

    isOwner(sender) {
        const ownerNumber = this.getSenderNumber(
            this.getSettings().ownerNumber ||
            config.OWNER_NUMBER
        );

        return Boolean(
            ownerNumber &&
            this.getSenderNumber(sender) === ownerNumber
        );
    }

    isLink(text) {
        return /(?:https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/|t\.me\/|bit\.ly\/|tinyurl\.com\/)/i
            .test(text);
    }

    getActivityKey(jid, sender) {
        return `${jid}:${sender}`;
    }

    getActivity(jid, sender) {
        const key = this.getActivityKey(jid, sender);

        if (!this.userActivity.has(key)) {
            this.userActivity.set(key, {
                messages: [],
                lastMessage: '',
                lastTime: 0,
                repeated: 0,
                intervals: []
            });
        }

        return this.userActivity.get(key);
    }

    analyzeActivity(jid, sender, text) {
        const now = Date.now();
        const normalized = this.normalizeText(text);

        const activity = this.getActivity(jid, sender);

        activity.messages = activity.messages.filter(
            item => now - item.time < this.MESSAGE_WINDOW
        );

        activity.intervals = activity.intervals.slice(-8);

        if (activity.lastTime) {
            activity.intervals.push(now - activity.lastTime);
        }

        if (normalized && normalized === activity.lastMessage) {
            activity.repeated++;
        } else {
            activity.repeated = 0;
        }

        activity.messages.push({
            text: normalized,
            time: now
        });

        activity.lastMessage = normalized;
        activity.lastTime = now;

        return {
            messageCount: activity.messages.length,
            repeated: activity.repeated,
            intervals: [...activity.intervals]
        };
    }

    analyzeBot(message, activity) {
        const text = this.extractText(message);
        const normalized = this.normalizeText(text);

        let score = 0;
        const reasons = [];

        if (!normalized) {
            return { score, reasons };
        }

        const automaticPatterns = [
            /merci.{0,20}(?:message|contact|patience)/i,
            /nous avons bien reçu/i,
            /votre demande.{0,30}(?:reçu|traitée)/i,
            /je suis un bot/i,
            /je suis un robot/i,
            /réponse automatique/i,
            /automated response/i,
            /this is an automated message/i,
            /currently unavailable.{0,30}message/i
        ];

        if (automaticPatterns.some(pattern => pattern.test(text))) {
            score += 1;
            reasons.push('Réponse ressemblant à une réponse automatique');
        }

        const botSignatures = [
            /powered by.{1,60}/i,
            /created by.{1,60}/i,
            /bot by.{1,60}/i,
            /bot name\s*:/i,
            /bot owner\s*:/i,
            /whatsapp bot/i,
            /automated by/i,
            /tech by.{1,60}/i,
            /ᴘᴏᴡᴇʀᴇᴅ ʙʏ/i,
            /ʙᴏᴛ ɴᴀᴍᴇ/i,
            /ᴛᴇᴄʜ ʙʏ/i
        ];

        if (botSignatures.some(pattern => pattern.test(text))) {
            score += 2;
            reasons.push('Signature ou footer de bot');
        }

        const commandPattern =
            /(?:^|\s)[.!/#](?:menu|ping|play|song|video|sticker|alive|help|owner|info|bot)(?:\s|$)/i;

        if (commandPattern.test(text)) {
            score += 1;
            reasons.push('Commande automatisée détectée');
        }

        if (activity.repeated >= 2) {
            score += 2;
            reasons.push('Messages identiques répétés');
        }

        const intervals = activity.intervals;

        if (intervals.length >= 4) {
            const average =
                intervals.reduce((sum, value) => sum + value, 0) /
                intervals.length;

            const variance =
                intervals.reduce(
                    (sum, value) => sum + Math.pow(value - average, 2),
                    0
                ) / intervals.length;

            const deviation = Math.sqrt(variance);

            if (
                average >= 1000 &&
                average <= 60000 &&
                deviation / average < 0.12
            ) {
                score += 2;
                reasons.push('Rythme de réponse anormalement régulier');
            }
        }

        if (activity.messageCount >= 12) {
            score += 1;
            reasons.push('Fréquence élevée de messages');
        }

        return {
            score,
            reasons
        };
    }

    async deleteMessage(jid, messageKey) {
        if (!this.socket) return false;

        try {
            await this.socket.sendMessage(jid, {
                delete: messageKey
            });

            return true;

        } catch (error) {
            console.error('[PROTECTION DELETE]', error.message);
            return false;
        }
    }

    async warnMember(jid, sender, reason) {
        const key = `${jid}:${sender}`;
        const now = Date.now();

        const lastWarning = this.warningCooldown.get(key) || 0;

        if (now - lastWarning < this.WARNING_COOLDOWN) {
            return false;
        }

        this.warningCooldown.set(key, now);

        try {
            await this.socket.sendMessage(jid, {
                text:
                    `⚠️ @${this.getSenderNumber(sender)}\n` +
                    `Mesaj suspect détecté.\n` +
                    `Raison : ${reason}\n` +
                    `Merci de respecter les règles du groupe.`,
                mentions: [sender]
            });

            return true;

        } catch (error) {
            console.error('[PROTECTION WARNING]', error.message);
            return false;
        }
    }

    async kickMember(jid, sender) {
        if (!this.socket) return false;

        try {
            await this.socket.groupParticipantsUpdate(
                jid,
                [sender],
                'remove'
            );

            console.log('[ANTI BOT] Member removed:', sender);

            return true;

        } catch (error) {
            console.error('[ANTI BOT KICK]', error.message);
            return false;
        }
    }

    // ==========================================
    // ANTI DELETE - MESSAGE CACHE
    // ==========================================

    getAntiDeleteSettings() {
        return this.getAutomationSettings().antiDelete || {};
    }

    getDeleteCacheKey(jid, messageId) {
        return `${jid}:${messageId}`;
    }

    cacheMessage(message) {
        if (!this.socket || !message?.key?.id) return false;

        const key = message.key;
        const jid = key.remoteJid;

        if (!jid || jid === 'status@broadcast') return false;
        if (key.fromMe) return false;

        const settings = this.getAntiDeleteSettings();

        if (settings.enabled !== true) return false;

        const mode = settings.mode || 'all';
        const isGroup = jid.endsWith('@g.us');

        if (mode === 'group' && !isGroup) return false;
        if (mode === 'private' && isGroup) return false;

        const cacheKey = this.getDeleteCacheKey(jid, key.id);

        this.deletedMessageCache.set(cacheKey, {
            message,
            time: Date.now()
        });

        this.cleanDeletedMessageCache();

        return true;
    }

    cleanDeletedMessageCache() {
        const now = Date.now();

        for (const [key, item] of this.deletedMessageCache) {
            if (now - item.time > this.messageCacheTTL) {
                this.deletedMessageCache.delete(key);
            }
        }

        while (
            this.deletedMessageCache.size > this.messageCacheLimit
        ) {
            const oldest = this.deletedMessageCache.keys().next().value;
            this.deletedMessageCache.delete(oldest);
        }
    }

    getOriginalContent(message) {
        let content = message?.message || {};

        for (let i = 0; i < 5; i++) {
            const nested =
                content.ephemeralMessage?.message ||
                content.viewOnceMessage?.message ||
                content.viewOnceMessageV2?.message ||
                content.documentWithCaptionMessage?.message;

            if (!nested) break;
            content = nested;
        }

        return content;
    }

    async restoreDeletedMessage(originalMessage, destination) {
        const content = this.getOriginalContent(originalMessage);

        const text =
            content.conversation ||
            content.extendedTextMessage?.text ||
            content.imageMessage?.caption ||
            content.videoMessage?.caption ||
            content.documentMessage?.caption ||
            '';

        const sender =
            originalMessage.key.participant ||
            originalMessage.key.remoteJid;

        const senderNumber = this.getSenderNumber(sender);

        const header =
            `🗑️ *MESSAGE SUPPRIMÉ*\n` +
            `👤 Expéditeur : @${senderNumber}\n\n`;

        const mediaTypes = [
            ['imageMessage', 'image'],
            ['videoMessage', 'video'],
            ['audioMessage', 'audio'],
            ['documentMessage', 'document'],
            ['stickerMessage', 'sticker']
        ];

        const mediaEntry = mediaTypes.find(
            ([key]) => content[key]
        );

        if (mediaEntry) {
            const [messageType, sendType] = mediaEntry;

            const buffer = await downloadMediaMessage(
                originalMessage,
                'buffer',
                {},
                {
                    logger: this.mediaLogger,
                    reuploadRequest: message =>
                        this.socket.updateMediaMessage(message)
                }
            );

            if (!buffer || !buffer.length) {
                throw new Error('Impossible de récupérer le média.');
            }

            const mediaMessage = {
                [sendType]: buffer
            };

            if (
                text &&
                !['audio', 'sticker'].includes(sendType)
            ) {
                mediaMessage.caption = header + text;
                mediaMessage.mentions = [sender];
            } else if (sendType === 'sticker') {
                // WhatsApp stickers do not support captions.
                mediaMessage.sticker = buffer;
            }

            if (sendType === 'audio') {
                mediaMessage.mimetype =
                    content[messageType].mimetype || 'audio/ogg';

                mediaMessage.ptt =
                    content[messageType].ptt === true;
            }

            if (sendType === 'document') {
                mediaMessage.mimetype =
                    content[messageType].mimetype ||
                    'application/octet-stream';

                mediaMessage.fileName =
                    content[messageType].fileName || 'document';
            }

            await this.socket.sendMessage(
                destination,
                mediaMessage
            );

            if (sendType === 'sticker' || sendType === 'audio') {
                await this.socket.sendMessage(destination, {
                    text: header,
                    mentions: [sender]
                });
            }

            return true;
        }

        if (text) {
            await this.socket.sendMessage(destination, {
                text: header + text,
                mentions: [sender]
            });

            return true;
        }

        // Message types that cannot be restored by this handler.
        return false;
    }

    async handleDeletedMessage(event) {
        if (!this.socket || !event?.update?.message) {
            return false;
        }

        const protocol = event.update.message.protocolMessage;

        if (!protocol) return false;

        // Baileys ProtocolMessage.REVOKE = 0.
        if (protocol.type !== 0 && protocol.type !== 'REVOKE') {
            return false;
        }

        const targetKey = protocol.key;

        if (!targetKey?.id || !targetKey?.remoteJid) {
            return false;
        }

        const jid = targetKey.remoteJid;

        if (jid === 'status@broadcast') return false;

        const settings = this.getAntiDeleteSettings();

        if (settings.enabled !== true) return false;

        const isGroup = jid.endsWith('@g.us');
        const mode = settings.mode || 'all';

        if (mode === 'group' && !isGroup) return false;
        if (mode === 'private' && isGroup) return false;

        const cacheKey = this.getDeleteCacheKey(
            jid,
            targetKey.id
        );

        if (this.processedRevokes.has(cacheKey)) {
            return false;
        }

        const cached = this.deletedMessageCache.get(cacheKey);

        if (!cached) {
            console.log('[ANTI DELETE] Original message not found.');
            return false;
        }

        if (Date.now() - cached.time > this.messageCacheTTL) {
            this.deletedMessageCache.delete(cacheKey);
            return false;
        }

        const originalMessage = cached.message;

        if (originalMessage.key.fromMe) return false;

        const sender =
            originalMessage.key.participant ||
            originalMessage.key.remoteJid;

        let destination = jid;

        if (settings.action === 'same-dm') {
            destination = sender;
        }

        // Marquer immédiatement pour éviter les doubles restaurations.
        this.processedRevokes.add(cacheKey);

        try {
            const restored = await this.restoreDeletedMessage(
                originalMessage,
                destination
            );

            if (restored) {
                this.deletedMessageCache.delete(cacheKey);

                console.log(
                    `[ANTI DELETE] Message restored: ${cacheKey}`
                );

                return true;
            }

            this.processedRevokes.delete(cacheKey);
            return false;

        } catch (error) {
            this.processedRevokes.delete(cacheKey);

            console.error(
                '[ANTI DELETE ERROR]',
                error.message
            );

            return false;
        }
    }

    // ==========================================
    // ANTI LINK
    // ==========================================

    async handleAntiLink(message, roles) {
        const jid = message.key.remoteJid;
        const sender = message.key.participant || jid;

        const automation = this.getAutomationSettings();

        if (automation.antiLink !== true) return false;

        const text = this.extractText(message);

        if (!this.isLink(text)) return false;

        if (roles.senderIsAdmin || this.isOwner(sender)) {
            return false;
        }

        if (!roles.botIsAdmin) {
            console.log('[ANTI LINK] Bot is not group admin.');
            return false;
        }

        const deleted = await this.deleteMessage(
            jid,
            message.key
        );

        if (deleted) {
            await this.warnMember(
                jid,
                sender,
                'Lien interdit'
            );
        }

        return deleted;
    }

    // ==========================================
    // ANTI SPAM
    // ==========================================

    async handleAntiSpam(message, roles) {
        const jid = message.key.remoteJid;
        const sender = message.key.participant || jid;

        const automation = this.getAutomationSettings();

        if (automation.antiSpam !== true) return false;

        if (roles.senderIsAdmin || this.isOwner(sender)) {
            return false;
        }

        const detection = this.analyzeBot(message, activity);

        const threshold = Math.max(
            3,
            Number(antiBot.threshold) || 4
        );

        if (detection.score < threshold) {
            return false;
        }

        console.log(
            `[ANTI BOT] Suspicious account: ${sender} | Score: ${detection.score} | ${detection.reasons.join(', ')}`
        );

        if (!roles.botIsAdmin) {
            console.log('[ANTI BOT] Bot is not group admin.');
            return false;
        }

        const action = ['delete', 'warn', 'kick'].includes(antiBot.action)
            ? antiBot.action
            : 'delete';

        if (action === 'warn') {
            return this.warnMember(
                jid,
                sender,
                detection.reasons.join(', ')
            );
        }

        if (action === 'kick') {
            return this.kickMember(jid, sender);
        }

        const deleted = await this.deleteMessage(
            jid,
            message.key
        );

        if (deleted) {
            await this.warnMember(
                jid,
                sender,
                detection.reasons.join(', ')
            );
        }

        return deleted;
    }

    // ==========================================
    // PROCESS GROUP MESSAGE
    // ==========================================

    async processMessage(message) {
        if (!this.socket || !message?.key) return false;

        const jid = message.key.remoteJid;
        const sender = message.key.participant || jid;

        if (!jid || !jid.endsWith('@g.us')) return false;
        if (message.key.fromMe) return false;
        if (!message.key.id) return false;

        const messageId = `${jid}:${message.key.id}`;

        if (this.processedMessages.has(messageId)) {
            return false;
        }

        this.processedMessages.add(messageId);

        if (this.processedMessages.size > 3000) {
            const first = this.processedMessages.values().next().value;
            this.processedMessages.delete(first);
        }

        const automation = this.getAutomationSettings();

        const antiBotEnabled =
            automation.antiBot?.enabled === true;

        const antiLinkEnabled =
            automation.antiLink === true;

        const antiSpamEnabled =
            automation.antiSpam === true;

        if (
            !antiBotEnabled &&
            !antiLinkEnabled &&
            !antiSpamEnabled
        ) {
            return false;
        }

        if (this.isOwner(sender)) return false;

        const roles = await this.getGroupRoles(jid, sender);

        if (roles.senderIsAdmin) return false;

        const text = this.extractText(message);

        const activity = this.analyzeActivity(
            jid,
            sender,
            text
        );

        if (antiLinkEnabled) {
            const result = await this.handleAntiLink(message, roles);

            if (result) return true;
        }

        if (antiSpamEnabled) {
            const result = await this.handleAntiSpam(message, roles);

            if (result) return true;
        }

        if (antiBotEnabled) {
            return this.handleAntiBot(
                message,
                roles,
                activity
            );
        }

        return false;
    }

    // ==========================================
    // CLEAR CACHE
    // ==========================================

    clearCache() {
        this.groupCache.clear();
        this.userActivity.clear();
        this.processedMessages.clear();
        this.warningCooldown.clear();

        this.deletedMessageCache.clear();
        this.processedRevokes.clear();
    }
}

const defaultInstance = new ProtectionService();

module.exports = defaultInstance;

module.exports.createInstance = (sessionId) =>
    new ProtectionService(sessionId);

module.exports.ProtectionService = ProtectionService;
