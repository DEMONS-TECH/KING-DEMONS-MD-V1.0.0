
/**
 * KING DEMONS MD
 * GROUP MODERATION SERVICE
 *
 * Commands:
 * .ban
 * .unban
 * .mute
 * .unmute
 */

// ============================================
// BAN COMMAND
// ============================================

async function banCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup,
        args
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
                text: '⛔ Se sèlman administratè gwoup la ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ KING DEMONS MD dwe administratè gwoup la pou li ka bloke yon manm.'
            }, { quoted: message });
        }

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

        const targetParticipant = metadata.participants.find(
            participant => participant.id === target
        );

        if (!targetParticipant) {
            return sock.sendMessage(jid, {
                text: '❌ Moun sa a pa nan gwoup la.'
            }, { quoted: message });
        }

        if (
            ['admin', 'superadmin'].includes(targetParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Ou pa ka bloke yon administratè.'
            }, { quoted: message });
        }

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


// ============================================
// UNBAN COMMAND
// ============================================

async function unbanCommand(context) {
    const {
        sock,
        message,
        jid
    } = context;

    return sock.sendMessage(jid, {
        text:
            '⚠️ *KING DEMONS MD — UNBAN*\n\n' +
            'Sistèm entèdiksyon pèmanan an poko aktive.\n\n' +
            'Pou kounye a, kòmand .ban la sèlman retire yon manm nan gwoup la.\n' +
            'Li pa anrejistre moun nan nan yon lis BAN.\n\n' +
            'Sistèm UNBAN lan ap disponib lè bazdone moderasyon an fin enstale.'
    }, { quoted: message });
}


// ============================================
// MUTE COMMAND
// ============================================

async function muteCommand(context) {
    const { sock, jid, sender, message } = context;

    try {
        if (!jid.endsWith('@g.us')) {
            await sock.sendMessage(
                jid,
                { text: '❌ Kòmand sa a mache sèlman nan gwoup.' },
                { quoted: message }
            );
            return;
        }

        const metadata = await sock.groupMetadata(jid);
        const participants = metadata.participants;

        const senderNumber = sender.split('@')[0];

        const senderParticipant = participants.find(
            participant =>
                participant.id.split('@')[0] === senderNumber
        );

        const isSenderAdmin =
            senderParticipant?.admin === 'admin' ||
            senderParticipant?.admin === 'superadmin';

        if (!isSenderAdmin) {
            await sock.sendMessage(
                jid,
                { text: '⛔ Se administratè gwoup la sèlman ki ka fèmen gwoup la.' },
                { quoted: message }
            );
            return;
        }

        const botNumber = sock.user.id.split(':')[0].split('@')[0];

        const botParticipant = participants.find(
            participant =>
                participant.id.split('@')[0] === botNumber
        );

        const isBotAdmin =
            botParticipant?.admin === 'admin' ||
            botParticipant?.admin === 'superadmin';

        if (!isBotAdmin) {
            await sock.sendMessage(
                jid,
                { text: '⛔ Bot la dwe administratè pou fèmen gwoup la.' },
                { quoted: message }
            );
            return;
        }

        await sock.groupSettingUpdate(jid, 'announcement');

        await sock.sendMessage(
            jid,
            {
                text:
                    `🔒 *GROUP MUTED*\n\n` +
                    `✅ Gwoup la fèmen avèk siksè.\n` +
                    `👑 Se administratè sèlman ki ka voye mesaj kounye a.\n\n` +
                    `Pou relouvri li: .unmute\n` +
                    `🔥 KING DEMONS MD`
            },
            { quoted: message }
        );

    } catch (error) {
        console.error('[MUTE ERROR]:', error);

        await sock.sendMessage(
            jid,
            { text: '❌ Erè pandan m t ap fèmen gwoup la.' },
            { quoted: message }
        );
    }
}


// ============================================
// UNMUTE COMMAND
// ============================================

async function unmuteCommand(context) {
    const { sock, jid, sender, message } = context;

    try {
        if (!jid.endsWith('@g.us')) {
            await sock.sendMessage(
                jid,
                { text: '❌ Kòmand sa a mache sèlman nan gwoup.' },
                { quoted: message }
            );
            return;
        }

        const metadata = await sock.groupMetadata(jid);
        const participants = metadata.participants;

        const senderNumber = sender.split('@')[0];

        const senderParticipant = participants.find(
            participant =>
                participant.id.split('@')[0] === senderNumber
        );

        const isSenderAdmin =
            senderParticipant?.admin === 'admin' ||
            senderParticipant?.admin === 'superadmin';

        if (!isSenderAdmin) {
            await sock.sendMessage(
                jid,
                { text: '⛔ Se administratè yo sèlman ki ka relouvri gwoup la.' },
                { quoted: message }
            );
            return;
        }

        const botNumber = sock.user.id.split(':')[0].split('@')[0];

        const botParticipant = participants.find(
            participant =>
                participant.id.split('@')[0] === botNumber
        );

        const isBotAdmin =
            botParticipant?.admin === 'admin' ||
            botParticipant?.admin === 'superadmin';

        if (!isBotAdmin) {
            await sock.sendMessage(
                jid,
                { text: '⛔ Bot la dwe administratè pou relouvri gwoup la.' },
                { quoted: message }
            );
            return;
        }

        await sock.groupSettingUpdate(jid, 'not_announcement');

        await sock.sendMessage(
            jid,
            {
                text:
                    `🔓 *GROUP UNMUTED*\n\n` +
                    `✅ Gwoup la relouvri avèk siksè!\n` +
                    `💬 Tout manm kapab voye mesaj ankò.\n\n` +
                    `👑 KING DEMONS MD\n` +
                    `🔥 Powered by DEMONS-TECH`
            },
            { quoted: message }
        );

    } catch (error) {
        console.error('[UNMUTE ERROR]:', error);

        await sock.sendMessage(
            jid,
            { text: '❌ Erè pandan m t ap relouvri gwoup la.' },
            { quoted: message }
        );
    }
}


// ============================================
// SERVICE EXPORTS
// ============================================

module.exports = {
    banCommand,
    unbanCommand,
    muteCommand,
    unmuteCommand
};
