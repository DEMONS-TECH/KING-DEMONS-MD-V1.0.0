async function grouppicCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        isGroup
    } = context;

    if (!isGroup) {
        return sock.sendMessage(jid, {
            text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
        }, { quoted: message });
    }

    try {
        const metadata = await sock.groupMetadata(jid);

        const senderParticipant = metadata.participants.find(
            participant => participant.id === sender
        );

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

        const botParticipant = metadata.participants.find(
            participant => participant.id === botJid
        );

        if (
            !senderParticipant ||
            !['admin', 'superadmin'].includes(senderParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman administratè ki ka chanje foto gwoup la.'
            }, { quoted: message });
        }

        if (
            !botParticipant ||
            !['admin', 'superadmin'].includes(botParticipant.admin)
        ) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la dwe administratè pou li chanje foto gwoup la.'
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
                    '❌ Voye yon foto avèk kòmand lan oswa reponn yon foto.\n\n' +
                    'Egzanp: .grouppic'
            }, { quoted: message });
        }

        const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
        const { randomBytes } = require('crypto');
        const fs = require('fs');
        const path = require('path');

        const imageSource = message.message?.imageMessage
            ? message.message.imageMessage
            : quotedMessage.imageMessage;

        const stream = await downloadContentFromMessage(
            imageSource,
            'image'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const imageBuffer = Buffer.concat(chunks);

        if (!imageBuffer.length) {
            throw new Error('Image download returned empty data');
        }

        const tempPath = path.join(
            require('os').tmpdir(),
            `king-demons-${randomBytes(8).toString('hex')}.jpg`
        );

        try {
            fs.writeFileSync(tempPath, imageBuffer);

            await sock.updateProfilePicture(
                jid,
                { url: tempPath }
            );
        } finally {
            if (fs.existsSync(tempPath)) {
                fs.unlinkSync(tempPath);
            }
        }

        return sock.sendMessage(jid, {
            text: '✅ Foto gwoup la chanje avèk siksè.'
        }, { quoted: message });

    } catch (error) {
        console.error('[GROUPPIC COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan chanjman foto gwoup la. Verifye foto a epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'grouppic',
    aliases: ['setgrouppic'],
    description: 'Chanje foto pwofil gwoup la.',
    category: 'Group',
    execute: grouppicCommand
};