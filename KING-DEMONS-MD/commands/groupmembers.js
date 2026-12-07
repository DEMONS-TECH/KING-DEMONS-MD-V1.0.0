async function groupmembersCommand(context) {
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

        if (participants.length === 0) {
            return sock.sendMessage(jid, {
                text: '⚠️ Pa gen okenn manm ki disponib nan lis la.'
            }, { quoted: message });
        }

        const memberList = participants.map((participant, index) => {
            const number = participant.id.split('@')[0];

            let role = '👤 Manm';

            if (participant.admin === 'admin') {
                role = '🛡️ Administratè';
            } else if (participant.admin === 'superadmin') {
                role = '👑 Kreyatè / Superadministratè';
            }

            return `${index + 1}. @${number}\n   ${role}`;
        }).join('\n\n');

        const text =
            `👑 *KING DEMONS MD — GROUP MEMBERS*\n\n` +
            `📛 *Gwoup:* ${metadata.subject}\n` +
            `👥 *Total manm:* ${participants.length}\n\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `${memberList}\n` +
            `━━━━━━━━━━━━━━━━━━\n\n` +
            `⚜️ *DEMONS-TECH*`;

        return sock.sendMessage(jid, {
            text,
            mentions: participants.map(participant => participant.id)
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPMEMBERS ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan m ap chèche lis manm gwoup la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'groupmembers',
    aliases: ['members', 'gmember'],
    description: 'Montre lis manm ak administratè gwoup la.',
    category: 'Group',
    execute: groupmembersCommand
};