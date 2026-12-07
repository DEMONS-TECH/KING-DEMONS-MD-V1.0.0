// Eta AntiLink pou chak gwoup
const antiLinkGroups = new Map();

async function antilinkCommand(context) {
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
                text: '⛔ Se sèlman administratè ki ka jere AntiLink.'
            }, { quoted: message });
        }

        const option = (args[0] || '').toLowerCase();

        if (!['on', 'off'].includes(option)) {
            const currentStatus = antiLinkGroups.get(jid) || false;

            return sock.sendMessage(jid, {
                text:
                    `🔗 *KING DEMONS MD — ANTILINK*\n\n` +
                    `📌 Estati: ${currentStatus ? 'AKTIVE' : 'DEZAKTIVE'}\n\n` +
                    `Pou aktive: .antilink on\n` +
                    `Pou dezaktive: .antilink off`
            }, { quoted: message });
        }

        if (option === 'on') {
            antiLinkGroups.set(jid, true);

            return sock.sendMessage(jid, {
                text: '✅ *ANTILINK AKTIVE*\n\nLyen yo pral anba siveyans lè sistèm filtraj la fin konekte.'
            }, { quoted: message });
        }

        antiLinkGroups.set(jid, false);

        return sock.sendMessage(jid, {
            text: '🔓 *ANTILINK DEZAKTIVE*\n\nSiveyans lyen an dezaktive.'
        }, { quoted: message });

    } catch (error) {
        console.error('[ANTILINK COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan konfigirasyon AntiLink la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'antilink',
    aliases: ['linkguard'],
    description: 'Aktive oswa dezaktive pwoteksyon kont lyen.',
    category: 'Protection',
    execute: antilinkCommand
};