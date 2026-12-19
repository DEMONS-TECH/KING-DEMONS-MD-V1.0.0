
'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');

async function startBot() {
    try {
        const config = require('./src/config');

        const sessionPath = path.resolve(
            process.env.SESSION_PATH ||
            config.SESSION_PATH ||
            '/app/sessions'
        );

        await fs.promises.mkdir(sessionPath, {
            recursive: true
        });

        console.log('====================================');
        console.log('👑 KING DEMONS MD V1.0.0');
        console.log('🚀 DEMONS-TECH');
        console.log('====================================');

        console.log('[SYSTEM] Session storage ready.');

        const connection = require('./src/connection');

        await connection.restoreSessions();

        console.log('[SYSTEM] Starting control panel...');

        require('./panel/server');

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
