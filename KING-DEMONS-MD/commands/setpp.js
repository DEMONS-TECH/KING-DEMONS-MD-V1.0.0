const {
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

async function setppCommand(context) {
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
                text: '⛔ Se pwopriyetè bot la sèlman ki ka chanje foto pwofil li.'
            }, { quoted: message });
        }

        const quotedMessage =
            message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

        const imageMessage =
            message.message?.imageMessage ||
            quotedMessage?.imageMessage;

        if (!imageMessage) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Voye yon foto ak kòmand sa a, oswa reponn yon foto avèk li.\n\n' +
                    'Egzanp: .setpp'
            }, { quoted: message });
        }

        const stream = await downloadContentFromMessage(
            imageMessage,
            'image'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const imageBuffer = Buffer.concat(chunks);

        if (!imageBuffer.length) {
            throw new Error('Imaj la vid.');
        }

        await sock.updateProfilePicture(
            sock.user.id,
            imageBuffer
        );

        return sock.sendMessage(jid, {
            text:
                '✅ *FOTO PWOFIL BOT LA CHANJE!*\n\n' +
                '👑 KING DEMONS MD\n' +
                '⚜️ Powered by DEMONS-TECH'
        }, { quoted: message });

    } catch (error) {
        console.error('[SETPP COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab chanje foto pwofil la.\n\n' +
                'Verifye imaj la epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'setpp',
    aliases: ['setprofile', 'botpp'],
    description: 'Chanje foto pwofil WhatsApp bot la.',
    category: 'Owner',
    execute: setppCommand
};