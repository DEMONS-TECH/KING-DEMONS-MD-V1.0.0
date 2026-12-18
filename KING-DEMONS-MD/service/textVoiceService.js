
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const OpenAI = require('openai');
const { execFile } = require('child_process');
const { promisify } = require('util');
const {
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

const execFileAsync = promisify(execFile);

function getOpenAI() {
    if (!process.env.OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY pa konfigire.');
    }

    return new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    });
}

async function downloadAudio(audio) {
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

    return buffer;
}

function getMessageContents(message) {
    const current = message.message || {};

    const quoted =
        current.extendedTextMessage?.contextInfo?.quotedMessage;

    const currentContent =
        current.ephemeralMessage?.message ||
        current.viewOnceMessage?.message ||
        current;

    const quotedContent =
        quoted?.ephemeralMessage?.message ||
        quoted?.viewOnceMessage?.message ||
        quoted;

    return {
        currentContent,
        quotedContent
    };
}

// TOTEXT + TRANSCRIBE
async function transcribeAudio(context, command) {
    const { sock, message, jid } = context;

    let tempDir;

    try {
        const { currentContent, quotedContent } =
            getMessageContents(message);

        const audio =
            quotedContent?.audioMessage ||
            currentContent?.audioMessage;

        if (!audio) {
            return sock.sendMessage(jid, {
                text:
                    `❌ Reponn yon mesaj odyo oswa nòt vokal ` +
                    `ak kòmand .${command}.`
            }, { quoted: message });
        }

        const openai = getOpenAI();

        tempDir = fs.mkdtempSync(
            path.join(os.tmpdir(), `king-demons-${command}-`)
        );

        const inputPath = path.join(tempDir, 'audio.ogg');

        const buffer = await downloadAudio(audio);

        fs.writeFileSync(inputPath, buffer);

        const result = await openai.audio.transcriptions.create({
            file: fs.createReadStream(inputPath),
            model: 'whisper-1'
        });

        const transcript = result.text?.trim();

        if (!transcript) {
            throw new Error('Pa gen tèks ki soti nan odyo a.');
        }

        return sock.sendMessage(jid, {
            text:
                `${command === 'totext'
                    ? '🎙️ *KING DEMONS MD — TRANSCRIPTION*'
                    : '🎧 *KING DEMONS MD — TRANSCRIBE*'}\n\n` +
                transcript
        }, { quoted: message });

    } catch (error) {
        console.error(`[${command.toUpperCase()} ERROR]`, error);

        return sock.sendMessage(jid, {
            text:
                `❌ Transkripsyon an echwe. ` +
                `Verifye odyo a ak OPENAI_API_KEY ou.`
        }, { quoted: message });

    } finally {
        if (tempDir) {
            fs.rmSync(tempDir, {
                recursive: true,
                force: true
            });
        }
    }
}

// TTS
async function ttsCommand(context) {
    const { sock, message, jid, args = [] } = context;

    let tempDir;

    try {
        const text = args.join(' ').trim();

        if (!text) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Bay tèks ou vle konvèti an vwa.\n\n' +
                    'Egzanp: .tts Bonjou, kijan ou ye?'
            }, { quoted: message });
        }

        if (text.length > 4000) {
            return sock.sendMessage(jid, {
                text: '⚠️ Tèks la twò long. Limit la se 4000 karaktè.'
            }, { quoted: message });
        }

        const openai = getOpenAI();

        tempDir = fs.mkdtempSync(
            path.join(os.tmpdir(), 'king-demons-tts-')
        );

        const outputPath = path.join(tempDir, 'speech.mp3');

        const response = await openai.audio.speech.create({
            model: 'tts-1',
            voice: 'alloy',
            input: text,
            response_format: 'mp3'
        });

        const buffer = Buffer.from(
            await response.arrayBuffer()
        );

        fs.writeFileSync(outputPath, buffer);

        return sock.sendMessage(jid, {
            audio: fs.readFileSync(outputPath),
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-TTS.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[TTS ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab konvèti tèks sa a an vwa. Verifye OpenAI API ou.'
        }, { quoted: message });

    } finally {
        if (tempDir) {
            fs.rmSync(tempDir, {
                recursive: true,
                force: true
            });
        }
    }
}

// VOICE
async function voiceCommand(context) {
    const { sock, message, jid, args = [] } = context;

    let tempDir;

    try {
        const text = args.join(' ').trim();

        if (!text) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Antre tèks ou vle transfòme an nòt vokal.\n\n' +
                    'Egzanp: .voice Bonjou tout moun!'
            }, { quoted: message });
        }

        if (text.length > 4000) {
            return sock.sendMessage(jid, {
                text: '⚠️ Tèks la twò long. Limit la se 4000 karaktè.'
            }, { quoted: message });
        }

        const openai = getOpenAI();

        tempDir = fs.mkdtempSync(
            path.join(os.tmpdir(), 'king-demons-voice-')
        );

        const mp3Path = path.join(tempDir, 'voice.mp3');
        const oggPath = path.join(tempDir, 'voice.ogg');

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

        return sock.sendMessage(jid, {
            audio: fs.readFileSync(oggPath),
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true
        }, { quoted: message });

    } catch (error) {
        console.error('[VOICE ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab kreye nòt vokal la. Verifye OpenAI API ak FFmpeg.'
        }, { quoted: message });

    } finally {
        if (tempDir) {
            fs.rmSync(tempDir, {
                recursive: true,
                force: true
            });
        }
    }
}

