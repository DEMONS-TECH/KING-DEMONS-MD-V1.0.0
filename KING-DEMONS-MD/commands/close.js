async function closeCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup
    } = context;

    // Verifye si kòmand lan fèt nan yon gwoup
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
                text: '⛔ Se sèlman administratè ki ka fèmen gwoup la.'
            }, { quoted: message });
        }

        // Verifye dwa bot la
        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè pou li ka fèmen gwoup la.'
            }, { quoted: message });
        }

        // Fèmen gwoup la
        await sock.groupSettingUpdate(jid, 'announcement');

        return sock.sendMessage(jid, {
            text:
                '🔒 *KING DEMONS MD — GROUP CLOSED*\n\n' +
                '✅ Gwoup la fèmen kounye a.\n' +
                '👑 Se sèlman administratè ki kapab voye mesaj.'
        }, { quoted: message });

    } catch (error) {
        console.error('[CLOSE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan fèmti gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'close',
    aliases: ['muteall'],
    description: 'Fèmen gwoup la pou manm òdinè.',
    category: 'Group',
    execute: closeCommand
};