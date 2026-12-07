const config = require('../src/config');

async function unblockUserCommand(context) {
    const { sock, jid, sender, args, message } = context;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .replace(/\D/g, '');

    const isOwner =
        ownerNumber &&
        senderNumber.endsWith(ownerNumber);

    if (!isOwner) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka debloke kontak.'
        });
    }

    let target = args[0];

    // Use the quoted sender when no number is provided.
    if (!target) {
        target =
            message?.message?.extendedTextMessage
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

    let targetJid;

    if (target.includes('@')) {
        targetJid = target;
    } else {
        const number = target.replace(/\D/g, '');

        if (number.length < 8 || number.length > 15) {
            return sock.sendMessage(jid, {
                text: '⚠️ Nimewo telefòn nan pa valab.'
            });
        }

        targetJid = `${number}@s.whatsapp.net`;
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

module.exports = {
    name: 'unblockuser',
    aliases: ['unblockcontact'],
    description: 'Debloke yon kontak WhatsApp',
    category: 'Owner',
    execute: unblockUserCommand
};