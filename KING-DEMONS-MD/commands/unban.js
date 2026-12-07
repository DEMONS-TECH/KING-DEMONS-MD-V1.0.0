async function unbanCommand(context) {
    const {
        sock,
        message,
        jid,
        isGroup
    } = context;

    return sock.sendMessage(jid, {
        text:
            '⚠️ *KING DEMONS MD — UNBAN*\n\n' +
            'Sistèm entèdiksyon pèmanan an poko aktive.\n\n' +
            'Pou kounye a, kòmand .ban la sèlman retire yon manm nan gwoup la.\n' +
            'Li pa anrejistre moun nan nan yon lis BAN.\n\n' +
            'Sistèm UNBAN lan ap disponib lè bazdone moderasyon an fin enstale.'
    }, { quoted: message });
}

module.exports = {
    name: 'unban',
    aliases: [],
    description: 'Retire entèdiksyon yon manm.',
    category: 'Moderation',
    execute: unbanCommand
};