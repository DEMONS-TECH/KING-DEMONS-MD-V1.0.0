const config = require('../src/config');

async function blockCommand(context) {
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
            text: '⛔ Se pwopriyetè bot la ki ka bloke kontak.'
        });
    }

    let target = args[0];

    // If the owner replies to a message, use its sender.
    if (!target) {
        const quotedParticipant =
            message?.message?.extendedTextMessage
                ?.contextInfo?.participant;

        if (quotedParticipant) {
            target = quotedParticipant;
        }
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

    // Accept a WhatsApp JID or a phone number.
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

    if (targetJid === sock.user?.id) {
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

module.exports = {
    name: 'block',
    aliases: ['blockuser'],
    description: 'Bloke yon kontak WhatsApp',
    category: 'Owner',
    execute: blockCommand
};