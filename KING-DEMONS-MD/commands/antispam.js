// Eta AntiSpam pou chak gwoup
const antiSpamGroups = new Map();

async function antispamCommand(context) {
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
                text: '⛔ Se sèlman administratè ki ka jere AntiSpam.'
            }, { quoted: message });
        }

        const option = (args[0] || '').toLowerCase();

        if (!['on', 'off'].includes(option)) {
            const active = antiSpamGroups.get(jid) || false;

            return sock.sendMessage(jid, {
                text:
                    `🛡️ *KING DEMONS MD — ANTISPAM*\n\n` +
                    `📌 Estati: ${active ? 'AKTIVE' : 'DEZAKTIVE'}\n\n` +
                    `Pou aktive: .antispam on\n` +
                    `Pou dezaktive: .antispam off`
            }, { quoted: message });
        }

        if (option === 'on') {
            antiSpamGroups.set(jid, true);

            return sock.sendMessage(jid, {
                text:
                    '✅ *ANTISPAM AKTIVE*\n\n' +
                    'Pwoteksyon kont mesaj repete ak mesaj twò rapid aktive nan konfigirasyon an.\n' +
                    'Remak: Deteksyon ak sanksyon yo poko konekte ak messageHandler.js.'
            }, { quoted: message });
        }

        antiSpamGroups.set(jid, false);

        return sock.sendMessage(jid, {
            text: '🔓 *ANTISPAM DEZAKTIVE*\n\nPwoteksyon Spam nan konfigirasyon an dezaktive.'
        }, { quoted: message });

    } catch (error) {
        console.error('[ANTISPAM COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan konfigirasyon AntiSpam la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'antispam',
    aliases: ['spamguard'],
    description: 'Aktive oswa dezaktive pwoteksyon kont Spam.',
    category: 'Protection',
    execute: antispamCommand
};