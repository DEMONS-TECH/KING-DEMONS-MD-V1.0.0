async function banCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup,
        args
    } = context;

    // Verifye si se nan yon gwoup kòmand lan fèt
    if (!isGroup) {
        return sock.sendMessage(jid, {
            text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
        }, { quoted: message });
    }

    try {
        // Jwenn enfòmasyon gwoup la
        const metadata = await sock.groupMetadata(jid);

        const senderParticipant = metadata.participants.find(
            participant => participant.id === sender
        );

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

        const botParticipant = metadata.participants.find(
            participant => participant.id === botJid
        );

        // Verifye dwa administratè moun k ap itilize kòmand lan
        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè gwoup la ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        // Verifye si bot la se admin
        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ KING DEMONS MD dwe administratè gwoup la pou li ka bloke yon manm.'
            }, { quoted: message });
        }

        // Chèche moun pou bloke a
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        let target = contextInfo?.mentionedJid?.[0]
            || contextInfo?.participant;

        if (!target && args[0]) {
            const number = args[0].replace(/\D/g, '');

            if (number.length < 7) {
                return sock.sendMessage(jid, {
                    text: '❌ Nimewo a pa valab. Egzanp: .ban 509XXXXXXXX'
                }, { quoted: message });
            }

            target = `${number}@s.whatsapp.net`;
        }

        if (!target) {
            return sock.sendMessage(jid, {
                text: '❌ Tag yon manm oswa bay nimewo li.\n\nEgzanp: .ban @moun'
            }, { quoted: message });
        }

        // Verifye si moun nan nan gwoup la
        const targetParticipant = metadata.participants.find(
            participant => participant.id === target
        );

        if (!targetParticipant) {
            return sock.sendMessage(jid, {
                text: '❌ Moun sa a pa nan gwoup la.'
            }, { quoted: message });
        }

        // Pa pèmèt bloke yon administratè
        if (
            ['admin', 'superadmin'].includes(targetParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Ou pa ka bloke yon administratè.'
            }, { quoted: message });
        }

        // Bloke moun nan lè w retire li nan gwoup la
        await sock.groupParticipantsUpdate(
            jid,
            [target],
            'remove'
        );

        return sock.sendMessage(jid, {
            text: `🚫 @${target.split('@')[0]} retire nan gwoup la avèk siksè.`,
            mentions: [target]
        }, { quoted: message });

    } catch (error) {
        console.error('[BAN COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Yon erè rive pandan bot la t ap eseye retire manm nan.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'ban',
    aliases: [],
    description: 'Retire yon manm nan gwoup la.',
    category: 'Group',
    execute: banCommand
};