async function saveppCommand(context) {
    const {
        sock,
        message,
        jid,
        args
    } = context;

    try {
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const mentionedJid =
            contextInfo?.mentionedJid?.[0];

        const quotedParticipant =
            contextInfo?.participant;

        let target = mentionedJid || quotedParticipant;

        if (!target && args[0]) {
            const number = args[0].replace(/\D/g, '');

            if (number.length < 7) {
                return sock.sendMessage(jid, {
                    text: '❌ Nimewo ou bay la pa sanble valab.'
                }, { quoted: message });
            }

            target = `${number}@s.whatsapp.net`;
        }

        if (!target) {
            target = jid;
        }

        let profilePicture;

        try {
            profilePicture = await sock.profilePictureUrl(
                target,
                'image'
            );
        } catch {
            return sock.sendMessage(jid, {
                text:
                    '❌ Mwen pa kapab jwenn foto pwofil moun sa a.\n\n' +
                    'Foto a ka pa disponib akoz paramèt konfidansyalite WhatsApp.'
            }, { quoted: message });
        }

        return sock.sendMessage(jid, {
            image: { url: profilePicture },
            caption:
                `✅ *FOTO PWOFIL LA PARE!*\n\n` +
                `👤 *Moun:* @${target.split('@')[0]}\n` +
                `📥 Ou kapab sove foto a sou telefòn ou kounye a.\n\n` +
                `👑 KING DEMONS MD`,
            mentions: [target]
        }, { quoted: message });

    } catch (error) {
        console.error('[SAVEPP COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan m ap prepare foto pwofil la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'savepp',
    aliases: ['downloadpp', 'saveprofile'],
    description: 'Jwenn epi voye foto pwofil yon moun pou sove.',
    category: 'Profile',
    execute: saveppCommand
};