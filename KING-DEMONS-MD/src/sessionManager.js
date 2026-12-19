
'use strict';

const fs = require('fs');
const path = require('path');

const {
    useMultiFileAuthState
} = require('@whiskeysockets/baileys');

const config = require('../config');

class SessionManager {
    constructor() {
        this.basePath = path.resolve(
            config.SESSION_PATH
        );

        this.sessions = new Map();
        this.defaultSessionId = 'default';
    }

    normalizeId(sessionId = this.defaultSessionId) {
        const id = String(sessionId).replace(
            /[^a-zA-Z0-9_-]/g,
            ''
        );

        if (!id) {
            throw new Error('Session ID pa valab.');
        }

        return id;
    }

    async createSessionDirectory(sessionId = this.defaultSessionId) {
        const id = this.normalizeId(sessionId);
        const sessionPath = path.join(this.basePath, id);

        await fs.promises.mkdir(sessionPath, {
            recursive: true
        });

        return sessionPath;
    }

    async loadSession(sessionId = this.defaultSessionId) {
        const id = this.normalizeId(sessionId);

        if (this.sessions.has(id)) {
            return this.sessions.get(id);
        }

        const sessionPath =
            await this.createSessionDirectory(id);

        const {
            state,
            saveCreds
        } = await useMultiFileAuthState(sessionPath);

        const session = {
            id,
            path: sessionPath,
            state,
            saveCreds,
            initialized: true
        };

        this.sessions.set(id, session);

        console.log(`[SESSION] Loaded: ${id}`);

        return session;
    }

    getSession(sessionId = this.defaultSessionId) {
        const id = this.normalizeId(sessionId);
        return this.sessions.get(id) || null;
    }

    isRegistered(sessionId = this.defaultSessionId) {
        return Boolean(
            this.getSession(sessionId)?.state?.creds?.registered
        );
    }

    getSessionPath(sessionId = this.defaultSessionId) {
        return this.getSession(sessionId)?.path ||
            path.join(
                this.basePath,
                this.normalizeId(sessionId)
            );
    }

    getAuthState(sessionId = this.defaultSessionId) {
        return this.getSession(sessionId)?.state || null;
    }

    getSaveCreds(sessionId = this.defaultSessionId) {
        return this.getSession(sessionId)?.saveCreds || null;
    }

    getAllSessions() {
        return Array.from(this.sessions.keys());
    }

    removeSession(sessionId) {
        return this.sessions.delete(
            this.normalizeId(sessionId)
        );
    }
}

module.exports = new SessionManager();
