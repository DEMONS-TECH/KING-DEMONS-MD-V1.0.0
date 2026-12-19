
'use strict';

const settingsStore = require('../src/settingsStore');

class AutomationService {
    constructor(sessionId = 'default') {
        this.socket = null;
        this.sessionId = sessionId;

        this.settings = settingsStore.createSessionStore(
            sessionId
        );
    }

    setSocket(socket) {
        this.socket = socket;
    }

    setSessionId(sessionId) {
        this.sessionId = sessionId;

        this.settings = settingsStore.createSessionStore(
            sessionId
        );
    }

    getSettings() {
        const settings = this.settings.readSettings();
        return settings.automation || {};
    }

    getStatus() {
        const settings = this.getSettings();

        return {
            autoRead: settings.autoRead === true,
            autoTyping: settings.fakeTyping === true,
            autoRecording: settings.fakeRecording === true
        };
    }

    async startForMessage(message) {
        const sock = this.socket;

        if (!sock || !message?.key) return null;

        const jid = message.key.remoteJid;

        if (!jid || jid === 'status@broadcast') return null;
        if (message.key.fromMe) return null;

        const settings = this.getSettings();

        const session = {
            jid,
            presence: null,
            socket: sock
        };

        if (settings.autoRead === true) {
            try {
                await sock.readMessages([message.key]);

                console.log(
                    `[${this.sessionId}] AUTO READ: Message marked as read.`
                );
            } catch (error) {
                console.error(
                    '[AUTO READ]',
                    error.message
                );
            }
        }

        if (settings.fakeRecording === true) {
            session.presence = 'recording';
        } else if (settings.fakeTyping === true) {
            session.presence = 'composing';
        }

        if (session.presence) {
            try {
                await sock.sendPresenceUpdate(
                    session.presence,
                    jid
                );

                console.log(
                    `[${this.sessionId}] AUTOMATION: ${session.presence.toUpperCase()} | ${jid}`
                );
            } catch (error) {
                console.error(
                    '[AUTOMATION PRESENCE]',
                    error.message
                );
            }
        }

        return session;
    }

    async finishForMessage(session) {
        if (!session?.socket || !session.presence) {
            return false;
        }

        try {
            await session.socket.sendPresenceUpdate(
                'paused',
                session.jid
            );

            return true;
        } catch (error) {
            console.error(
                '[AUTOMATION FINISH]',
                error.message
            );

            return false;
        }
    }

    async processMessage(message, handler) {
        const session = await this.startForMessage(message);

        try {
            if (typeof handler === 'function') {
                return await handler();
            }
        } finally {
            await this.finishForMessage(session);
        }
    }

    reset() {
        this.socket = null;
    }
}

const defaultInstance = new AutomationService();

module.exports = defaultInstance;

module.exports.createInstance = (sessionId) =>
    new AutomationService(sessionId);

module.exports.AutomationService = AutomationService;
