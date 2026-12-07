const axios = require('axios');

async function livescoreCommand(context) {
    const { sock, jid } = context;
    const apiKey = process.env.FOOTBALL_API_KEY;

    if (!apiKey) {
        return sock.sendMessage(jid, {
            text: '⚠️ FOOTBALL_API_KEY pa konfigire sou sèvè a.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '⚽ M ap chèche match k ap jwe an dirèk...'
        });

        const response = await axios.get(
            'https://v3.football.api-sports.io/fixtures',
            {
                params: {
                    live: 'all'
                },
                headers: {
                    'x-apisports-key': apiKey
                },
                timeout: 20000
            }
        );

        const matches = response.data.response || [];

        if (!matches.length) {
            return sock.sendMessage(jid, {
                text: '⚽ Pa gen match k ap jwe an dirèk pou kounye a.'
            });
        }

        const results = matches.slice(0, 15).map((match, index) => {
            const home = match.teams.home;
            const away = match.teams.away;
            const score = match.goals;
            const status = match.fixture.status;

            return (
                `*${index + 1}. ${home.name} vs ${away.name}*\n` +
                `⚽ Skò: ${score.home ?? 0} - ${score.away ?? 0}\n` +
                `⏱️ Tan: ${status.elapsed !== null ? status.elapsed + "'" : status.long}\n` +
                `🏆 Lig: ${match.league.name}\n` +
                `🌍 Peyi: ${match.league.country}`
            );
        });

        await sock.sendMessage(jid, {
            text:
                `🔴 *LIVE FOOTBALL SCORES*\n\n` +
                results.join('\n\n') +
                '\n\n👑 KING DEMONS MD'
        });

    } catch (error) {
        console.error('[LIVESCORE COMMAND]', error.response?.data || error.message);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab jwenn rezilta an dirèk yo kounye a.'
        });
    }
}

module.exports = {
    name: 'livescore',
    aliases: ['live', 'scores'],
    description: 'Montre rezilta match foutbòl an dirèk',
    category: 'Sports',
    execute: livescoreCommand
};