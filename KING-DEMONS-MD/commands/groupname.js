async function groupnameCommand(context) {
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

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

        const botParticipant = metadata.participants.find(
            participant => participant.id === botJid
        );

        // Verifye administratè a
        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka chanje non gwoup la.'
            }, { quoted: message });
        }

        // Verifye si bot la se administratè
        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè pou li chanje non gwoup la.'
            }, { quoted: message });
        }

        const newName = args.join(' ').trim();

        if (!newName) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Antre nouvo non gwoup la.\n\n' +
                    'Egzanp: .groupname KING DEMONS FAMILY 👑'
            }, { quoted: message });
        }

        if (newName.length > 100) {
            return sock.sendMessage(jid, {
                text: '❌ Non gwoup la twò long. Tanpri itilize yon non ki pi kout.'
            }, { quoted: message });
        }

        await sock.groupUpdateSubject(jid, newName);

        return sock.sendMessage(jid, {
            text:
                '✅ *GROUP NAME UPDATED*\n\n' +
                `👑 Nouvo non gwoup la: ${newName}`
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPNAME COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan chanjman non gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupname',
    aliases: ['setname'],
    description: 'Chanje non gwoup WhatsApp la.',
    category: 'Group',
    execute: groupnameCommand
};