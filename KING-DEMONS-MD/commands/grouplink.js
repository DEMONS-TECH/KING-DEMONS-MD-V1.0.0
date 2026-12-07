async function grouplinkCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup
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
                text: '⛔ Se administratè gwoup la sèlman ki ka mande lyen an.'
            }, { quoted: message });
        }

        if (!botIsAdmin) {
            return sock.sendMessage(jid, {
                text: '❌ Bot la dwe administratè pou li jwenn lyen gwoup la.'
            }, { quoted: message });
        }

        const inviteCode = await sock.groupInviteCode(jid);

        if (!inviteCode) {
            return sock.sendMessage(jid, {
                text: '❌ Mwen pa kapab jwenn lyen gwoup la.'
            }, { quoted: message });
        }

        const inviteLink = `https://chat.whatsapp.com/${inviteCode}`;

        return sock.sendMessage(jid, {
            text:
                `👑 *KING DEMONS MD — GROUP LINK*\n\n` +
                `📛 *Non gwoup:* ${metadata.subject}\n\n` +
                `🔗 *Lyen gwoup la:*\n${inviteLink}\n\n` +
                `⚠️ Kenbe lyen sa a an sekirite.`
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPLINK ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan m ap chèche lyen gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'grouplink',
    aliases: ['glink', 'linkgroup'],
    description: 'Montre lyen envitasyon gwoup la.',
    category: 'Group',
    execute: grouplinkCommand
};