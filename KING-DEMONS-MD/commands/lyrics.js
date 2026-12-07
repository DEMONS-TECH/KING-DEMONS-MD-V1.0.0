const axios = require('axios');

async function lyricsCommand(context) {
    const { sock, jid, args } = context;
    const query = args.join(' ').trim();

    if (!query) {
        return sock.sendMessage(jid, {
            text: '❌ Ekri non mizik la ak non atis la.\n\nEgzanp: .lyrics Youssoupha Dreamin'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '🔎 M ap chèche pawòl mizik la...'
        });

        const response = await axios.get(
            'https://api.lyrics.ovh/suggest/' + encodeURIComponent(query),
            { timeout: 15000 }
        );

        const songs = response.data.data || [];

        if (!songs.length) {
            return sock.sendMessage(jid, {
                text: '❌ Mwen pa jwenn mizik sa a.'
            });
        }

        const song = songs[0];

        const lyricsResponse = await axios.get(
            `https://api.lyrics.ovh/v1/${encodeURIComponent(song.artist.name)}/${encodeURIComponent(song.title)}`,
            { timeout: 15000 }
        );

        const lyrics = lyricsResponse.data.lyrics;

        if (!lyrics) {
            return sock.sendMessage(jid, {
                text: '❌ Pawòl mizik sa a pa disponib.'
            });
        }

        const maxLength = 3500;
        const shortLyrics = lyrics.length > maxLength
            ? lyrics.slice(0, maxLength) + '\n\n... Pawòl yo koupe.'
            : lyrics;

        await sock.sendMessage(jid, {
            text:
                `🎵 *${song.title}*\n` +
                `🎤 Atis: ${song.artist.name}\n\n` +
                `📝 *PAWÒL MIZIK LA*\n\n` +
                `${shortLyrics}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[LYRICS COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Erè pandan rechèch la. Sèvis pawòl mizik la ka pa disponib.'
        });
    }
}

module.exports = {
    name: 'lyrics',
    aliases: ['paroles'],
    description: 'Chèche pawòl mizik',
    category: 'Music',
    execute: lyricsCommand
};