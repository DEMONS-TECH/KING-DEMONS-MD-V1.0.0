'use strict';

const config = require('./config');

async function startBot() {
    try {
        console.log('================================');
        console.log(`👑 ${config.BOT_NAME}`);
        console.log(`🚀 Version: ${config.VERSION}`);
        console.log('================================');

        // Chaje sistèm prensipal WhatsApp la
        const { startConnection } = require('./src/connection');

        await startConnection();

    } catch (error) {
        console.error('❌ Erè pandan demaraj bot la:', error);

        // Kite Railway relanse aplikasyon an
        process.exit(1);
    }
}

process.on('unhandledRejection', (reason) => {
    console.error('❌ Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    process.exit(1);
});

startBot();