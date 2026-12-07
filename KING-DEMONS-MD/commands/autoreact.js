const config = require('../src/config');

let autoReactEnabled = false;
let reactionEmoji = '❤️';

async function autoreactCommand(context) {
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
            text: '⛔ Se pwopriyetè bot la ki ka modifye AutoReact.'
        });
    }

    const option = (args[0] || '').toLowerCase();

    if (option === 'on') {
        autoReactEnabled = true;

        return sock.sendMessage(jid, {
            text:
                '✅ *AUTOREACT AKTIVE!*\n\n' +
                `❤️ Emoji aktyèl: ${reactionEmoji}\n\n` +
                'Bot la pare pou reyaji otomatikman lè fonksyon an konekte ak messageHandler.\n\n' +
                '👑 KING DEMONS MD'
        });
    }

    if (option === 'off') {
        autoReactEnabled = false;

        return sock.sendMessage(jid, {
            text: '❌ *AUTOREACT DEZAKTIVE!*'
        });
    }

    if (option === 'emoji') {
        const newEmoji = args[1];

        if (!newEmoji) {
            return sock.sendMessage(jid, {
                text: '⚠️ Itilizasyon: .autoreact emoji 🔥'
            });
        }

        reactionEmoji = newEmoji;

        return sock.sendMessage(jid, {
            text: `✅ Emoji AutoReact chanje pou: ${reactionEmoji}`
        });
    }

    return sock.sendMessage(jid, {
        text:
            '❤️ *AUTOREACT SETTINGS*\n\n' +
            `Estati: ${autoReactEnabled ? 'ON 🟢' : 'OFF 🔴'}\n` +
            `Emoji: ${reactionEmoji}\n\n` +
            'Aktive: .autoreact on\n' +
            'Dezaktive: .autoreact off\n' +
            'Chanje emoji: .autoreact emoji 🔥\n\n' +
            '👑 KING DEMONS MD'
    });
}

module.exports = {
    name: 'autoreact',
    aliases: ['react'],
    description: 'Kontwole reyaksyon otomatik bot la',
    category: 'Automation',
    execute: autoreactCommand,

    getStatus() {
        return autoReactEnabled;
    },

    getEmoji() {
        return reactionEmoji;
    }
};