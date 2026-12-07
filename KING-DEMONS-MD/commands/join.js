async function joinCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        args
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

        const link = args[0];

        if (!link) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Tanpri bay lyen envitasyon gwoup la.\n\n' +
                    'Egzanp:\n.join https://chat.whatsapp.com/XXXXXXXX'
            }, { quoted: message });
        }

        const match = link.match(
            /chat\.whatsapp\.com\/([A-Za-z0-9_-]+)/
        );

        if (!match) {
            return sock.sendMessage(jid, {
                text: '❌ Lyen WhatsApp sa a pa sanble yon lyen envitasyon valab.'
            }, { quoted: message });
        }

        const inviteCode = match[1];

        const response = await sock.groupAcceptInvite(inviteCode);

        if (!response) {
            return sock.sendMessage(jid, {
                text: '❌ WhatsApp pa konfime antre bot la nan gwoup la.'
            }, { quoted: message });
        }

        return sock.sendMessage(jid, {
            text:
                '✅ *KING DEMONS MD ANTRE NAN GWÒP LA!*\n\n' +
                `🆔 *Group ID:* ${response}\n\n` +
                '👑 Powered by DEMONS-TECH'
        }, { quoted: message });

    } catch (error) {
        console.error('[JOIN COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab antre nan gwoup la.\n\n' +
                'Verifye si lyen an valab, si envitasyon an toujou aktif, epi si bot la pa deja nan gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'join',
    aliases: ['joingroup'],
    description: 'Fè bot la antre nan yon gwoup atravè yon lyen envitasyon.',
    category: 'Group',
    execute: joinCommand
};