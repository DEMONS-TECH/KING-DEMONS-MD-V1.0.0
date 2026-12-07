async function viewonceCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    if (!quoted) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon mesaj View Once ak kòmand .viewonce.'
        }, { quoted: message });
    }

    const viewOnceMessage =
        quoted.viewOnceMessage?.message ||
        quoted.viewOnceMessageV2?.message ||
        quoted.viewOnceMessageV2Extension?.message;

    if (!viewOnceMessage) {
        return sock.sendMessage(jid, {
            text: '⚠️ Mesaj ou reponn lan pa parèt kòm yon mesaj View Once.'
        }, { quoted: message });
    }

    const hasImage = Boolean(viewOnceMessage.imageMessage);
    const hasVideo = Boolean(viewOnceMessage.videoMessage);

    let type = 'enkoni';

    if (hasImage) {
        type = 'foto';
    } else if (hasVideo) {
        type = 'videyo';
    }

    return sock.sendMessage(jid, {
        text:
            `🔒 *KING DEMONS MD — VIEW ONCE*\n\n` +
            `✅ Mesaj la idantifye kòm View Once.\n` +
            `📁 Kalite: ${type}\n\n` +
            `🛡️ Bot la respekte pwoteksyon vi prive WhatsApp la. Li pa kontoune View Once ni rekipere kontni ki pa aksesib nòmalman.`
    }, { quoted: message });
}

module.exports = {
    name: 'viewonce',
    aliases: ['vo'],
    description: 'Idantifye mesaj View Once san kontoune pwoteksyon li.',
    category: 'privacy',
    execute: viewonceCommand
};