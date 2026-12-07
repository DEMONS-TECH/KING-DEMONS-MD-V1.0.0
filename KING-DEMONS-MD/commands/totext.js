const fs = require('fs');
const os = require('os');
const path = require('path');
const OpenAI = require('openai');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

async function totextCommand(context) {
    const { sock, message, jid } = context;

    const quoted =
        message.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    const audio =
        quoted?.audioMessage ||
        quoted?.voiceMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon mesaj odyo oswa nòt vokal ak kòmand .totext.'
        }, { quoted: message });
    }

    if (!process.env.OPENAI_API_KEY) {
        return sock.sendMessage(jid, {
            text: '⚠️ OPENAI_API_KEY pa konfigire sou Railway.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-totext-')
    );

    const inputPath = path.join(tempDir, 'audio.ogg');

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

        const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(inputPath),
            model: 'whisper-1'
        });

        const result = transcription.text?.trim();

        if (!result) {
            throw new Error('Pa gen tèks ki soti nan odyo a.');
        }

        await sock.sendMessage(jid, {
            text:
                `🎙️ *KING DEMONS MD — TRANSCRIPTION*\n\n` +
                `${result}`
        }, { quoted: message });

    } catch (error) {
        console.error('[TOTEXT ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab transkri odyo sa a. Verifye API OpenAI ou.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'totext',
    aliases: ['transcript'],
    description: 'Transkri yon mesaj odyo an tèks.',
    category: 'audio',
    execute: totextCommand
};