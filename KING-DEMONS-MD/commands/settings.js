const config = require('../src/config');

async function settingsCommand(context) {
    const { sock, jid, sender } = context;

    try {
        const settings =
            `⚙️ *KING DEMONS MD — SETTINGS*\n\n` +
            `👑 *BOT INFORMATION*\n` +
            `🤖 Non: ${config.BOT_NAME || 'KING DEMONS MD'}\n` +
            `📦 Vèsyon: ${config.BOT_VERSION || '1.0.0'}\n` +
            `🔤 Prefix: ${config.PREFIX || '.'}\n` +
            `🌍 Lang default: ${config.DEFAULT_LANGUAGE || 'ht'}\n\n` +

            `👤 *OWNER INFORMATION*\n` +
            `👑 Owner: ${config.OWNER_NAME || 'DEMONS-TECH'}\n` +
            `📱 Nimewo: ${config.OWNER_NUMBER || 'Pa konfigire'}\n\n` +

            `🖥️ *SYSTEM INFORMATION*\n` +
            `⚙️ Node.js: ${process.version}\n` +
            `⏱️ Uptime: ${Math.floor(process.uptime())} segonn\n` +
            `🌐 Environment: ${process.env.NODE_ENV || 'development'}\n\n` +

            `👤 Itilizatè: ${sender}\n\n` +
            `👑 DEMONS-TECH`;

        await sock.sendMessage(jid, {
            text: settings
        });

    } catch (error) {
        console.error('[SETTINGS COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab montre paramèt bot la.'
        });
    }
}

module.exports = {
    name: 'settings',
    aliases: ['setting', 'config'],
    description: 'Montre paramèt jeneral bot la',
    category: 'Settings',
    execute: settingsCommand
};