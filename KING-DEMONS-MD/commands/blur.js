const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function blurCommand(context) {
    const { sock, message, jid, args } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const image = quoted?.imageMessage;

    if (!image) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon imaj ak kòmand .blur.'
        }, { quoted: message });
    }

    const intensity = Number(args[0] || 10);

    if (
        !Number.isInteger(intensity) ||
        intensity < 1 ||
        intensity > 30
    ) {
        return sock.sendMessage(jid, {
            text: '⚠️ Entansite flou a dwe ant 1 ak 30.\nEgzanp: .blur 10'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-blur-')
    );

    const inputPath = path.join(tempDir, 'input.jpg');
    const outputPath = path.join(tempDir, 'blurred.jpg');

    try {
        const stream = await downloadContentFromMessage(
            image,
            'image'
        );

        const chunks = [];

        for await (const chunk of stream) {
            chunks.push(chunk);
        }

        const buffer = Buffer.concat(chunks);

        if (!buffer.length) {
            throw new Error('Imaj la vid.');
        }

        fs.writeFileSync(inputPath, buffer);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-vf', `boxblur=${intensity}:1`,
            '-frames:v', '1',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Imaj flou a pa kreye.');
        }

        await sock.sendMessage(jid, {
            image: fs.readFileSync(outputPath),
            caption: `✅ Efè Blur aplike avèk siksè.\nEntansite: ${intensity}`
        }, { quoted: message });

    } catch (error) {
        console.error('[BLUR ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab aplike efè Blur sou imaj sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'blur',
    aliases: ['flou'],
    description: 'Aplike yon efè flou sou yon imaj.',
    category: 'image',
    execute: blurCommand
};