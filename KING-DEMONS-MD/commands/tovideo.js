const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function tovideoCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const sticker = quoted?.stickerMessage;

    if (!sticker) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon sticker anime ak kòmand .tovideo.'
        }, { quoted: message });
    }

    if (!sticker.isAnimated) {
        return sock.sendMessage(jid, {
            text: '⚠️ Sticker sa a pa anime. Kòmand sa a fèt pou sticker anime.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-tovideo-')
    );

    const inputPath = path.join(tempDir, 'sticker.webp');
    const outputPath = path.join(tempDir, 'video.mp4');

    try {
        const stream = await downloadContentFromMessage(
            sticker,
            'sticker'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const buffer = Buffer.concat(chunks);

        if (!buffer.length) {
            throw new Error('Sticker la vid.');
        }

        fs.writeFileSync(inputPath, buffer);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-t', '10',
            '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
            '-an',
            '-c:v', 'libx264',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Fichye videyo a pa kreye.');
        }

        await sock.sendMessage(jid, {
            video: fs.readFileSync(outputPath),
            mimetype: 'video/mp4',
            caption: '✅ Sticker anime a konvèti an videyo MP4.'
        }, { quoted: message });

    } catch (error) {
        console.error('[TOVIDEO ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Konvèsyon an echwe. Verifye sticker la epi eseye ankò.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'tovideo',
    aliases: ['tomp4'],
    description: 'Konvèti yon sticker anime an videyo MP4.',
    category: 'converter',
    execute: tovideoCommand
};