const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function togifCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const video = quoted?.videoMessage;

    if (!video) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon videyo ak kòmand .togif.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-togif-')
    );

    const inputPath = path.join(tempDir, 'input.mp4');
    const palettePath = path.join(tempDir, 'palette.png');
    const outputPath = path.join(tempDir, 'output.gif');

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
            '-t', '10',
            '-vf', 'fps=12,scale=480:-1:flags=lanczos,palettegen',
            palettePath
        ]);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', inputPath,
            '-i', palettePath,
            '-t', '10',
            '-filter_complex',
            'fps=12,scale=480:-1:flags=lanczos[x];[x][1:v]paletteuse',
            '-loop', '0',
            outputPath
        ]);

        if (!fs.existsSync(outputPath)) {
            throw new Error('GIF la pa kreye.');
        }

        await sock.sendMessage(jid, {
            document: fs.readFileSync(outputPath),
            mimetype: 'image/gif',
            fileName: 'KING-DEMONS.gif',
            caption: '✅ Videyo a konvèti an GIF.'
        }, { quoted: message });

    } catch (error) {
        console.error('[TOGIF ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Konvèsyon videyo an GIF la echwe.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'togif',
    aliases: ['gif'],
    description: 'Konvèti yon videyo an GIF anime.',
    category: 'converter',
    execute: togifCommand
};