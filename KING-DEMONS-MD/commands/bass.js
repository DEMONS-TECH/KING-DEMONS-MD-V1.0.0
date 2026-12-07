const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function bassCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const audio = quoted?.audioMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon fichye odyo oswa nòt vokal ak kòmand .bass.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-bass-')
    );

    const inputPath = path.join(tempDir, 'input-audio');
    const outputPath = path.join(tempDir, 'bass.mp3');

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
            '-af', 'bass=g=10:f=100:w=0.6',
            '-codec:a', 'libmp3lame',
            '-b:a', '192k',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Odyo Bass la pa kreye.');
        }

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-BASS.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[BASS ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab aplike efè Bass sou odyo sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'bass',
    aliases: ['bassboost'],
    description: 'Ajoute efè Bass sou yon fichye odyo.',
    category: 'audio',
    execute: bassCommand
};