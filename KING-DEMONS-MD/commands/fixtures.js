const axios = require('axios');

async function fixturesCommand(context) {
    const { sock, jid, args } = context;

    const date = args[0] || new Date().toISOString().slice(0, 10);
    const leagueId = args[1];

    const apiKey = process.env.FOOTBALL_API_KEY;

    if (!apiKey) {
        return sock.sendMessage(jid, {
            text: '⚠️ FOOTBALL_API_KEY pa konfigire sou sèvè a.'
        });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return sock.sendMessage(jid, {
            text:
                '❌ Fòma dat la pa bon.\n\n' +
                'Egzanp: .fixtures 2026-12-07\n' +
                'Pou yon chanpyona: .fixtures 2026-12-07 39'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '⚽ M ap chèche kalandriye match yo...'
        });

        const params = { date };

        if (leagueId) {
            if (!/^\d+$/.test(leagueId)) {
                return sock.sendMessage(jid, {
                    text: '❌ ID chanpyona a dwe yon nimewo.'
                });
            }

            params.league = leagueId;
            params.season = Number(date.slice(0, 4));
        }

        const response = await axios.get(
            'https://v3.football.api-sports.io/fixtures',
            {
                params,
                headers: {
                    'x-apisports-key': apiKey
                },
                timeout: 20000
            }
        );

        const matches = response.data.response || [];

        if (!matches.length) {
            return sock.sendMessage(jid, {
                text: `📅 Pa gen match ki disponib pou dat ${date}.`
            });
        }

        const results = matches.slice(0, 15).map((match, index) => {
            const fixture = match.fixture;
            const home = match.teams.home;
            const away = match.teams.away;

            const time = new Date(fixture.date).toLocaleTimeString(
                'fr-FR',
                {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'America/Port-au-Prince'
                }
            );

            return (
                `*${index + 1}. ${home.name} vs ${away.name}*\n` +
                `🏆 Lig: ${match.league.name}\n` +
                `⏰ Lè: ${time} (Ayiti)\n` +
                `📊 Skò: ${match.goals.home ?? '-'} - ${match.goals.away ?? '-'}\n` +
                `📌 Estati: ${fixture.status.long}`
            );
        });

        await sock.sendMessage(jid, {
            text:
                `📅 *KALANDRIYE MATCH YO*\n` +
                `🗓️ Dat: ${date}\n\n` +
                results.join('\n\n') +
                '\n\n👑 KING DEMONS MD'
        });

    } catch (error) {
        console.error('[FIXTURES COMMAND]', error.response?.data || error.message);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab jwenn kalandriye match yo kounye a.'
        });
    }
}

module.exports = {
    name: 'fixtures',
    aliases: ['matches', 'programme'],
    description: 'Montre kalandriye match foutbòl',
    category: 'Sports',
    execute: fixturesCommand
};