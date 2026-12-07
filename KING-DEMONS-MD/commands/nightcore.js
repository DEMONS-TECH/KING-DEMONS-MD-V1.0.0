const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function nightcoreCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const audio = quoted?.audioMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon fichye odyo oswa nòt vokal ak .nightcore.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-nightcore-')
    );

    const inputPath = path.join(tempDir, 'input-audio');
    const outputPath = path.join(tempDir, 'nightcore.mp3');

    try {
        const stream = await downloadContentFromMessage(
            audio,
            'audio'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const buffer = Buffer.concat(chunks);

        if (!buffer.length) {
            throw new Error('Odyo a vid.');
        }

        fs.writeFileSync(inputPath, buffer);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-filter:a', 'asetrate=44100*1.25,aresample=44100',
            '-codec:a', 'libmp3lame',
            '-b:a', '192k',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Odyo Nightcore la pa kreye.');
        }

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-NIGHTCORE.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[NIGHTCORE ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab aplike efè Nightcore sou odyo sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'nightcore',
    aliases: ['nc'],
    description: 'Aplike efè Nightcore sou yon odyo.',
    category: 'audio',
    execute: nightcoreCommand
};