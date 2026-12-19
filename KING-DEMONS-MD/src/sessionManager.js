
'use strict';

const fs = require('fs');
const path = require('path');

const {
    useMultiFileAuthState
} = require('@whiskeysockets/baileys');

const config = require('../config');

class SessionManager {
    constructor() {
        this.baseSessionPath = path.resolve(
            process.cwd(),
            'sessions'
        );

        this.sessions = new Map();
    }

    // Kreye dosye session yon itilizate
    async createSessionDirectory(sessionId) {
        const safeId = String(sessionId).replace(
            /[^0-9a-zA-Z_-]/g,
            ''
        );

        if (!safeId) {
            throw new Error('Invalid session ID');
        }

        const sessionPath = path.join(
            this.baseSessionPath,
            safeId
        );

        await fs.promises.mkdir(sessionPath, {
            recursive: true
        });

        return sessionPath;
    }

    // Chaje yon session endepandan
    async loadSession(sessionId) {
        const safeId = String(sessionId).replace(
            /[^0-9a-zA-Z_-]/g,
            ''
        );

        if (!safeId) {
            throw new Error('Invalid session ID');
        }

        if (this.sessions.has(safeId)) {
            return this.sessions.get(safeId);
        }

        const sessionPath =
            await this.createSessionDirectory(safeId);

        const {
            state,
            saveCreds
        } = await useMultiFileAuthState(sessionPath);

        const session = {
            id: safeId,
            path: sessionPath,
            state,
            saveCreds,
            initialized: true
        };

        this.sessions.set(safeId, session);

        console.log(
            `✅ Session loaded: ${safeId}`
        );

        return session;
    }

    // Verifye si yon session anrejistre
    isRegistered(sessionId) {
        const session = this.sessions.get(
            String(sessionId)
        );

        return Boolean(
            session?.state?.creds?.registered
        );
    }

    // Retounen yon session
    getSession(sessionId) {
        return this.sessions.get(
            String(sessionId)
        ) || null;
    }

    // Retounen auth state
    getAuthState(sessionId) {
        return this.getSession(sessionId)?.state || null;
    }

    // Retounen fonksyon save credentials
    getSaveCreds(sessionId) {
        return this.getSession(sessionId)?.saveCreds || null;
    }

    // Retounen chemen session
    getSessionPath(sessionId) {
        return this.getSession(sessionId)?.path || null;
    }

    // Lis session ki chaje yo
    getAllSessions() {
        return Array.from(this.sessions.keys());
    }

    // Retire session nan memwa
    removeSession(sessionId) {
        return this.sessions.delete(
            String(sessionId)
        );
    }
}

module.exports = new SessionManager();
