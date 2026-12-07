const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function cropCommand(context) {
    const { sock, message, jid, args } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const image = quoted?.imageMessage;

    if (!image) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon imaj ak kòmand .crop 500 500.'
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
            text: '⚠️ Lajè ak wotè dwe ant 50 ak 2000 px.\nEgzanp: .crop 500 500'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-crop-')
    );

    const inputPath = path.join(tempDir, 'input.jpg');
    const outputPath = path.join(tempDir, 'cropped.jpg');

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
            '-vf',
            `crop=${width}:${height}:(in_w-${width})/2:(in_h-${height})/2`,
            '-frames:v', '1',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('Koupe imaj la echwe.');
        }

        await sock.sendMessage(jid, {
            image: fs.readFileSync(outputPath),
            caption: `✅ Imaj la koupe nan dimansyon ${width} × ${height} px.`
        }, { quoted: message });

    } catch (error) {
        console.error('[CROP ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab koupe imaj sa a. Verifye dimansyon yo epi eseye ankò.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'crop',
    aliases: ['cutimage'],
    description: 'Koupe yon imaj nan dimansyon ou chwazi.',
    category: 'image',
    execute: cropCommand
};