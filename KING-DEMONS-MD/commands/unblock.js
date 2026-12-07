async function unblockCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        args
    } = context;

    try {
        // Jwenn nimewo pwopriyetè bot la
        const config = require('../src/config');

        const ownerNumber = String(config.OWNER_NUMBER || '')
            .replace(/\D/g, '');

        const senderNumber = String(sender || '')
            .split('@')[0]
            .split(':')[0]
            .replace(/\D/g, '');

        // Verifye si moun k ap itilize kòmand lan se mèt bot la
        if (!ownerNumber || senderNumber !== ownerNumber) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        // Jwenn nimewo pou debloke a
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

        // Debloke nimewo a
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

module.exports = {
    name: 'unblock',
    aliases: [],
    description: 'Debloke yon nimewo WhatsApp.',
    category: 'Owner',
    execute: unblockCommand
};