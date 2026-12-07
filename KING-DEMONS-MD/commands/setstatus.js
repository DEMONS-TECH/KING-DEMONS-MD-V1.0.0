async function setstatusCommand(context) {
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
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka chanje About bot la.'
            }, { quoted: message });
        }

        const newStatus = args.join(' ').trim();

        if (!newStatus) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Ekri nouvo enfòmasyon pwofil la.\n\n' +
                    'Egzanp: .setstatus KING DEMONS MD 👑 OFFICIAL BOT'
            }, { quoted: message });
        }

        if (newStatus.length > 139) {
            return sock.sendMessage(jid, {
                text: '❌ Tèks About la twò long. Mete 139 karaktè oswa mwens.'
            }, { quoted: message });
        }

        // Modifye About WhatsApp la
        await sock.updateProfileStatus(newStatus);

        return sock.sendMessage(jid, {
            text:
                '✅ *PROFILE STATUS UPDATED*\n\n' +
                `📝 Nouvo About:\n${newStatus}`
        }, { quoted: message });

    } catch (error) {
        console.error('[SETSTATUS COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan chanjman About pwofil la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'setstatus',
    aliases: ['setabout'],
    description: 'Modifye About pwofil WhatsApp bot la.',
    category: 'Owner',
    execute: setstatusCommand
};