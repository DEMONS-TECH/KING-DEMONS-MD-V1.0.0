async function groupinviteCommand(context) {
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

        const isAdmin = ['admin', 'superadmin'].includes(
            senderParticipant?.admin
        );

        if (!isAdmin) {
            return sock.sendMessage(jid, {
                text: '⛔ Se administratè gwoup la sèlman ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        const inviteCode = await sock.groupInviteCode(jid);

        if (!inviteCode) {
            return sock.sendMessage(jid, {
                text: '❌ Mwen pa kapab jwenn lyen envitasyon an.'
            }, { quoted: message });
        }

        const inviteLink =
            `https://chat.whatsapp.com/${inviteCode}`;

        return sock.sendMessage(jid, {
            text:
                `👑 *KING DEMONS MD — GROUP INVITE*\n\n` +
                `📛 *Gwoup:* ${metadata.subject}\n\n` +
                `🔗 *Lyen envitasyon:*\n${inviteLink}\n\n` +
                `⚠️ Pa pataje lyen sa a ak moun ou pa fè konfyans.`
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPINVITE ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Yon erè rive pandan m ap chèche lyen envitasyon an.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupinvite',
    aliases: ['invitegroup', 'ginvite'],
    description: 'Jwenn lyen envitasyon gwoup la.',
    category: 'Group',
    execute: groupinviteCommand
};