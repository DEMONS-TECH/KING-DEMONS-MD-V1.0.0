const fs = require('fs');
const os = require('os');
const path = require('path');
const OpenAI = require('openai');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

async function transcribeCommand(context) {
    const { sock, message, jid } = context;

    const currentMessage = message.message || {};

    const quoted =
        currentMessage.extendedTextMessage?.contextInfo?.quotedMessage;

    const messageContent =
        currentMessage.ephemeralMessage?.message ||
        currentMessage.viewOnceMessage?.message ||
        currentMessage;

    const quotedContent =
        quoted?.ephemeralMessage?.message ||
        quoted?.viewOnceMessage?.message ||
        quoted;

    const audio =
        quotedContent?.audioMessage ||
        messageContent.audioMessage;

    if (!audio) {
        return sock.sendMessage(jid, {
            text: '❌ Reponn yon odyo ak .transcribe, oswa voye yon odyo ak caption .transcribe.'
        }, { quoted: message });
    }

    if (!process.env.OPENAI_API_KEY) {
        return sock.sendMessage(jid, {
            text: '⚠️ OPENAI_API_KEY pa konfigire sou Railway.'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-transcribe-')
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
            throw new Error('Fichye odyo a vid.');
        }

        fs.writeFileSync(inputPath, buffer);

        const result = await openai.audio.transcriptions.create({
            file: fs.createReadStream(inputPath),
            model: 'whisper-1'
        });

        const transcript = result.text?.trim();

        if (!transcript) {
            throw new Error('Transkripsyon an vid.');
        }

        await sock.sendMessage(jid, {
            text:
                `🎧 *KING DEMONS MD — TRANSCRIBE*\n\n` +
                `${transcript}`
        }, { quoted: message });

    } catch (error) {
        console.error('[TRANSCRIBE ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Transkripsyon an echwe. Verifye fichye odyo a ak OpenAI API ou.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'transcribe',
    aliases: ['transkripsyon'],
    description: 'Transkri fichye odyo an tèks.',
    category: 'audio',
    execute: transcribeCommand
};