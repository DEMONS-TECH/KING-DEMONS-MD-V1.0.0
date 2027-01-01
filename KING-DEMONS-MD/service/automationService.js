'use strict';

const settingsStore = require('../src/settingsStore');

class AutomationService {
    constructor(sessionId = 'default') {
        this.socket = null;
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(sessionId);
        this.presenceStates = new Map();
        this.presenceDelay = 3500;
    }

    setSocket(socket) {
        this.socket = socket;
    }

    setSessionId(sessionId) {
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(sessionId);
        this.clearPresenceTimers();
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

        if (settings.autoRead === true) {
            try {
                await sock.readMessages([message.key]);
            } catch (error) {
                console.error('[AUTO READ]', error.message);
            }
        }

        const presence = settings.fakeRecording === true
            ? 'recording'
            : settings.fakeTyping === true
                ? 'composing'
                : null;

        if (!presence) {
            return { jid, presence: null, socket: sock };
        }

        const existing = this.presenceStates.get(jid);

        if (existing?.timer) {
            clearTimeout(existing.timer);
            existing.timer = null;
        }

        if (
            !existing ||
            existing.presence !== presence ||
            existing.socket !== sock
        ) {
            try {
                await sock.sendPresenceUpdate(presence, jid);

                console.log(
                    `[${this.sessionId}] AUTOMATION: ${presence.toUpperCase()} | ${jid}`
                );
            } catch (error) {
                console.error(
                    '[AUTOMATION PRESENCE]',
                    error.message
                );

                return {
                    jid,
                    presence: null,
                    socket: sock
                };
            }
        }

        this.presenceStates.set(jid, {
            presence,
            socket: sock,
            timer: null
        });

        return { jid, presence, socket: sock };
    }

    async finishForMessage(session) {
        if (!session?.socket || !session.presence) {
            return false;
        }

        const state = this.presenceStates.get(session.jid);

        if (!state || state.socket !== session.socket) {
            return false;
        }

        if (state.timer) {
            clearTimeout(state.timer);
        }

        state.timer = setTimeout(async () => {
            const latest = this.presenceStates.get(session.jid);

            if (!latest || latest !== state) return;

            try {
                await latest.socket.sendPresenceUpdate(
                    'paused',
                    session.jid
                );
            } catch (error) {
                console.error(
                    '[AUTOMATION FINISH]',
                    error.message
                );
            } finally {
                this.presenceStates.delete(session.jid);
            }
        }, this.presenceDelay);

        if (typeof state.timer.unref === 'function') {
            state.timer.unref();
        }

        return true;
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

    clearPresenceTimers() {
        for (const state of this.presenceStates.values()) {
            if (state.timer) {
                clearTimeout(state.timer);
            }
        }

        this.presenceStates.clear();
    }

    reset() {
        this.clearPresenceTimers();
        this.socket = null;
    }
}

const defaultInstance = new AutomationService();

module.exports = defaultInstance;

module.exports.createInstance = (sessionId) =>
    new AutomationService(sessionId);

module.exports.AutomationService = AutomationService;