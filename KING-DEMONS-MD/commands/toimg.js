const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function toimgCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const sticker = quoted?.stickerMessage;

    if (!sticker) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon sticker ak kòmand .toimg pou konvèti li an PNG.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-toimg-')
    );

    const inputPath = path.join(tempDir, 'sticker.webp');
    const outputPath = path.join(tempDir, 'image.png');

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
            '-frames:v', '1',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Konvèsyon an pa reyisi.');
        }

        await sock.sendMessage(jid, {
            image: fs.readFileSync(outputPath),
            caption: '✅ Sticker konvèti an PNG avèk siksè.'
        }, { quoted: message });

    } catch (error) {
        console.error('[TOIMG ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab konvèti sticker sa a. Eseye yon lòt sticker.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'toimg',
    aliases: ['topng'],
    description: 'Konvèti yon sticker an imaj PNG.',
    category: 'converter',
    execute: toimgCommand
};