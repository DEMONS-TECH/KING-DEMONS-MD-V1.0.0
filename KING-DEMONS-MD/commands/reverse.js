const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function reverseCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const audio = quoted?.audioMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon fichye odyo oswa nòt vokal ak .reverse.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-reverse-')
    );

    const inputPath = path.join(tempDir, 'input-audio');
    const outputPath = path.join(tempDir, 'reverse.mp3');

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
            '-af', 'areverse',
            '-codec:a', 'libmp3lame',
            '-b:a', '192k',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Odyo Reverse la pa kreye.');
        }

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-REVERSE.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[REVERSE ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab ranvèse odyo sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'reverse',
    aliases: ['revers'],
    description: 'Jwe yon odyo nan sans envèse.',
    category: 'audio',
    execute: reverseCommand
};