const config = require('../src/config');

let autoTypingEnabled = false;

async function autotypingCommand(context) {
    const { sock, jid, sender, args } = context;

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
            text: '⛔ Se pwopriyetè bot la ki ka modifye AutoTyping.'
        });
    }

    const option = (args[0] || '').toLowerCase();

    if (option === 'on') {
        autoTypingEnabled = true;

        return sock.sendMessage(jid, {
            text:
                '✅ *AUTOTYPING AKTIVE!*\n\n' +
                '⌨️ Bot la ap kapab montre Typing pandan l ap prepare repons.\n\n' +
                'Fonksyon an bezwen koneksyon ak messageHandler pou li travay otomatikman.'
        });
    }

    if (option === 'off') {
        autoTypingEnabled = false;

        return sock.sendMessage(jid, {
            text: '❌ *AUTOTYPING DEZAKTIVE!*'
        });
    }

    return sock.sendMessage(jid, {
        text:
            '⌨️ *AUTOTYPING SETTINGS*\n\n' +
            `Estati: ${autoTypingEnabled ? 'ON 🟢' : 'OFF 🔴'}\n\n` +
            'Aktive: .autotyping on\n' +
            'Dezaktive: .autotyping off\n\n' +
            '👑 KING DEMONS MD'
    });
}

module.exports = {
    name: 'autotyping',
    aliases: ['typing'],
    description: 'Kontwole endikatè ekriti otomatik la',
    category: 'Automation',
    execute: autotypingCommand,

    getStatus() {
        return autoTypingEnabled;
    }
};