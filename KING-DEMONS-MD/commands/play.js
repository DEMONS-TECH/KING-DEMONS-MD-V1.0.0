const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function playCommand(context) {
    const { sock, message, jid, args } = context;

    const query = args.join(' ').trim();

    if (!query) {
        return sock.sendMessage(jid, {
            text: '❌ Ekri non mizik ou vle chèche a.\n\nEgzanp: .play Gazo - DIE'
        }, { quoted: message });
    }

    const tempDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'king-demons-play-')
    );

    const outputPath = path.join(tempDir, 'audio.mp3');

    try {
        await sock.sendMessage(jid, {
            text: `🔎 M ap chèche mizik la: *${query}*`
        }, { quoted: message });

        // Chèche epi telechaje odyo a.
        // yt-dlp dwe enstale sou sèvè a.
        await execFileAsync('yt-dlp', [
            '--no-playlist',
            '--match-filter', 'duration <= 600',
            '-x',
            '--audio-format', 'mp3',
            '--audio-quality', '5',
            '-o', outputPath,
            `ytsearch1:${query}`
        ], {
            timeout: 120000,
            maxBuffer: 10 * 1024 * 1024
        });

        if (!fs.existsSync(outputPath)) {
            throw new Error('Mizik la pa telechaje.');
        }

        const audioBuffer = fs.readFileSync(outputPath);

        if (!audioBuffer.length) {
            throw new Error('Fichye odyo a vid.');
        }

        await sock.sendMessage(jid, {
            audio: audioBuffer,
            mimetype: 'audio/mpeg',
            fileName: 'KING-DEMONS-MUSIC.mp3',
            ptt: false
        }, { quoted: message });

    } catch (error) {
        console.error('[PLAY ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab jwenn oswa telechaje odyo sa a. Eseye yon lòt rechèch oswa verifye yt-dlp.'
        }, { quoted: message });

    } finally {
        fs.rmSync(tempDir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = {
    name: 'play',
    aliases: ['song', 'music'],
    description: 'Chèche epi voye odyo mizik sou WhatsApp.',
    category: 'downloader',
    execute: playCommand
};