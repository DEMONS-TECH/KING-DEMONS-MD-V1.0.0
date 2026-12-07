const fs = require('fs');
const os = require('os');
const path = require('path');
const OpenAI = require('openai');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

async function ttsCommand(context) {
    const { sock, message, jid, args } = context;

    const text = args.join(' ').trim();

    if (!text) {
        return sock.sendMessage(jid, {
            text: '❌ Bay tèks ou vle konvèti an vwa.\n\nEgzanp: .tts Bonjou, kijan ou ye?'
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
        path.join(os.tmpdir(), 'king-demons-tts-')
    );

    const outputPath = path.join(tempDir, 'speech.mp3');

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

        fs.writeFileSync(outputPath, audioBuffer);

        await sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-TTS.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[TTS ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab konvèti tèks sa a an vwa. Verifye API OpenAI ou.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'tts',
    aliases: ['say', 'speak'],
    description: 'Konvèti tèks an vwa MP3.',
    category: 'audio',
    execute: ttsCommand
};