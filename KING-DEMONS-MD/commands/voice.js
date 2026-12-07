const OpenAI = require('openai');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

async function voiceCommand(context) {
    const { sock, message, jid, args } = context;

    const text = args.join(' ').trim();

    if (!text) {
        return sock.sendMessage(jid, {
            text: '❌ Antre tèks ou vle transfòme an nòt vokal.\n\nEgzanp: .voice Bonjou tout moun!'
        }, { quoted: message });
    }

    if (!process.env.OPENAI_API_KEY) {
        return sock.sendMessage(jid, {
            text: '⚠️ OPENAI_API_KEY pa konfigire sou Railway.'
        }, { quoted: message });
    }

    if (text.length > 4000) {
        return sock.sendMessage(jid, {
            text: '⚠️ Tèks la twò long. Limit la se 4000 karaktè.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-voice-')
    );

    const mp3Path = path.join(tempDir, 'voice.mp3');
    const oggPath = path.join(tempDir, 'voice.ogg');

    try {
        const response = await openai.audio.speech.create({
            model: 'tts-1',
            voice: 'alloy',
            input: text,
            response_format: 'mp3'
        });

        const audioBuffer = Buffer.from(
            await response.arrayBuffer()
        );

        fs.writeFileSync(mp3Path, audioBuffer);

        await execFileAsync('ffmpeg', [
            '-y',
            '-i', mp3Path,
            '-c:a', 'libopus',
            '-b:a', '32k',
            '-ac', '1',
            '-ar', '48000',
            '-vn',
            oggPath
        ]);

        if (!fs.existsSync(oggPath)) {
            throw new Error('Fichye OGG la pa kreye.');
        }

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(oggPath),
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true
        }, { quoted: message });

    } catch (error) {
        console.error('[VOICE ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab kreye nòt vokal la. Verifye OpenAI API ak FFmpeg.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'voice',
    aliases: ['ptt', 'vocal'],
    description: 'Konvèti tèks an nòt vokal WhatsApp.',
    category: 'audio',
    execute: voiceCommand
};