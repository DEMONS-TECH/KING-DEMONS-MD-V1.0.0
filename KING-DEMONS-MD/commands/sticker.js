const {
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

const { execFile } = require('child_process');
const { promisify } = require('util');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');

const execFileAsync = promisify(execFile);

async function downloadMedia(media, type) {
    const stream = await downloadContentFromMessage(media, type);
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(chunk);
    }

    return Buffer.concat(chunks);
}

async function stickerCommand(context) {
    const {
        sock,
        message,
        jid
    } = context;

    const tempDir = path.join(
        os.tmpdir(),
        `king-demons-${Date.now()}`
    );

    try {
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const quotedMessage = contextInfo?.quotedMessage;

        const image =
            message.message?.imageMessage ||
            quotedMessage?.imageMessage;

        const video =
            message.message?.videoMessage ||
            quotedMessage?.videoMessage;

        if (!image && !video) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Voye yon foto oswa yon ti videyo, oubyen reponn medya a avèk kòmand lan.\n\n' +
                    'Egzanp: .sticker'
            }, { quoted: message });
        }

        if (video && video.seconds > 10) {
            return sock.sendMessage(jid, {
                text: '❌ Videyo a twò long. Tanpri itilize yon videyo 10 segonn oswa mwens.'
            }, { quoted: message });
        }

        await fs.mkdir(tempDir, { recursive: true });

        const inputPath = path.join(
            tempDir,
            video ? 'input.mp4' : 'input.jpg'
        );

        const outputPath = path.join(
            tempDir,
            'sticker.webp'
        );

        const mediaBuffer = await downloadMedia(
            image || video,
            image ? 'image' : 'video'
        );

        await fs.writeFile(inputPath, mediaBuffer);

        if (image) {
            await execFileAsync('ffmpeg', [
                '-y',
                '-i', inputPath,
                '-vf',
                'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
                '-vcodec', 'libwebp',
                '-lossless', '0',
                '-q:v', '75',
                outputPath
            ]);
        } else {
            await execFileAsync('ffmpeg', [
                '-y',
                '-i', inputPath,
                '-t', '10',
                '-vf',
                'fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
                '-vcodec', 'libwebp',
                '-loop', '0',
                '-preset', 'default',
                '-an',
                '-vsync', '0',
                outputPath
            ]);
        }

        const stickerBuffer = await fs.readFile(outputPath);

        return await sock.sendMessage(jid, {
            sticker: stickerBuffer
        }, { quoted: message });

    } catch (error) {
        console.error('[STICKER COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab kreye sticker la.\n\n' +
                'Verifye si FFmpeg enstale sou Railway epi eseye ankò.'
        }, { quoted: message });

    } finally {
        await fs.rm(tempDir, {
            recursive: true,
            force: true
        }).catch(() => {});
    }
}

module.exports = {
    name: 'sticker',
    aliases: ['s', 'stiker'],
    description: 'Konvèti foto oswa videyo kout an sticker WhatsApp.',
    category: 'Media',
    execute: stickerCommand
};