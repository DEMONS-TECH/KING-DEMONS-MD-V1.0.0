const {
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

async function takeCommand(context) {
    const {
        sock,
        message,
        jid,
        args
    } = context;

    try {
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const quotedMessage = contextInfo?.quotedMessage;

        const stickerMessage =
            message.message?.stickerMessage ||
            quotedMessage?.stickerMessage;

        if (!stickerMessage) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Tanpri reponn yon sticker avèk kòmand sa a.\n\n' +
                    'Egzanp:\n' +
                    '.take DEMONS-TECH | KING DEMONS'
            }, { quoted: message });
        }

        const input = args.join(' ').trim();

        if (!input || !input.includes('|')) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Fòma kòmand lan pa kòrèk.\n\n' +
                    'Itilize:\n' +
                    '.take PackName | AuthorName'
            }, { quoted: message });
        }

        const [packName, authorName] = input
            .split('|')
            .map(value => value.trim());

        if (!packName || !authorName) {
            return sock.sendMessage(jid, {
                text: '❌ Ou dwe bay non pake a ak non otè a.'
            }, { quoted: message });
        }

        const stream = await downloadContentFromMessage(
            stickerMessage,
            'sticker'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const stickerBuffer = Buffer.concat(chunks);

        if (!stickerBuffer.length) {
            throw new Error('Sticker la vid.');
        }

        return sock.sendMessage(jid, {
            sticker: stickerBuffer,
            packname: packName,
            author: authorName
        }, { quoted: message });

    } catch (error) {
        console.error('[TAKE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab modifye enfòmasyon sticker la.\n\n' +
                'Verifye sticker la epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'take',
    aliases: ['steal', 'rename'],
    description: 'Chanje non pake ak non otè yon sticker.',
    category: 'Media',
    execute: takeCommand
};