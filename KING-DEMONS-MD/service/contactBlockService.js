
const config = require('../src/config');

// ============================================
// OWNER VALIDATION
// ============================================

function isOwner(sender, allowSuffix = false) {
    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .split(':')[0]
        .replace(/\D/g, '');

    if (!ownerNumber || !senderNumber) return false;

    return allowSuffix
        ? senderNumber.endsWith(ownerNumber)
        : senderNumber === ownerNumber;
}

// ============================================
// GET TARGET CONTACT
// ============================================

function getTarget(target) {
    if (!target) return null;

    if (target.includes('@')) {
        return target;
    }

    const number = target.replace(/\D/g, '');

    if (number.length < 8 || number.length > 15) {
        return false;
    }

    return `${number}@s.whatsapp.net`;
}

// ============================================
// BLOCK COMMAND
// ============================================

async function blockCommand(context) {
    const { sock, jid, sender, args, message } = context;

    if (!isOwner(sender, true)) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka bloke kontak.'
        });
    }

    let target = args[0];

    if (!target) {
        target = message?.message?.extendedTextMessage
            ?.contextInfo?.participant;
    }

    if (!target) {
        return sock.sendMessage(jid, {
            text:
                '🚫 *BLOCK CONTACT*\n\n' +
                'Itilizasyon:\n' +
                '.block 509XXXXXXXX\n\n' +
                'Ou kapab reponn mesaj yon moun tou epi itilize .block.'
        });
    }

    const targetJid = getTarget(target);

    if (!targetJid) {
        return sock.sendMessage(jid, {
            text: '⚠️ Nimewo telefòn nan pa valab.'
        });
    }

    const botJid = sock.user?.id?.split(':')[0];

    if (
        targetJid === sock.user?.id ||
        targetJid.split('@')[0] === botJid
    ) {
        return sock.sendMessage(jid, {
            text: '⚠️ Bot la pa kapab bloke pwòp kont li.'
        });
    }

    try {
        await sock.updateBlockStatus(targetJid, 'block');

        return sock.sendMessage(jid, {
            text:
                '🚫 *KONTAK BLOKE!*\n\n' +
                `👤 Kontak: ${targetJid}\n\n` +
                'WhatsApp bloke kontak sa a sou kont bot la.'
        });
    } catch (error) {
        console.error('[BLOCK ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab bloke kontak sa a.'
        });
    }
}

// ============================================
// UNBLOCK COMMAND
// ============================================

async function unblockCommand(context) {
    const { sock, message, jid, sender, args } = context;

    try {
        if (!isOwner(sender)) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        if (!args[0]) {
            return sock.sendMessage(jid, {
                text: '❌ Bay nimewo WhatsApp ou vle debloke a.\n\nEgzanp: .unblock 509XXXXXXXX'
            }, { quoted: message });
        }

        const number = args[0].replace(/\D/g, '');

        if (number.length < 7) {
            return sock.sendMessage(jid, {
                text: '❌ Nimewo ou antre a pa sanble valab.'
            }, { quoted: message });
        }

        const target = `${number}@s.whatsapp.net`;

        await sock.updateBlockStatus(target, 'unblock');

        return sock.sendMessage(jid, {
            text: `✅ Nimewo +${number} debloke avèk siksè.`
        }, { quoted: message });

    } catch (error) {
        console.error('[UNBLOCK COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan operasyon deblokaj la.'
        }, { quoted: message });
    }
}

// ============================================
// UNBLOCK USER COMMAND
// ============================================

async function unblockUserCommand(context) {
    const { sock, jid, sender, args, message } = context;

    if (!isOwner(sender, true)) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka debloke kontak.'
        });
    }

    let target = args[0];

    if (!target) {
        target = message?.message?.extendedTextMessage
            ?.contextInfo?.participant;
    }

    if (!target) {
        return sock.sendMessage(jid, {
            text:
                '🔓 *UNBLOCK CONTACT*\n\n' +
                'Itilizasyon:\n' +
                '.unblockuser 509XXXXXXXX\n\n' +
                'Ou kapab reponn mesaj yon moun epi itilize .unblockuser tou.'
        });
    }

    const targetJid = getTarget(target);

    if (!targetJid) {
        return sock.sendMessage(jid, {
            text: '⚠️ Nimewo telefòn nan pa valab.'
        });
    }

    try {
        await sock.updateBlockStatus(targetJid, 'unblock');

        return sock.sendMessage(jid, {
            text:
                '🔓 *KONTAK DEBLOKE!*\n\n' +
                `👤 Kontak: ${targetJid}\n\n` +
                'Kontak sa a pa bloke ankò sou WhatsApp bot la.'
        });
    } catch (error) {
        console.error('[UNBLOCK USER ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab debloke kontak sa a.'
        });
    }
}

// ============================================
// EXPORT SERVICE
// ============================================

module.exports = {
    blockCommand,
    unblockCommand,
    unblockUserCommand
};
