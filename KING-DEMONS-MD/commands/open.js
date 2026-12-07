async function openCommand(context) {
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

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

        const botParticipant = metadata.participants.find(
            participant => participant.id === botJid
        );

        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka ouvri gwoup la.'
            }, { quoted: message });
        }

        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè pou li ka ouvri gwoup la.'
            }, { quoted: message });
        }

        await sock.groupSettingUpdate(jid, 'not_announcement');

        return sock.sendMessage(jid, {
            text:
                '🔓 *KING DEMONS MD — GROUP OPEN*\n\n' +
                '✅ Gwoup la ouvri kounye a.\n' +
                '👥 Tout manm kapab voye mesaj.'
        }, { quoted: message });

    } catch (error) {
        console.error('[OPEN COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan ouvèti gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'open',
    aliases: ['unmuteall'],
    description: 'Ouvri gwoup la pou tout manm.',
    category: 'Group',
    execute: openCommand
};