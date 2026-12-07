const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function slowCommand(context) {
    const { sock, message, jid, args } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const audio = quoted?.audioMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon fichye odyo oswa nòt vokal ak .slow.'
        }, { quoted: message });
    }

    const speed = Number(args[0] || 0.75);

    if (!Number.isFinite(speed) || speed < 0.5 || speed > 0.95) {
        return sock.sendMessage(jid, {
            text: '⚠️ Vitès la dwe ant 0.5 ak 0.95.\nEgzanp: .slow 0.75'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-slow-')
    );

    const inputPath = path.join(tempDir, 'input-audio');
    const outputPath = path.join(tempDir, 'slow.mp3');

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
            '-filter:a', `atempo=${speed}`,
            '-codec:a', 'libmp3lame',
            '-b:a', '192k',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Odyo ralanti a pa kreye.');
        }

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-SLOW.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[SLOW ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab ralanti odyo sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'slow',
    aliases: ['slowaudio'],
    description: 'Ralanti yon fichye odyo.',
    category: 'audio',
    execute: slowCommand
};