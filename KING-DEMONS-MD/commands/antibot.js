// Eta AntiBot pou chak gwoup
const antiBotGroups = new Map();

async function antibotCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup,
        args
    } = context;

    if (!isGroup) {
        return sock.sendMessage(jid, {
            text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
        }, { quoted: message });
    }

    try {
        const metadata = await sock.groupMetadata(jid);

        const senderParticipant = metadata.participants.find(
            participant => participant.id === sender
        );

        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka jere AntiBot.'
            }, { quoted: message });
        }

        const option = (args[0] || '').toLowerCase();

        if (!['on', 'off'].includes(option)) {
            const active = antiBotGroups.get(jid) || false;

            return sock.sendMessage(jid, {
                text:
                    `🤖 *KING DEMONS MD — ANTIBOT*\n\n` +
                    `📌 Estati: ${active ? 'AKTIVE' : 'DEZAKTIVE'}\n\n` +
                    `Pou aktive: .antibot on\n` +
                    `Pou dezaktive: .antibot off`
            }, { quoted: message });
        }

        if (option === 'on') {
            antiBotGroups.set(jid, true);

            return sock.sendMessage(jid, {
                text:
                    '✅ *ANTIBOT AKTIVE*\n\n' +
                    'Mòd pwoteksyon AntiBot la aktive nan konfigirasyon an.\n' +
                    'Deteksyon ak aksyon otomatik yo poko konekte ak messageHandler.js.'
            }, { quoted: message });
        }

        antiBotGroups.set(jid, false);

        return sock.sendMessage(jid, {
            text: '🔓 *ANTIBOT DEZAKTIVE*\n\nPwoteksyon AntiBot la dezaktive.'
        }, { quoted: message });

    } catch (error) {
        console.error('[ANTIBOT COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan konfigirasyon AntiBot la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'antibot',
    aliases: ['botguard'],
    description: 'Aktive oswa dezaktive pwoteksyon kont lòt bot.',
    category: 'Protection',
    execute: antibotCommand
};