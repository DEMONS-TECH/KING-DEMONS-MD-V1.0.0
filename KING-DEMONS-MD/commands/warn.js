// Lis avètisman yo
const warnings = new Map();

async function warnCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup,
        args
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
                text: '⛔ Se sèlman administratè ki ka bay WARN.'
            }, { quoted: message });
        }

        // Verifye dwa bot la
        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè gwoup la.'
            }, { quoted: message });
        }

        // Jwenn manm pou bay avètisman an
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const target = contextInfo?.mentionedJid?.[0]
            || contextInfo?.participant;

        if (!target) {
            return sock.sendMessage(jid, {
                text: '❌ Tag manm ou vle bay avètisman an.\n\nEgzanp: .warn @moun'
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

        if (['admin', 'superadmin'].includes(targetParticipant.admin)) {
            return sock.sendMessage(jid, {
                text: '⛔ Ou pa ka bay yon administratè WARN.'
            }, { quoted: message });
        }

        // Anpeche administratè a bay tèt li avètisman
        if (target === sender) {
            return sock.sendMessage(jid, {
                text: '❌ Ou pa ka bay tèt ou WARN.'
            }, { quoted: message });
        }

        // Anrejistre avètisman an
        const warningKey = `${jid}:${target}`;

        const currentWarnings = warnings.get(warningKey) || 0;
        const newWarnings = currentWarnings + 1;

        warnings.set(warningKey, newWarnings);

        const reason = args.join(' ') || 'Pa gen rezon presize';

        return sock.sendMessage(jid, {
            text:
                `⚠️ *KING DEMONS MD — WARNING*\n\n` +
                `👤 Manm: @${target.split('@')[0]}\n` +
                `🔢 Avètisman: ${newWarnings}/3\n` +
                `📝 Rezon: ${reason}\n\n` +
                (newWarnings >= 3
                    ? '🚨 Manm sa a rive nan 3 WARN.'
                    : '⚠️ Tanpri respekte règ gwoup la.'),
            mentions: [target]
        }, { quoted: message });

    } catch (error) {
        console.error('[WARN COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Yon erè rive pandan WARN lan.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'warn',
    aliases: [],
    description: 'Bay yon manm avètisman.',
    category: 'Moderation',
    execute: warnCommand
};