async function groupownerCommand(context) {
    const {
        sock,
        message,
        jid,
        isGroup
    } = context;

    if (!isGroup) {
        return sock.sendMessage(jid, {
            text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
        }, { quoted: message });
    }

    try {
        const metadata = await sock.groupMetadata(jid);

        const ownerJid = metadata.owner;

        if (!ownerJid) {
            return sock.sendMessage(jid, {
                text: '⚠️ Enfòmasyon sou kreyatè gwoup la pa disponib.'
            }, { quoted: message });
        }

        const ownerNumber = ownerJid.split('@')[0];

        return sock.sendMessage(jid, {
            text:
                `👑 *KING DEMONS MD — GROUP OWNER*\n\n` +
                `📛 *Non gwoup:* ${metadata.subject}\n` +
                `👑 *Kreyatè gwoup la:* @${ownerNumber}\n\n` +
                `⚜️ *DEMONS-TECH*`
            ,
            mentions: [ownerJid]
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPOWNER ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan m ap chèche enfòmasyon sou kreyatè gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupowner',
    aliases: ['gowner', 'creator'],
    description: 'Montre kreyatè gwoup WhatsApp la.',
    category: 'Group',
    execute: groupownerCommand
};