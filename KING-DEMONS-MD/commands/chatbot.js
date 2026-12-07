const config = require('../src/config');

let chatbotEnabled = false;

async function chatbotCommand(context) {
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
            text: '⛔ Se pwopriyetè bot la ki ka kontwole Chatbot AI.'
        });
    }

    const option = (args[0] || '').toLowerCase();

    if (option === 'on') {
        chatbotEnabled = true;

        return sock.sendMessage(jid, {
            text:
                '🤖 *CHATBOT AI AKTIVE!*\n\n' +
                '✅ Mòd Chatbot la aktive.\n' +
                '🧠 AI a ap disponib lè sèvis AI a konekte.\n\n' +
                '👑 KING DEMONS MD'
        });
    }

    if (option === 'off') {
        chatbotEnabled = false;

        return sock.sendMessage(jid, {
            text:
                '❌ *CHATBOT AI DEZAKTIVE!*\n\n' +
                'Bot la pap reponn otomatikman atravè mòd Chatbot la.'
        });
    }

    return sock.sendMessage(jid, {
        text:
            '🤖 *CHATBOT AI SETTINGS*\n\n' +
            `Estati: ${chatbotEnabled ? 'ON 🟢' : 'OFF 🔴'}\n\n` +
            'Aktive: .chatbot on\n' +
            'Dezaktive: .chatbot off\n\n' +
            '👑 KING DEMONS MD'
    });
}

module.exports = {
    name: 'chatbot',
    aliases: ['autoai', 'aichat'],
    description: 'Aktive oswa dezaktive Chatbot AI',
    category: 'Automation',
    execute: chatbotCommand,

    getStatus() {
        return chatbotEnabled;
    }
};