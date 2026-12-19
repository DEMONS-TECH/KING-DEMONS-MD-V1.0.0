
'use strict';

const fs = require('fs');
const path = require('path');

const {
    useMultiFileAuthState
} = require('@whiskeysockets/baileys');

const config = require('../config');

class SessionManager {
    constructor() {
        this.sessionPath = path.resolve(
            config.SESSION_PATH || './sessions'
        );

        // Tout sesyon yo ap estoke isit la.
        this.sessions = new Map();

        // Evite de chaje menm sesyon an de fwa.
        this.loading = new Map();

        // Sesyon prensipal pou ansyen fonksyon yo.
        this.defaultSessionId = 'default';
    }

    // ==========================================
    // VALIDATE SESSION ID
    // ==========================================

    normalizeSessionId(sessionId = this.defaultSessionId) {
        const id = String(sessionId).trim();

        if (
            !id ||
            id.length > 64 ||
            !/^[a-zA-Z0-9_-]+$/.test(id)
        ) {
            throw new Error('Session ID pa valab.');
        }

        return id;
    }

    // ==========================================
    // GET SESSION DIRECTORY
    // ==========================================

    getSessionPath(sessionId = this.defaultSessionId) {
        const id = this.normalizeSessionId(sessionId);

        return path.join(this.sessionPath, id);
    }

    // ==========================================
    // CREATE SESSION DIRECTORY
    // ==========================================

    async createSessionDirectory(sessionId = this.defaultSessionId) {
        const sessionDirectory = this.getSessionPath(sessionId);

        await fs.promises.mkdir(sessionDirectory, {
            recursive: true
        });

        return sessionDirectory;
    }

    // ==========================================
    // LOAD SESSION
    // ==========================================

    async loadSession(sessionId = this.defaultSessionId) {
        const id = this.normalizeSessionId(sessionId);

        // Retounen sesyon ki deja chaje.
        if (this.sessions.has(id)) {
            return this.sessions.get(id);
        }

        // Evite de chajman an menm tan.
        if (this.loading.has(id)) {
            return this.loading.get(id);
        }

        const loadingPromise = (async () => {
            try {
                const sessionDirectory =
                    await this.createSessionDirectory(id);

                const {
                    state,
                    saveCreds
                } = await useMultiFileAuthState(
                    sessionDirectory
                );

                const session = {
                    sessionId: id,
                    sessionPath: sessionDirectory,
                    state,
                    saveCreds,
                    initialized: true,
                    createdAt: Date.now()
                };

                this.sessions.set(id, session);

                console.log(
                    `[SESSION MANAGER] Session loaded: ${id}`
                );

                return session;

            } catch (error) {
                console.error(
                    `[SESSION MANAGER] Load error (${id}):`,
                    error.message
                );

                throw error;

            } finally {
                this.loading.delete(id);
            }
        })();

        this.loading.set(id, loadingPromise);

        return loadingPromise;
    }

    // ==========================================
    // GET SESSION
    // ==========================================

    getSession(sessionId = this.defaultSessionId) {
        const id = this.normalizeSessionId(sessionId);

        return this.sessions.get(id) || null;
    }

    // ==========================================
    // CHECK SESSION
    // ==========================================

    hasSession(sessionId = this.defaultSessionId) {
        const id = this.normalizeSessionId(sessionId);

        return this.sessions.has(id);
    }

    // ==========================================
    // CHECK REGISTRATION
    // ==========================================

    isRegistered(sessionId = this.defaultSessionId) {
        const session = this.getSession(sessionId);

        return Boolean(
            session?.state?.creds?.registered
        );
    }

    // ==========================================
    // GET AUTH STATE
    // ==========================================

    getAuthState(sessionId = this.defaultSessionId) {
        const session = this.getSession(sessionId);

        return session?.state || null;
    }

    // ==========================================
    // GET SAVE CREDS
    // ==========================================

    getSaveCreds(sessionId = this.defaultSessionId) {
        const session = this.getSession(sessionId);

        return session?.saveCreds || null;
    }

    // ==========================================
    // LIST ALL SESSIONS
    // ==========================================

    listSessions() {
        try {
            if (!fs.existsSync(this.sessionPath)) {
                return [];
            }

            return fs.readdirSync(this.sessionPath, {
                withFileTypes: true
            })
                .filter(item => item.isDirectory())
                .map(item => {
                    const id = item.name;
                    const session = this.getSession(id);

                    return {
                        sessionId: id,
                        loaded: Boolean(session),
                        registered: Boolean(
                            session?.state?.creds?.registered
                        ),
                        sessionPath: this.getSessionPath(id)
                    };
                });

        } catch (error) {
            console.error(
                '[SESSION MANAGER] List error:',
                error.message
            );

            return [];
        }
    }

    // ==========================================
    // UNLOAD SESSION FROM MEMORY
    // ==========================================

    unloadSession(sessionId) {
        const id = this.normalizeSessionId(sessionId);

        const removed = this.sessions.delete(id);

        console.log(
            `[SESSION MANAGER] Session unloaded: ${id}`
        );

        return removed;
    }

    // ==========================================
    // REMOVE SESSION DATA
    // ==========================================

    async removeSession(sessionId) {
        const id = this.normalizeSessionId(sessionId);

        if (this.loading.has(id)) {
            throw new Error(
                'Sesyon an toujou ap chaje. Eseye ankò.'
            );
        }

        const sessionDirectory = this.getSessionPath(id);

        this.sessions.delete(id);

        await fs.promises.rm(sessionDirectory, {
            recursive: true,
            force: true
        });

        console.log(
            `[SESSION MANAGER] Session removed: ${id}`
        );

        return true;
    }

    // ==========================================
    // LEGACY COMPATIBILITY
    // ==========================================

    async initialize() {
        return this.loadSession(this.defaultSessionId);
    }

    async createSession() {
        return this.loadSession(this.defaultSessionId);
    }
}

module.exports = new SessionManager();
