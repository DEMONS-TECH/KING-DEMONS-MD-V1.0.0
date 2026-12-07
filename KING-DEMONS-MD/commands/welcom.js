// Eta Welcome pou chak gwoup
const welcomeGroups = new Map();

async function welcomeCommand(context) {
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
                text: '⛔ Se sèlman administratè ki ka jere Welcome.'
            }, { quoted: message });
        }

        const option = (args[0] || '').toLowerCase();

        if (!['on', 'off'].includes(option)) {
            const active = welcomeGroups.get(jid) || false;

            return sock.sendMessage(jid, {
                text:
                    `👋 *KING DEMONS MD — WELCOME*\n\n` +
                    `📌 Estati: ${active ? 'AKTIVE' : 'DEZAKTIVE'}\n\n` +
                    `Pou aktive: .welcome on\n` +
                    `Pou dezaktive: .welcome off`
            }, { quoted: message });
        }

        if (option === 'on') {
            welcomeGroups.set(jid, true);

            return sock.sendMessage(jid, {
                text:
                    '✅ *WELCOME AKTIVE*\n\n' +
                    'Sistèm akey otomatik la aktive nan konfigirasyon an.'
            }, { quoted: message });
        }

        welcomeGroups.set(jid, false);

        return sock.sendMessage(jid, {
            text: '🔕 *WELCOME DEZAKTIVE*\n\nMesaj akey otomatik yo dezaktive.'
        }, { quoted: message });

    } catch (error) {
        console.error('[WELCOME COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan konfigirasyon Welcome lan.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'welcome',
    aliases: ['greet'],
    description: 'Aktive oswa dezaktive mesaj akey otomatik.',
    category: 'Group',
    execute: welcomeCommand
};