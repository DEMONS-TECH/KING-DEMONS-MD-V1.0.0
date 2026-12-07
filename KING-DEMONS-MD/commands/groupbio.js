async function groupbioCommand(context) {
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

        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka chanje deskripsyon gwoup la.'
            }, { quoted: message });
        }

        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè pou li modifye deskripsyon an.'
            }, { quoted: message });
        }

        const newDescription = args.join(' ').trim();

        if (!newDescription) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Antre nouvo deskripsyon gwoup la.\n\n' +
                    'Egzanp: .groupbio Byenveni nan KING DEMONS FAMILY 👑'
            }, { quoted: message });
        }

        if (newDescription.length > 2048) {
            return sock.sendMessage(jid, {
                text: '❌ Deskripsyon an twò long. Tanpri diminye kantite karaktè yo.'
            }, { quoted: message });
        }

        await sock.groupUpdateDescription(jid, newDescription);

        return sock.sendMessage(jid, {
            text:
                '✅ *GROUP DESCRIPTION UPDATED*\n\n' +
                `📝 Nouvo deskripsyon:\n${newDescription}`
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPBIO COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan chanjman deskripsyon gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupbio',
    aliases: ['setbio'],
    description: 'Modifye deskripsyon gwoup WhatsApp la.',
    category: 'Group',
    execute: groupbioCommand
};