// TRANSLATE
async function translateCommand(context) {
    const { sock, message, jid, args = [] } = context;

    try {
        const input = args.join(' ').trim();

        if (!input) {
            return sock.sendMessage(jid, {
                text:
                    '🌍 *KING DEMONS TRANSLATOR*\n\n' +
                    'Bay lang ou vle tradui tèks la ladan l, epi ekri tèks la.\n\n' +
                    'Egzanp:\n' +
                    '.translate English | Bonjour, comment vas-tu ?\n\n' +
                    '.translate Kreyòl | I love programming.'
            }, { quoted: message });
        }

        const separator = input.indexOf('|');

        if (separator === -1) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Fòma kòmand lan pa kòrèk.\n\n' +
                    'Itilize:\n.translate Lang | Tèks pou tradui'
            }, { quoted: message });
        }

        const targetLanguage = input.slice(0, separator).trim();
        const textToTranslate = input.slice(separator + 1).trim();

        if (!targetLanguage || !textToTranslate) {
            return sock.sendMessage(jid, {
                text: '❌ Ou dwe bay lang destinasyon an ak tèks pou tradui a.'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text: '❌ OPENAI_API_KEY pa konfigire nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '🌍 KING DEMONS ap tradui tèks ou a...'
        }, { quoted: message });

        const response = await fetch(
            'https://api.openai.com/v1/responses',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4.1-mini',
                    input:
                        `Translate the following text into ${targetLanguage}. ` +
                        `Preserve the original meaning and tone. ` +
                        `Return only the translation.\n\n` +
                        textToTranslate
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || 'Translation API error'
            );
        }

        const translation = data.output
            ?.flatMap(item => item.content || [])
            ?.filter(item => item.type === 'output_text')
            ?.map(item => item.text)
            ?.join('\n')
            ?.trim();

        if (!translation) {
            throw new Error('Pa gen tradiksyon ki retounen.');
        }

        return sock.sendMessage(jid, {
            text:
                `🌍 *KING DEMONS TRANSLATOR*\n\n` +
                `🎯 *Lang:* ${targetLanguage}\n\n` +
                `📥 *Tèks orijinal:*\n${textToTranslate}\n\n` +
                `📤 *Tradiksyon:*\n${translation}\n\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[TRANSLATE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Erè pandan tradiksyon an.\n\n' +
                'Verifye OpenAI API Key ou ak koneksyon entènèt la.'
        }, { quoted: message });
    }
}

// SUMMARIZE
async function summarizeCommand(context) {
    const { sock, message, jid, args = [] } = context;

    try {
        const textToSummarize = args.join(' ').trim();

        if (!textToSummarize) {
            return sock.sendMessage(jid, {
                text:
                    '📝 *KING DEMONS AI SUMMARIZER*\n\n' +
                    'Voye tèks ou vle rezime a.\n\n' +
                    'Egzanp:\n' +
                    '.summarize Entèlijans atifisyèl se yon teknoloji ki pèmèt machin aprann...'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text: '❌ OPENAI_API_KEY pa konfigire nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '🧠 KING DEMONS AI ap prepare rezime tèks la...'
        }, { quoted: message });

        const response = await fetch(
            'https://api.openai.com/v1/responses',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4.1-mini',
                    input:
                        'Summarize the following text. ' +
                        'Preserve the main ideas, important facts, and conclusions. ' +
                        'Use clear and simple language.\n\n' +
                        textToSummarize
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || 'Summarization API error'
            );
        }

        const summary = data.output
            ?.flatMap(item => item.content || [])
            ?.filter(item => item.type === 'output_text')
            ?.map(item => item.text)
            ?.join('\n')
            ?.trim();

        if (!summary) {
            throw new Error('AI pa retounen okenn rezime.');
        }

        return sock.sendMessage(jid, {
            text:
                `📝 *KING DEMONS AI — RÉSUMÉ*\n\n` +
                `${summary}\n\n` +
                `━━━━━━━━━━━━━━━━━━\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[SUMMARIZE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab rezime tèks la.\n\n' +
                'Verifye OpenAI API Key ou epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    totext: context => transcribeAudio(context, 'totext'),
    transcribe: context => transcribeAudio(context, 'transcribe'),
    tts: ttsCommand,
    voice: voiceCommand,
    translate: translateCommand,
    summarize: summarizeCommand
};
