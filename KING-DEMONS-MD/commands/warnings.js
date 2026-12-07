async function warningsCommand(context) {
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

        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka verifye WARN yo.'
            }, { quoted: message });
        }

        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const target = contextInfo?.mentionedJid?.[0]
            || contextInfo?.participant;

        if (!target) {
            return sock.sendMessage(jid, {
                text: '❌ Tag manm ou vle verifye a.\n\nEgzanp: .warnings @moun'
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
                `📋 *KING DEMONS MD — WARNINGS*\n\n` +
                `👤 Manm: @${target.split('@')[0]}\n` +
                `⚠️ Kantite WARN: Done yo poko konekte ak yon depo pataje.\n\n` +
                `📝 N ap aktive verifikasyon WARN yo lè sistèm moderasyon an fin konekte.`,
            mentions: [target]
        }, { quoted: message });

    } catch (error) {
        console.error('[WARNINGS COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan verifikasyon WARN yo.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'warnings',
    aliases: ['warns'],
    description: 'Verifye kantite avètisman yon manm.',
    category: 'Moderation',
    execute: warningsCommand
};