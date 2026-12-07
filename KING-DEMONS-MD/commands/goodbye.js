// Eta Goodbye pou chak gwoup
const goodbyeGroups = new Map();

async function goodbyeCommand(context) {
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
                text: '⛔ Se sèlman administratè ki ka jere Goodbye.'
            }, { quoted: message });
        }

        const option = (args[0] || '').toLowerCase();

        if (!['on', 'off'].includes(option)) {
            const active = goodbyeGroups.get(jid) || false;

            return sock.sendMessage(jid, {
                text:
                    `👋 *KING DEMONS MD — GOODBYE*\n\n` +
                    `📌 Estati: ${active ? 'AKTIVE' : 'DEZAKTIVE'}\n\n` +
                    `Pou aktive: .goodbye on\n` +
                    `Pou dezaktive: .goodbye off`
            }, { quoted: message });
        }

        if (option === 'on') {
            goodbyeGroups.set(jid, true);

            return sock.sendMessage(jid, {
                text:
                    '✅ *GOODBYE AKTIVE*\n\n' +
                    'Sistèm mesaj depa a aktive nan konfigirasyon an.'
            }, { quoted: message });
        }

        goodbyeGroups.set(jid, false);

        return sock.sendMessage(jid, {
            text: '🔕 *GOODBYE DEZAKTIVE*\n\nMesaj depa otomatik yo dezaktive.'
        }, { quoted: message });

    } catch (error) {
        console.error('[GOODBYE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan konfigirasyon Goodbye la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'goodbye',
    aliases: ['farewell'],
    description: 'Aktive oswa dezaktive mesaj depa otomatik.',
    category: 'Group',
    execute: goodbyeCommand
};