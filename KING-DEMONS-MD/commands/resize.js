const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function resizeCommand(context) {
    const { sock, message, jid, args } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const image = quoted?.imageMessage;

    if (!image) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon imaj ak kòmand .resize 500 500.'
        }, { quoted: message });
    }

    const width = Number(args[0]);
    const height = Number(args[1]);

    if (
        !Number.isInteger(width) ||
        !Number.isInteger(height) ||
        width < 50 ||
        height < 50 ||
        width > 2000 ||
        height > 2000
    ) {
        return sock.sendMessage(jid, {
            text: '⚠️ Dimansyon yo dwe ant 50 ak 2000 px.\nEgzanp: .resize 500 500'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-resize-')
    );

    const inputPath = path.join(tempDir, 'input.jpg');
    const outputPath = path.join(tempDir, 'resized.jpg');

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
            '-vf', `scale=${width}:${height}`,
            '-frames:v', '1',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Nou pa jwenn imaj modifye a.');
        }

        await sock.sendMessage(jid, {
            image: fs.readFileSync(outputPath),
            caption: `✅ Imaj la redimansyone: ${width} × ${height} px.`
        }, { quoted: message });

    } catch (error) {
        console.error('[RESIZE ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab chanje dimansyon imaj sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'resize',
    aliases: ['redimension'],
    description: 'Chanje dimansyon yon imaj.',
    category: 'image',
    execute: resizeCommand
};