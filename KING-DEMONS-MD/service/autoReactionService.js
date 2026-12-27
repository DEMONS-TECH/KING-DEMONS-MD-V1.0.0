
'use strict';

const settingsStore = require('../src/settingsStore');
const aiService = require('./ai');
const emojisDisponibles = require('../assets/reactionEmojis');

class AutoReactionService {
    constructor(sessionId = 'default') {
        this.socket = null;
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(sessionId);
        this.processedMessages = new Set();
    }

    setSocket(socket) {
        this.socket = socket;
    }

    setSessionId(sessionId) {
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(sessionId);
    }

    getSettings() {
        return this.settings.readSettings();
    }

    isEnabled() {
        const settings = this.getSettings();

        return (
            settings.autoReaction?.enabled === true ||
            settings.automation?.autoReact === true
        );
    }

    extractMessageContent(message) {
        const content =
            message?.message?.ephemeralMessage?.message ||
            message?.message?.viewOnceMessage?.message ||
            message?.message?.viewOnceMessageV2?.message ||
            message?.message ||
            {};

        const text =
            content.conversation ||
            content.extendedTextMessage?.text ||
            content.imageMessage?.caption ||
            content.videoMessage?.caption ||
            content.documentMessage?.caption ||
            content.audioMessage?.caption ||
            '';

        if (text.trim()) return text.trim();

        if (content.imageMessage) return '[Image]';
        if (content.videoMessage) return '[Video]';
        if (content.audioMessage) return '[Audio]';
        if (content.stickerMessage) return '[Sticker]';
        if (content.documentMessage) return '[Document]';

        return '[Message sans texte]';
    }

    getCustomEmojis() {
        const settings = this.getSettings();

        const customEmojis = settings.autoReaction?.autoEmojis;

        if (Array.isArray(customEmojis)) {
            return customEmojis.filter(
                emoji => typeof emoji === 'string' && emoji.trim()
            );
        }

        return [];
    }

    chooseRandomEmoji(emojiList = emojisDisponibles) {
        if (!Array.isArray(emojiList) || emojiList.length === 0) {
            return '❤️';
        }

        const index = Math.floor(
            Math.random() * emojiList.length
        );

        return emojiList[index];
    }

    async chooseAIEmoji(messageText) {
        try {
            if (typeof aiService.generate !== 'function') {
                return this.chooseRandomEmoji();
            }

            const prompt = `
Analyse ce message WhatsApp et choisis UN SEUL emoji
qui correspond précisément à son sens et à son contexte.

Message :
${messageText}

Liste des emojis autorisés :
${emojisDisponibles.join(' ')}

Règles :
- Choisis uniquement un emoji de la liste.
- Tiens compte du sens réel du message.
- Ne choisis pas toujours le même emoji.
- Retourne uniquement l'emoji.
- N'ajoute aucune explication.
`;

            const result = await aiService.generate(prompt, {
                temperature: 0.2,
                maxTokens: 20
            });

            const response = String(result || '').trim();

            const selectedEmoji = emojisDisponibles.find(
                emoji => response.includes(emoji)
            );

            return selectedEmoji || this.chooseRandomEmoji();

        } catch (error) {
            console.error('[AUTO REACTION AI]', error.message);
            return this.chooseRandomEmoji();
        }
    }

    async isBotGroupAdmin(jid) {
        try {
            if (!this.socket?.user?.id) return false;

            const metadata = await this.socket.groupMetadata(jid);

            const botId = this.socket.user.id.split(':')[0];
            const botNumber = botId.split('@')[0];

            const botParticipant = metadata.participants.find(
                participant => {
                    const participantId =
                        String(participant.id || '').split(':')[0];

                    const participantNumber =
                        participantId.split('@')[0];

                    return (
                        participantNumber === botNumber ||
                        participant.phoneNumber === botId
                    );
                }
            );

            return Boolean(
                botParticipant &&
                (
                    botParticipant.admin === 'admin' ||
                    botParticipant.admin === 'superadmin'
                )
            );

        } catch (error) {
            console.error(
                '[AUTO REACTION GROUP ADMIN]',
                error.message
            );

            return false;
        }
    }

    async reactToMessage(message) {
        const sock = this.socket;

        if (!sock || !message?.key) return false;

        const key = message.key;
        const jid = key.remoteJid;

        if (!jid || jid === 'status@broadcast') return false;
        if (key.fromMe || !key.id) return false;
        if (!this.isEnabled()) return false;

        const settings = this.getSettings();
        const isGroup = jid.endsWith('@g.us');

        if (isGroup) {
            const isAdmin = await this.isBotGroupAdmin(jid);

            if (!isAdmin) {
                console.log(
                    '[AUTO REACTION] Bot la pa admin nan gwoup la.'
                );
                return false;
            }
        }

        const messageId = `${jid}:${key.id}`;

        if (this.processedMessages.has(messageId)) {
            return false;
        }

        this.processedMessages.add(messageId);

        if (this.processedMessages.size > 2000) {
            const first =
                this.processedMessages.values().next().value;

            this.processedMessages.delete(first);
        }

        try {
            await sock.readMessages([key]).catch(() => {});

            const messageText =
                this.extractMessageContent(message);

            const mode =
                settings.autoReaction?.mode || 'ai';

            let emoji;

            if (mode === 'custom') {
                const customEmojis = this.getCustomEmojis();

                emoji = this.chooseRandomEmoji(
                    customEmojis.length > 0
                        ? customEmojis
                        : emojisDisponibles
                );
            } else {
                emoji = await this.chooseAIEmoji(messageText);
            }

            await sock.sendMessage(jid, {
                react: {
                    text: emoji,
                    key
                }
            });

            console.log(
                `[AUTO REACTION] ${emoji} | ${isGroup ? 'GROUP' : 'PRIVATE'} | ${jid} | ${sock.user?.id || 'UNKNOWN'}`
            );

            return emoji;

        } catch (error) {
            console.error(
                '[AUTO REACTION ERROR]',
                error.message
            );

            return false;
        }
    }

    async processMessage(message) {
        return this.reactToMessage(message);
    }

    reset() {
        this.socket = null;
        this.processedMessages.clear();
    }
}

const defaultInstance = new AutoReactionService();

module.exports = defaultInstance;
module.exports.createInstance = (sessionId) =>
    new AutoReactionService(sessionId);

module.exports.AutoReactionService = AutoReactionService;
