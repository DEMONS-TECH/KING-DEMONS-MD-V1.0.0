
'use strict';

const settingsStore = require('../src/settingsStore');
const config = require('../config');

class ProtectionService {
    constructor() {
        this.socket = null;

        // Cache pou evite verifye menm gwoup la twòp fwa.
        this.groupCache = new Map();

        // Swivi mesaj chak manm.
        this.userActivity = new Map();

        // Evite trete menm mesaj la de fwa.
        this.processedMessages = new Set();

        // Evite voye twòp avètisman bay menm manm nan.
        this.warningCooldown = new Map();

        this.MESSAGE_WINDOW = 30000;
        this.REPEAT_WINDOW = 60000;
        this.GROUP_CACHE_TIME = 30000;
        this.WARNING_COOLDOWN = 15000;
    }

    setSocket(socket) {
        this.socket = socket;
    }

    getSettings() {
        return settingsStore.readSettings() || {};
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

        // 1. Repons ki sanble ak repons otomatik.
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

        // 2. Siyati, footer oswa idantite bot.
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

        // 3. Kòmand otomatik.
        const commandPattern =
            /(?:^|\s)[.!/#](?:menu|ping|play|song|video|sticker|alive|help|owner|info|bot)(?:\s|$)/i;

        if (commandPattern.test(text)) {
            score += 1;
            reasons.push('Commande automatisée détectée');
        }

        // 4. Menm mesaj repete.
        if (activity.repeated >= 2) {
            score += 2;
            reasons.push('Messages identiques répétés');
        }

        // 5. Repons ki gen entèval twò regilye.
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

        // Yon kont ki voye anpil mesaj nan yon ti tan.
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

    async handleAntiSpam(message, roles) {
        const jid = message.key.remoteJid;
        const sender = message.key.participant || jid;

        const automation = this.getAutomationSettings();

        if (automation.antiSpam !== true) return false;

        if (roles.senderIsAdmin || this.isOwner(sender)) {
            return false;
        }

        const text = this.extractText(message);

        const activity = this.analyzeActivity(
            jid,
            sender,
            text
        );

        const spamDetected =
            activity.repeated >= 2 ||
            activity.messageCount >= 12;

        if (!spamDetected) return false;

        if (!roles.botIsAdmin) {
            console.log('[ANTI SPAM] Bot is not group admin.');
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
                'Spam ou répétition excessive'
            );
        }

        return deleted;
    }

    async handleAntiBot(message, roles, activity) {
        const jid = message.key.remoteJid;
        const sender = message.key.participant || jid;

        const antiBot = this.getAutomationSettings().antiBot || {};

        if (antiBot.enabled !== true) return false;

        if (roles.senderIsAdmin || this.isOwner(sender)) {
            return false;
        }

        const detection = this.analyzeBot(message, activity);

        // Nòt minimòm pou evite fo deteksyon.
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

        // ANTI LINK
        if (antiLinkEnabled) {
            const result = await this.handleAntiLink(message, roles);

            if (result) return true;
        }

        // ANTI SPAM
        if (antiSpamEnabled) {
            const result = await this.handleAntiSpam(message, roles);

            if (result) return true;
        }

        // ANTI BOT
        if (antiBotEnabled) {
            return this.handleAntiBot(
                message,
                roles,
                activity
            );
        }

        return false;
    }

    clearCache() {
        this.groupCache.clear();
        this.userActivity.clear();
        this.processedMessages.clear();
        this.warningCooldown.clear();
    }
}

module.exports = new ProtectionService();
const defaultInstance = new ProtectionService();

module.exports = defaultInstance;
module.exports.createInstance = () => new ProtectionService();
module.exports.ProtectionService = ProtectionService;
