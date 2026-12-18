
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const {
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

const execFileAsync = promisify(execFile);

async function download(media, type) {
    const stream = await downloadContentFromMessage(media, type);
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(chunk);
    }

    const buffer = Buffer.concat(chunks);

    if (!buffer.length) {
        throw new Error('Media a vid.');
    }

    return buffer;
}

function getQuoted(context) {
    return context.message.message
        ?.extendedTextMessage?.contextInfo?.quotedMessage || {};
}

async function processMedia(context, command) {
    const { sock, message, jid, args = [] } = context;
    const quoted = getQuoted(context);

    let media;
    let type;
    let prefix;
    let inputName = 'input';
    let outputName = 'output';
    let outputType = 'audio';
    let mime = 'audio/mpeg';
    let filename = 'KING-DEMONS.mp3';
    let caption = '';
    let ffmpegArgs = [];
    let response = '';
    let filter = '';

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), `king-demons-${command}-`)
    );

    try {
        // AUDIOINFO
        if (command === 'audioinfo') {
            media = quoted.audioMessage;
            type = 'audio';
            inputName = 'input-audio';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: '❌ Reponn yon fichye odyo oswa nòt vokal ak .audioinfo.'
                }, { quoted: message });
            }
        }

        // AUDIO EFFECTS
        else if ([
            'bass', 'deep', 'nightcore', 'reverse', 'slow'
        ].includes(command)) {
            media = quoted.audioMessage;
            type = 'audio';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: `❌ Reponn yon fichye odyo oswa nòt vokal ak .${command}.`
                }, { quoted: message });
            }

            inputName = 'input-audio';
            outputName = `${command}.mp3`;

            const filters = {
                bass: 'bass=g=10:f=100:w=0.6',
                deep: 'asetrate=44100*0.80,aresample=44100',
                nightcore: 'asetrate=44100*1.25,aresample=44100',
                reverse: 'areverse'
            };

            if (command === 'slow') {
                const speed = Number(args[0] || 0.75);

                if (!Number.isFinite(speed) ||
                    speed < 0.5 || speed > 0.95) {
                    return sock.sendMessage(jid, {
                        text: '⚠️ Vitès la dwe ant 0.5 ak 0.95.\nEgzanp: .slow 0.75'
                    }, { quoted: message });
                }

                filter = `atempo=${speed}`;
            } else {
                filter = filters[command];
            }

            ffmpegArgs = [
                '-y', '-i', '{input}',
                '-af', filter,
                '-codec:a', 'libmp3lame',
                '-b:a', '192k',
                '{output}'
            ];

            filename = `KING-DEMONS-${command.toUpperCase()}.mp3`;
            caption = `✅ Efè ${command} aplike avèk siksè.`;
        }

        // IMAGE EFFECTS
        else if (['blur', 'crop', 'resize'].includes(command)) {
            media = quoted.imageMessage;
            type = 'image';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: `❌ Reponn yon imaj ak kòmand .${command}.`
                }, { quoted: message });
            }

            inputName = 'input.jpg';
            outputName = `${command}.jpg`;
            outputType = 'image';

            if (command === 'blur') {
                const intensity = Number(args[0] || 10);

                if (!Number.isInteger(intensity) ||
                    intensity < 1 || intensity > 30) {
                    return sock.sendMessage(jid, {
                        text: '⚠️ Entansite flou a dwe ant 1 ak 30.\nEgzanp: .blur 10'
                    }, { quoted: message });
                }

                filter = `boxblur=${intensity}:1`;
                caption = `✅ Efè Blur aplike avèk siksè.\nEntansite: ${intensity}`;
            }

            if (command === 'crop' || command === 'resize') {
                const width = Number(args[0]);
                const height = Number(args[1]);

                if (!Number.isInteger(width) ||
                    !Number.isInteger(height) ||
                    width < 50 || height < 50 ||
                    width > 2000 || height > 2000) {
                    return sock.sendMessage(jid, {
                        text: `⚠️ Dimansyon yo dwe ant 50 ak 2000 px.\nEgzanp: .${command} 500 500`
                    }, { quoted: message });
                }

                filter = command === 'crop'
                    ? `crop=${width}:${height}:(in_w-${width})/2:(in_h-${height})/2`
                    : `scale=${width}:${height}`;

                caption = `✅ Imaj la ${command === 'crop' ? 'koupe' : 'redimansyone'}: ${width} × ${height} px.`;
            }

            ffmpegArgs = [
                '-y', '-i', '{input}',
                '-vf', filter,
                '-frames:v', '1',
                '{output}'
            ];
        }

        // VIDEO TO GIF
        else if (command === 'togif') {
            media = quoted.videoMessage;
            type = 'video';
            inputName = 'input.mp4';
            outputName = 'output.gif';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: '❌ Reponn yon videyo ak kòmand .togif.'
                }, { quoted: message });
            }

            const input = path.join(tempDir, inputName);
            const palette = path.join(tempDir, 'palette.png');
            const output = path.join(tempDir, outputName);

            const buffer = await download(media, type);
            fs.writeFileSync(input, buffer);

            await execFileAsync('ffmpeg', [
                '-y', '-i', input,
                '-t', '10',
                '-vf', 'fps=12,scale=480:-1:flags=lanczos,palettegen',
                palette
            ]);

            await execFileAsync('ffmpeg', [
                '-y', '-i', input,
                '-i', palette,
                '-t', '10',
                '-filter_complex',
                'fps=12,scale=480:-1:flags=lanczos[x];[x][1:v]paletteuse',
                '-loop', '0',
                output
            ]);

            await sock.sendMessage(jid, {
                document: fs.readFileSync(output),
                mimetype: 'image/gif',
                fileName: 'KING-DEMONS.gif',
                caption: '✅ Videyo a konvèti an GIF.'
            }, { quoted: message });

            return;
        }

        // STICKER TO IMAGE
        else if (command === 'toimg') {
            media = quoted.stickerMessage;
            type = 'sticker';
            inputName = 'sticker.webp';
            outputName = 'image.png';
            outputType = 'image';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: '❌ Reponn yon sticker ak kòmand .toimg.'
                }, { quoted: message });
            }

            ffmpegArgs = [
                '-y', '-i', '{input}',
                '-frames:v', '1',
                '{output}'
            ];

            caption = '✅ Sticker konvèti an PNG avèk siksè.';
        }

        // STICKER TO VIDEO
        else if (command === 'tovideo') {
            media = quoted.stickerMessage;
            type = 'sticker';
            inputName = 'sticker.webp';
            outputName = 'video.mp4';
            outputType = 'video';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: '❌ Reponn yon sticker anime ak kòmand .tovideo.'
                }, { quoted: message });
            }

            if (!media.isAnimated) {
                return sock.sendMessage(jid, {
                    text: '⚠️ Sticker sa a pa anime.'
                }, { quoted: message });
            }

            ffmpegArgs = [
                '-y', '-i', '{input}',
                '-t', '10',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-an', '-c:v', 'libx264',
                '-pix_fmt', 'yuv420p',
                '-movflags', '+faststart',
                '{output}'
            ];

            caption = '✅ Sticker anime a konvèti an videyo MP4.';
        }

        // VIDEO TO MP3
        else if (command === 'tomp3') {
            media = quoted.videoMessage;
            type = 'video';
            inputName = 'input-video.mp4';
            outputName = 'audio.mp3';

            if (!media) {
                return sock.sendMessage(jid, {
                    text: '❌ Reponn yon videyo ak kòmand .tomp3.'
                }, { quoted: message });
            }

            ffmpegArgs = [
                '-y', '-i', '{input}',
                '-vn', '-codec:a', 'libmp3lame',
                '-b:a', '192k',
                '{output}'
            ];

            caption = '✅ Odyo videyo a konvèti an MP3.';
        }

        // AUDIO INFORMATION
        if (command === 'audioinfo') {
            const input = path.join(tempDir, inputName);
            fs.writeFileSync(input, await download(media, type));

            const { stdout } = await execFileAsync('ffprobe', [
                '-v', 'quiet',
                '-print_format', 'json',
                '-show_format',
                '-show_streams',
                input
            ]);

            const data = JSON.parse(stdout);
            const format = data.format || {};
            const audio = data.streams?.find(
                stream => stream.codec_type === 'audio'
            );

            if (!audio) throw new Error('Pa gen stream odyo.');

            const duration = Number(format.duration || 0);
            const minutes = Math.floor(duration / 60);
            const seconds = Math.floor(duration % 60);

            const report =
                `🎵 *KING DEMONS MD — AUDIO INFO*\n\n` +
                `📁 Fòma: ${format.format_name || 'Enkoni'}\n` +
                `🎧 Codec: ${audio.codec_name || 'Enkoni'}\n` +
                `⏱️ Dire: ${minutes}:${String(seconds).padStart(2, '0')}\n` +
                `📦 Gwosè: ${(Number(format.size || 0) / 1048576).toFixed(2)} MB\n` +
                `📊 Bitrate: ${format.bit_rate ? Math.round(Number(format.bit_rate) / 1000) + ' kbps' : 'Enkoni'}\n` +
                `🔊 Sample rate: ${audio.sample_rate || 'Enkoni'} Hz\n` +
                `🎚️ Chanèl: ${audio.channels || 'Enkoni'}`;

            return sock.sendMessage(jid, {
                text: report
            }, { quoted: message });
        }

        const input = path.join(tempDir, inputName);
        const output = path.join(tempDir, outputName);

        fs.writeFileSync(input, await download(media, type));

        ffmpegArgs = ffmpegArgs.map(arg =>
            arg === '{input}' ? input :
            arg === '{output}' ? output : arg
        );

        await execFileAsync('ffmpeg', ffmpegArgs);

        if (!fs.existsSync(output)) {
            throw new Error('Fichye rezilta a pa kreye.');
        }

        const buffer = fs.readFileSync(output);

        if (outputType === 'image') {
            return sock.sendMessage(jid, {
                image: buffer,
                caption
            }, { quoted: message });
        }

        if (outputType === 'video') {
            return sock.sendMessage(jid, {
                video: buffer,
                mimetype: 'video/mp4',
                caption
            }, { quoted: message });
        }

        return sock.sendMessage(jid, {
            audio: buffer,
            mimetype: mime,
            fileName: filename,
            ptt: false,
            caption
        }, { quoted: message });

    } catch (error) {
        console.error(`[${command.toUpperCase()} SERVICE ERROR]`, error);

        return sock.sendMessage(jid, {
            text: `❌ Operasyon ${command} la echwe. Verifye fichye a epi eseye ankò.`
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

// Sticker generator: supports an image/video in current message or quoted message.
async function stickerCommand(context) {
    const { sock, message, jid } = context;

    const tempDir = path.join(
        os.tmpdir(),
        `king-demons-sticker-${Date.now()}`
    );

    try {
        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo;

        const quoted = contextInfo?.quotedMessage || {};

        const image =
            message.message?.imageMessage || quoted.imageMessage;

        const video =
            message.message?.videoMessage || quoted.videoMessage;

        if (!image && !video) {
            return sock.sendMessage(jid, {
                text: '⚠️ Voye yon foto oswa yon ti videyo, oubyen reponn medya a avèk .sticker.'
            }, { quoted: message });
        }

        if (video && video.seconds > 10) {
            return sock.sendMessage(jid, {
                text: '❌ Videyo a twò long. Itilize yon videyo 10 segonn oswa mwens.'
            }, { quoted: message });
        }

        fs.mkdirSync(tempDir, { recursive: true });

        const input = path.join(
            tempDir,
            video ? 'input.mp4' : 'input.jpg'
        );
        const output = path.join(tempDir, 'sticker.webp');

        fs.writeFileSync(
            input,
            await download(image || video, image ? 'image' : 'video')
        );

        const args = image
            ? [
                '-y', '-i', input,
                '-vf',
                'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
                '-vcodec', 'libwebp',
                '-lossless', '0',
                '-q:v', '75',
                output
            ]
            : [
                '-y', '-i', input,
                '-t', '10',
                '-vf',
                'fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
                '-vcodec', 'libwebp',
                '-loop', '0',
                '-preset', 'default',
                '-an',
                '-vsync', '0',
                output
            ];

        await execFileAsync('ffmpeg', args);

        return sock.sendMessage(jid, {
            sticker: fs.readFileSync(output)
        }, { quoted: message });

    } catch (error) {
        console.error('[STICKER SERVICE ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab kreye sticker la. Verifye si FFmpeg enstale.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

const commands = [
    'audioinfo',
    'bass',
    'blur',
    'crop',
    'deep',
    'nightcore',
    'resize',
    'reverse',
    'slow',
    'togif',
    'toimg',
    'tomp3',
    'tovideo'
];

const handlers = {};

for (const command of commands) {
    handlers[command] = context => processMedia(context, command);
}

handlers.sticker = stickerCommand;

module.exports = handlers;
