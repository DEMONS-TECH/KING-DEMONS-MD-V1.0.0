const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

async function videoCommand(context) {
    const { sock, jid, args } = context;
    const query = args.join(' ').trim();

    if (!query) {
        return sock.sendMessage(jid, {
            text: '❌ Ekri non videyo ou vle chèche a.\n\nEgzanp: .video football highlights'
        });
    }

    const tempDir = path.join(process.cwd(), 'temp');
    const outputPath = path.join(tempDir, `video-${Date.now()}.mp4`);

    try {
        fs.mkdirSync(tempDir, { recursive: true });

        await sock.sendMessage(jid, {
            text: '⏳ M ap chèche videyo a. Tanpri tann...'
        });

        const searchUrl = `ytsearch1:${query}`;

        const { stdout } = await execFileAsync('yt-dlp', [
            '--no-warnings',
            '--no-playlist',
            '--match-filter',
            'duration <= 600',
            '-f',
            'best[ext=mp4][height<=720]/best[height<=720]',
            '--merge-output-format',
            'mp4',
            '-o',
            outputPath,
            '--print',
            'after_move:filepath',
            searchUrl
        ], {
            timeout: 180000,
            maxBuffer: 5 * 1024 * 1024
        });

        const downloadedPath = stdout.trim().split('\n').pop();

        if (!downloadedPath || !fs.existsSync(downloadedPath)) {
            throw new Error('Videyo a pa disponib.');
        }

        const stats = fs.statSync(downloadedPath);

        if (stats.size > 60 * 1024 * 1024) {
            throw new Error('Videyo a twò gwo pou limit bot la.');
        }

        await sock.sendMessage(jid, {
            video: fs.readFileSync(downloadedPath),
            mimetype: 'video/mp4',
            caption: `🎬 *KING DEMONS MD*\n\n📌 ${query}`
        });

    } catch (error) {
        console.error('[VIDEO COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab telechaje videyo sa a. Eseye yon lòt rechèch.'
        });

    } finally {
        if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
        }
    }
}

module.exports = {
    name: 'video',
    aliases: ['ytvideo'],
    description: 'Chèche epi voye videyo',
    category: 'Media',
    execute: videoCommand
};