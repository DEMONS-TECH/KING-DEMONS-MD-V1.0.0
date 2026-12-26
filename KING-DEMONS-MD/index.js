
'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const os = require('os');

async function ensureWritableDirectory(directory) {
    await fs.promises.mkdir(directory, {
        recursive: true
    });

    const testFile = path.join(
        directory,
        `.write-test-${process.pid}-${Date.now()}`
    );

    await fs.promises.writeFile(testFile, 'test', {
        flag: 'wx'
    });

    await fs.promises.unlink(testFile);
}

async function getWritableDirectory(preferred, fallback, label) {
    const candidates = [...new Set([
        preferred,
        fallback
    ].filter(Boolean).map(item => path.resolve(item)))];

    for (const directory of candidates) {
        try {
            await ensureWritableDirectory(directory);

            console.log(`[STORAGE] ${label}: ${directory}`);

            return directory;
        } catch (error) {
            console.warn(
                `[STORAGE] Cannot use ${directory}: ${error.code || error.message}`
            );
        }
    }

    throw new Error(
        `Pa kapab jwenn yon depo aksesib pou ${label}.`
    );
}

async function startBot() {
    try {
        const config = require('./src/config');

        let dataRoot = path.join(process.cwd(), 'data');

        try {
            await ensureWritableDirectory(dataRoot);
        } catch (error) {
            dataRoot = path.join(
                os.tmpdir(),
                'king-demons-md-data'
            );

            await ensureWritableDirectory(dataRoot);
        }

        // WhatsApp session storage
        let sessionPath;
        const configuredSessionPath = process.env.SESSION_PATH;

        if (configuredSessionPath && configuredSessionPath.trim()) {
            sessionPath = path.resolve(configuredSessionPath.trim());

            try {
                await ensureWritableDirectory(sessionPath);
            } catch (error) {
                throw new Error(
                    `SESSION_PATH pa aksesib (${sessionPath}). ` +
                    'Verifye si Persistent Disk la monte sou chemen sa a. ' +
                    `Detay: ${error.code || error.message}`
                );
            }
        } else if (process.env.NODE_ENV === 'production') {
            throw new Error(
                'SESSION_PATH obligatwa an production. ' +
                'Mete l sou chemen Persistent Disk la, pa egzanp /var/data/sessions.'
            );
        } else {
            sessionPath = await getWritableDirectory(
                config.SESSION_PATH,
                path.join(dataRoot, 'sessions'),
                'WhatsApp sessions (local development)'
            );
        }

        console.log(`[STORAGE] WhatsApp sessions: ${sessionPath}`);

        // Panel storage
        const panelDataPath = await getWritableDirectory(
            process.env.PANEL_DATA_DIR,
            path.join(dataRoot, 'panel'),
            'Panel data'
        );

        // Database storage
        const preferredDatabase = process.env.DATABASE_PATH ||
            path.join(dataRoot, 'king-demons.db');

        let databasePath = path.resolve(preferredDatabase);

        try {
            await ensureWritableDirectory(
                path.dirname(databasePath)
            );
        } catch (error) {
            databasePath = path.join(
                dataRoot,
                'king-demons.db'
            );

            await ensureWritableDirectory(dataRoot);
        }

        config.SESSION_PATH = sessionPath;

        process.env.SESSION_PATH = sessionPath;
        process.env.PANEL_DATA_DIR = panelDataPath;
        process.env.DATABASE_PATH = databasePath;

        console.log('====================================');
        console.log('👑 KING DEMONS MD V1.0.0');
        console.log('🚀 DEMONS-TECH');
        console.log('====================================');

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
            console.log(`[PANEL DATA] Storage: ${panelDataPath}`);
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
