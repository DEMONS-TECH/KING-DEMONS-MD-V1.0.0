async function groupdescCommand(context) {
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

    const newDescription = args.join(' ').trim();

    if (!newDescription) {
        return sock.sendMessage(jid, {
            text:
                '⚠️ Tanpri bay nouvo deskripsyon an.\n\n' +
                'Egzanp: .groupdesc Byenvini nan KING DEMONS MD.'
        }, { quoted: message });
    }

    try {
        const metadata = await sock.groupMetadata(jid);

        const senderParticipant = metadata.participants.find(
            participant => participant.id === sender
        );

        const botParticipant = metadata.participants.find(
            participant => participant.id === sock.user.id
        );

        const senderIsAdmin = ['admin', 'superadmin'].includes(
            senderParticipant?.admin
        );

        const botIsAdmin = ['admin', 'superadmin'].includes(
            botParticipant?.admin
        );

        if (!senderIsAdmin) {
            return sock.sendMessage(jid, {
                text: '⛔ Se administratè gwoup la sèlman ki ka chanje deskripsyon an.'
            }, { quoted: message });
        }

        if (!botIsAdmin) {
            return sock.sendMessage(jid, {
                text: '❌ Bot la dwe administratè pou li kapab chanje deskripsyon gwoup la.'
            }, { quoted: message });
        }

        await sock.groupUpdateDescription(jid, newDescription);

        return sock.sendMessage(jid, {
            text:
                '✅ *DESKRIPSYON GWÒP LA CHANJE!*\n\n' +
                `📛 *Gwoup:* ${metadata.subject}\n` +
                `📝 *Nouvo deskripsyon:*\n${newDescription}`
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPDESC ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan chanjman deskripsyon gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupdesc',
    aliases: ['setdesc', 'gdesc'],
    description: 'Chanje deskripsyon gwoup WhatsApp la.',
    category: 'Group',
    execute: groupdescCommand
};