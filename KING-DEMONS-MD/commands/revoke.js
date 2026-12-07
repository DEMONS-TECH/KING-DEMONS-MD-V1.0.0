async function revokeCommand(context) {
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
                text: '⛔ Se sèlman administratè ki ka anile lyen gwoup la.'
            }, { quoted: message });
        }

        // Verifye dwa bot la
        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè pou li ka chanje lyen an.'
            }, { quoted: message });
        }

        // Anile ansyen lyen an
        await sock.groupRevokeInvite(jid);

        // Jenere nouvo lyen an
        const inviteCode = await sock.groupInviteCode(jid);

        const inviteLink = `https://chat.whatsapp.com/${inviteCode}`;

        return sock.sendMessage(jid, {
            text:
                '🔄 *KING DEMONS MD — LINK REVOKED*\n\n' +
                '✅ Ansyen lyen envitasyon an anile.\n' +
                '🔐 Nouvo lyen gwoup la:\n\n' +
                `${inviteLink}\n\n` +
                '⚠️ Pa pataje nouvo lyen an ak moun ou pa fè konfyans.'
        }, { quoted: message });

    } catch (error) {
        console.error('[REVOKE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan chanjman lyen envitasyon an.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'revoke',
    aliases: ['resetlink'],
    description: 'Anile ansyen lyen envitasyon epi kreye yon nouvo.',
    category: 'Group',
    execute: revokeCommand
};