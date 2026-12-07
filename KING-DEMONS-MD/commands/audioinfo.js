const fs = require('fs');
const os = require('os');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function audioinfoCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const audio = quoted?.audioMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon fichye odyo oswa nòt vokal ak .audioinfo.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-audioinfo-')
    );

    const inputPath = path.join(tempDir, 'input-audio');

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

        const { stdout } = await execFileAsync('ffprobe', [
            '-v', 'quiet',
            '-print_format', 'json',
            '-show_format',
            '-show_streams',
            inputPath
        ]);

        const data = JSON.parse(stdout);

        const format = data.format || {};
        const audioStream = data.streams?.find(
            stream => stream.codec_type === 'audio'
        );

        if (!audioStream) {
            throw new Error('Pa gen stream odyo.');
        }

        const duration = Number(format.duration || 0);
        const minutes = Math.floor(duration / 60);
        const seconds = Math.floor(duration % 60);

        const sizeMB = (
            Number(format.size || buffer.length) / (1024 * 1024)
        ).toFixed(2);

        const bitrate = format.bit_rate
            ? `${Math.round(Number(format.bit_rate) / 1000)} kbps`
            : 'Enkoni';

        const sampleRate = audioStream.sample_rate
            ? `${audioStream.sample_rate} Hz`
            : 'Enkoni';

        const channels = audioStream.channels || 'Enkoni';

        const report =
            `🎵 *KING DEMONS MD — AUDIO INFO*\n\n` +
            `📁 Fòma: ${format.format_name || 'Enkoni'}\n` +
            `🎧 Codec: ${audioStream.codec_name || 'Enkoni'}\n` +
            `⏱️ Dire: ${minutes}:${String(seconds).padStart(2, '0')}\n` +
            `📦 Gwosè: ${sizeMB} MB\n` +
            `📊 Bitrate: ${bitrate}\n` +
            `🔊 Sample rate: ${sampleRate}\n` +
            `🎚️ Chanèl: ${channels}`;

        await sock.sendMessage(jid, {
            text: report
        }, { quoted: message });

    } catch (error) {
        console.error('[AUDIOINFO ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab li enfòmasyon teknik odyo sa a.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'audioinfo',
    aliases: ['ainf'],
    description: 'Montre enfòmasyon teknik yon fichye odyo.',
    category: 'audio',
    execute: audioinfoCommand
};