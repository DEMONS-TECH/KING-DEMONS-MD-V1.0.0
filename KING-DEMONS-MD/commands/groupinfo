async function groupinfoCommand(context) {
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

        const participants = metadata.participants || [];

        const admins = participants.filter(
            participant =>
                ['admin', 'superadmin'].includes(participant.admin)
        );

        const groupName = metadata.subject || 'Pa disponib';

        const description =
            metadata.desc || 'Pa gen deskripsyon.';

        const creationDate = metadata.creation
            ? new Date(metadata.creation * 1000).toLocaleString('fr-FR')
            : 'Pa disponib';

        const adminList = admins.length
            ? admins.map((admin, index) =>
                `${index + 1}. @${admin.id.split('@')[0]}`
            ).join('\n')
            : 'Pa gen administratè ki disponib.';

        const text =
            `👑 *KING DEMONS MD — GROUP INFO*\n\n` +
            `📛 *Non:* ${groupName}\n` +
            `🆔 *Group ID:* ${jid}\n` +
            `👥 *Total manm:* ${participants.length}\n` +
            `👑 *Administratè:* ${admins.length}\n` +
            `📅 *Kreyasyon:* ${creationDate}\n\n` +
            `📝 *Deskripsyon:*\n${description}\n\n` +
            `⚜️ *LIS ADMINISTRATÈ YO*\n${adminList}`;

        return sock.sendMessage(jid, {
            text,
            mentions: admins.map(admin => admin.id)
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPINFO COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan rekiperasyon enfòmasyon gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupinfo',
    aliases: ['ginfo'],
    description: 'Montre enfòmasyon detaye sou gwoup la.',
    category: 'Group',
    execute: groupinfoCommand
};