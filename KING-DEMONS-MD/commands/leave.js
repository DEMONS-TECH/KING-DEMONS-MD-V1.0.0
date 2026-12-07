async function leaveCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup
    } = context;

    try {
        const config = require('../src/config');

        const ownerNumber = String(
            config.OWNER_NUMBER || ''
        ).replace(/\D/g, '');

        const senderNumber = String(
            sender.split('@')[0]
        ).replace(/\D/g, '');

        if (!ownerNumber || senderNumber !== ownerNumber) {
            return sock.sendMessage(jid, {
                text: '⛔ Se pwopriyetè KING DEMONS MD sèlman ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        if (!isGroup) {
            return sock.sendMessage(jid, {
                text: '❌ Ou dwe itilize kòmand sa a nan gwoup bot la dwe kite a.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text:
                '👋 KING DEMONS MD ap kite gwoup sa a.\n\n' +
                '⚜️ Mèsi pou akèy la.\n' +
                '— DEMONS-TECH'
        }, { quoted: message });

        await sock.groupLeave(jid);

    } catch (error) {
        console.error('[LEAVE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Yon erè rive pandan bot la t ap eseye kite gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'leave',
    aliases: ['leavegroup', 'exitgroup'],
    description: 'Fè bot la kite gwoup WhatsApp aktyèl la.',
    category: 'Group',
    execute: leaveCommand
};