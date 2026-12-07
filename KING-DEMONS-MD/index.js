'use strict';

const config = require('./src/config');

async function startBot() {
    console.log('====================================');
    console.log(`👑 ${config.BOT_NAME}`);
    console.log(`🚀 VERSION: ${config.VERSION}`);
    console.log(`⚙️ DEVELOPER: ${config.OWNER_NAME}`);
    console.log('====================================');

    try {
        const { startConnection } = require('./src/connection');

        await startConnection();

    } catch (error) {
        console.error('❌ BOT START ERROR:', error);
        process.exit(1);
    }
}

process.on('unhandledRejection', (error) => {
    console.error('❌ UNHANDLED REJECTION:', error);
});

process.on('uncaughtException', (error) => {
    console.error('❌ UNCAUGHT EXCEPTION:', error);
    process.exit(1);
});

startBot();