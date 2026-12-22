
'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');

async function startBot() {
    try {
        const config = require('./src/config');

        // Configure writable session storage
        let sessionPath = config.SESSION_PATH;

        if (!sessionPath) {
            sessionPath = path.join(process.cwd(), 'sessions');
        }

        try {
            await fs.promises.mkdir(sessionPath, {
                recursive: true
            });
        } catch (error) {
            if (
                error.code === 'EACCES' ||
                error.code === 'EPERM'
            ) {
                console.warn(
                    '[SYSTEM] Session path not writable. Using local storage...'
                );

                sessionPath = path.join(
                    process.cwd(),
                    'sessions'
                );

                await fs.promises.mkdir(sessionPath, {
                    recursive: true
                });
            } else {
                throw error;
            }
        }

        // Ensure every module uses the same session path
        config.SESSION_PATH = sessionPath;

        console.log('====================================');
        console.log('👑 KING DEMONS MD V1.0.0');
        console.log('🚀 DEMONS-TECH');
        console.log('====================================');

        // Verify panel security settings
        const panelPassword = process.env.PANEL_PASSWORD;
        const sessionSecret = process.env.PANEL_SESSION_SECRET;

        if (!panelPassword || !sessionSecret) {
            throw new Error(
                'PANEL_PASSWORD ak PANEL_SESSION_SECRET obligatwa.'
            );
        }

        if (
            panelPassword.length < 12 ||
            sessionSecret.length < 32
        ) {
            throw new Error(
                'PANEL_PASSWORD dwe gen 12 karaktè minimòm, ' +
                'PANEL_SESSION_SECRET dwe gen 32 karaktè minimòm.'
            );
        }

        // Restore saved WhatsApp sessions
        console.log('[SYSTEM] Restoring WhatsApp sessions...');

        const connection = require('./src/connection');

        await connection.restoreSessions();

        // Start Express panel
        console.log('[SYSTEM] Starting control panel...');

        const app = require('./panel/server');

        const PORT = Number(
            process.env.PORT || config.PORT || 3000
        );

        const server = app.listen(PORT, '0.0.0.0', () => {
            console.log('====================================');
            console.log('👑 KING DEMONS MD ONLINE');
            console.log(`[PANEL] Port: ${PORT}`);
            console.log(`[SESSION] Storage: ${sessionPath}`);
            console.log('====================================');
        });

        server.on('error', error => {
            console.error('[SERVER ERROR]', error);
            process.exit(1);
        });

    } catch (error) {
        console.error('[BOT START ERROR]', error);
        process.exit(1);
    }
}

process.on('unhandledRejection', error => {
    console.error('[UNHANDLED REJECTION]', error);
});

process.on('uncaughtException', error => {
    console.error('[UNCAUGHT EXCEPTION]', error);
    process.exit(1);
});

startBot();
