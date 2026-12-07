async function statusCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        args
    } = context;

    try {
        const config = require('../src/config');

        const ownerNumber = String(config.OWNER_NUMBER || '')
            .replace(/\D/g, '');

        const senderNumber = String(sender || '')
            .split('@')[0]
            .split(':')[0]
            .replace(/\D/g, '');

        // Verifye pwopriyetè bot la
        if (!ownerNumber || senderNumber !== ownerNumber) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka pibliye Status.'
            }, { quoted: message });
        }

        const statusText = args.join(' ').trim();

        if (!statusText) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Ou dwe ekri tèks Status la.\n\n' +
                    'Egzanp: .status KING DEMONS MD ONLINE 👑'
            }, { quoted: message });
        }

        // Pibliye tèks la kòm WhatsApp Status
        await sock.sendMessage('status@broadcast', {
            text: statusText
        });

        return sock.sendMessage(jid, {
            text:
                '✅ *STATUS PUBLISHED*\n\n' +
                '👑 KING DEMONS MD pibliye Status tèks la avèk siksè.'
        }, { quoted: message });

    } catch (error) {
        console.error('[STATUS COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan piblikasyon Status la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'status',
    aliases: ['poststatus'],
    description: 'Pibliye yon tèks kòm WhatsApp Status.',
    category: 'Status',
    execute: statusCommand
};