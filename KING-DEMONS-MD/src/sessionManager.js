'use strict';

const fs = require('fs');
const path = require('path');

const {
    useMultiFileAuthState
} = require('@whiskeysockets/baileys');

const config = require('../config');

class SessionManager {
    constructor() {
        this.sessionPath = path.resolve(config.SESSION_PATH);
        this.authState = null;
        this.saveCreds = null;
        this.initialized = false;
    }

    // Kreye dosye session si li poko egziste
    async createSessionDirectory() {
        try {
            await fs.promises.mkdir(this.sessionPath, {
                recursive: true
            });

            console.log('📁 Session directory ready.');

        } catch (error) {
            console.error(
                '❌ Session directory error:',
                error.message
            );

            throw error;
        }
    }

    // Chaje sesyon WhatsApp la
    async loadSession() {
        try {
            if (this.initialized) {
                return {
                    state: this.authState,
                    saveCreds: this.saveCreds
                };
            }

            await this.createSessionDirectory();

            const {
                state,
                saveCreds
            } = await useMultiFileAuthState(
                this.sessionPath
            );

            this.authState = state;
            this.saveCreds = saveCreds;
            this.initialized = true;

            console.log('✅ WhatsApp session loaded.');

            return {
                state: this.authState,
                saveCreds: this.saveCreds
            };

        } catch (error) {
            console.error(
                '❌ Failed to load session:',
                error.message
            );

            throw error;
        }
    }

    // Verifye si kont WhatsApp la deja anrejistre
    isRegistered() {
        return Boolean(
            this.authState?.creds?.registered
        );
    }

    // Retounen chemen sesyon an
    getSessionPath() {
        return this.sessionPath;
    }

    // Retounen eta sesyon an
    getAuthState() {
        return this.authState;
    }

    // Retounen fonksyon ki sove credentials yo
    getSaveCreds() {
        return this.saveCreds;
    }
}

module.exports = new SessionManager();