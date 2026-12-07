async function delppCommand(context) {
    const {
        sock,
        message,
        jid,
        sender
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
                text: '⛔ Se pwopriyetè KING DEMONS MD sèlman ki ka retire foto pwofil bot la.'
            }, { quoted: message });
        }

        await sock.removeProfilePicture(sock.user.id);

        return sock.sendMessage(jid, {
            text:
                '✅ *FOTO PWOFIL LA RETIRE!*\n\n' +
                '👑 KING DEMONS MD\n' +
                'Foto pwofil bot la retire avèk siksè.\n\n' +
                '⚜️ Powered by DEMONS-TECH'
        }, { quoted: message });

    } catch (error) {
        console.error('[DELPP COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab retire foto pwofil la.\n\n' +
                'Verifye koneksyon WhatsApp bot la epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'delpp',
    aliases: ['removepp', 'deletepp'],
    description: 'Retire foto pwofil WhatsApp bot la.',
    category: 'Owner',
    execute: delppCommand
};