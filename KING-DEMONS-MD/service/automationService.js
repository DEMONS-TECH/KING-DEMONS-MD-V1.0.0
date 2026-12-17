
'use strict';

const settingsStore = require('../src/settingsStore');

class AutomationService {
    constructor() {
        this.socket = null;
    }

    setSocket(socket) {
        this.socket = socket;
    }

    getSettings() {
        const settings = settingsStore.readSettings();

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
        if (!this.socket || !message?.key) return null;

        const jid = message.key.remoteJid;

        if (!jid || jid === 'status@broadcast') return null;
        if (message.key.fromMe) return null;

        const settings = this.getSettings();

        const session = {
            jid,
            presence: null
        };

        // AUTO READ
        if (settings.autoRead === true) {
            try {
                await this.socket.readMessages([message.key]);

                console.log('[AUTO READ] Message marked as read.');
            } catch (error) {
                console.error('[AUTO READ]', error.message);
            }
        }

        // AUTO TYPING / AUTO RECORDING
        // WhatsApp does not display both presence states simultaneously.
        // Recording takes priority when both options are enabled.
        if (settings.fakeRecording === true) {
            session.presence = 'recording';
        } else if (settings.fakeTyping === true) {
            session.presence = 'composing';
        }

        if (session.presence) {
            try {
                await this.socket.sendPresenceUpdate(
                    session.presence,
                    jid
                );

                console.log(
                    `[AUTOMATION] ${session.presence.toUpperCase()} | ${jid}`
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
        if (!session || !this.socket || !session.presence) {
            return false;
        }

        try {
            await this.socket.sendPresenceUpdate(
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
}

module.exports = new AutomationService();
