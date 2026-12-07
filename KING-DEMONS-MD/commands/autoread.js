const config = require('../src/config');

let autoReadEnabled = false;

async function autoreadCommand(context) {
    const { sock, jid, sender, args, message } = context;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .replace(/\D/g, '');

    const isOwner =
        ownerNumber &&
        senderNumber.endsWith(ownerNumber);

    if (!isOwner) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka chanje AutoRead.'
        });
    }

    const option = (args[0] || '').toLowerCase();

    if (!option || !['on', 'off'].includes(option)) {
        return sock.sendMessage(jid, {
            text:
                `📖 *AUTOREAD SETTINGS*\n\n` +
                `Estati: ${autoReadEnabled ? 'ON 🟢' : 'OFF 🔴'}\n\n` +
                `Aktive: .autoread on\n` +
                `Dezaktive: .autoread off\n\n` +
                `👑 KING DEMONS MD`
        });
    }

    try {
        autoReadEnabled = option === 'on';

        if (autoReadEnabled && message?.key) {
            await sock.readMessages([message.key]);
        }

        await sock.sendMessage(jid, {
            text:
                `✅ *AUTOREAD ${autoReadEnabled ? 'AKTIVE' : 'DEZAKTIVE'}!*\n\n` +
                `📖 Nouvo estati: ${autoReadEnabled ? 'ON 🟢' : 'OFF 🔴'}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[AUTOREAD COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab modifye AutoRead.'
        });
    }
}

module.exports = {
    name: 'autoread',
    aliases: ['read'],
    description: 'Aktive oswa dezaktive lekti otomatik mesaj',
    category: 'Automation',
    execute: autoreadCommand,

    getStatus() {
        return autoReadEnabled;
    }
};