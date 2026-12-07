async function resetwarnCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup
    } = context;

    // Verifye si se nan yon gwoup kòmand lan fèt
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

        // Verifye si moun nan se administratè
        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka itilize resetwarn.'
            }, { quoted: message });
        }

        // Jwenn manm yo dwe reset WARN li
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const target = contextInfo?.mentionedJid?.[0]
            || contextInfo?.participant;

        if (!target) {
            return sock.sendMessage(jid, {
                text: '❌ Tag manm ou vle reset WARN li.\n\nEgzanp: .resetwarn @moun'
            }, { quoted: message });
        }

        const targetParticipant = metadata.participants.find(
            participant => participant.id === target
        );

        if (!targetParticipant) {
            return sock.sendMessage(jid, {
                text: '❌ Manm sa a pa nan gwoup la.'
            }, { quoted: message });
        }

        return sock.sendMessage(jid, {
            text:
                `⚠️ *KING DEMONS MD — RESET WARN*\n\n` +
                `👤 Manm: @${target.split('@')[0]}\n\n` +
                `ℹ️ Sistèm reset WARN lan poko konekte ak bazdone moderasyon an.\n` +
                `Pa gen okenn avètisman reyèl ki te efase.`,
            mentions: [target]
        }, { quoted: message });

    } catch (error) {
        console.error('[RESETWARN COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan operasyon reset WARN lan.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'resetwarn',
    aliases: ['clearwarn'],
    description: 'Reyinisyalize avètisman yon manm.',
    category: 'Moderation',
    execute: resetwarnCommand
};