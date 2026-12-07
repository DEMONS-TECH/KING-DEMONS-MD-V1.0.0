async function getppCommand(context) {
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
                    '❌ Mwen pa kapab jwenn foto pwofil sa a.\n\n' +
                    'Moun nan ka gen paramèt konfidansyalite ki bloke aksè a, oswa li pa gen foto pwofil.'
            }, { quoted: message });
        }

        return sock.sendMessage(jid, {
            image: { url: profilePicture },
            caption:
                `👑 *KING DEMONS MD — PROFILE PICTURE*\n\n` +
                `👤 *Moun:* @${target.split('@')[0]}\n` +
                `⚜️ *DEMONS-TECH*`,
            mentions: [target]
        }, { quoted: message });

    } catch (error) {
        console.error('[GETPP COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Yon erè rive pandan m ap chèche foto pwofil la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'getpp',
    aliases: ['pp', 'profilepic'],
    description: 'Montre foto pwofil yon moun.',
    category: 'Profile',
    execute: getppCommand
};