const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function tomp3Command(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const video = quoted?.videoMessage;

    if (!video) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon videyo ak kòmand .tomp3 pou ekstrè odyo li.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-tomp3-')
    );

    const inputPath = path.join(tempDir, 'input-video.mp4');
    const outputPath = path.join(tempDir, 'audio.mp3');

    try {
        const stream = await downloadContentFromMessage(
            video,
            'video'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const buffer = Buffer.concat(chunks);

        if (!buffer.length) {
            throw new Error('Videyo a vid.');
        }

        fs.writeFileSync(inputPath, buffer);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-vn',
            '-codec:a', 'libmp3lame',
            '-b:a', '192k',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Fichye MP3 la pa kreye.');
        }

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-AUDIO.mp3',
            caption: '✅ Odyo videyo a konvèti an MP3.'
        }, { quoted: message });

    } catch (error) {
        console.error('[TOMP3 ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab ekstrè odyo videyo sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'tomp3',
    aliases: ['extractaudio'],
    description: 'Ekstrè odyo nan yon videyo epi konvèti li an MP3.',
    category: 'converter',
    execute: tomp3Command
};