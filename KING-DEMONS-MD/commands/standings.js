const axios = require('axios');

async function standingsCommand(context) {
    const { sock, jid, args } = context;
    const leagueId = args[0];
    const season = args[1] || new Date().getFullYear();

    if (!leagueId) {
        return sock.sendMessage(jid, {
            text:
                '❌ Ou dwe bay ID chanpyona a.\n\n' +
                'Egzanp:\n' +
                '.standings 39 2026\n\n' +
                '39 = Premier League\n' +
                '140 = La Liga\n' +
                '135 = Serie A\n' +
                '78 = Bundesliga\n' +
                '61 = Ligue 1'
        });
    }

    const apiKey = process.env.FOOTBALL_API_KEY;

    if (!apiKey) {
        return sock.sendMessage(jid, {
            text: '⚠️ FOOTBALL_API_KEY pa konfigire sou sèvè a.'
        });
    }

    if (!/^\d+$/.test(leagueId) || !/^\d{4}$/.test(String(season))) {
        return sock.sendMessage(jid, {
            text: '❌ ID chanpyona oswa sezon an pa valab.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '🏆 M ap chèche klasman chanpyona a...'
        });

        const response = await axios.get(
            'https://v3.football.api-sports.io/standings',
            {
                params: {
                    league: leagueId,
                    season: season
                },
                headers: {
                    'x-apisports-key': apiKey
                },
                timeout: 20000
            }
        );

        const leagueData = response.data.response?.[0]?.league;

        if (!leagueData || !leagueData.standings?.length) {
            return sock.sendMessage(jid, {
                text: '❌ Mwen pa jwenn klasman pou chanpyona ak sezon sa a.'
            });
        }

        const table = leagueData.standings[0];

        const standings = table.slice(0, 20).map(team => {
            return (
                `*${team.rank}. ${team.team.name}*\n` +
                `📊 Match: ${team.all.played} | ` +
                `V: ${team.all.win} | N: ${team.all.draw} | D: ${team.all.lose}\n` +
                `⚽ Gòl: ${team.all.goals.for}-${team.all.goals.against}\n` +
                `📈 Diferans: ${team.goalsDiff} | ` +
                `Pwen: *${team.points}*`
            );
        });

        await sock.sendMessage(jid, {
            text:
                `🏆 *KLASMAN ${leagueData.name.toUpperCase()}*\n` +
                `🌍 Peyi: ${leagueData.country}\n` +
                `📅 Sezon: ${season}\n\n` +
                standings.join('\n\n') +
                '\n\n👑 KING DEMONS MD'
        });

    } catch (error) {
        console.error('[STANDINGS COMMAND]', error.response?.data || error.message);

        await sock.sendMessage(jid, {
            text: '❌ Erè pandan rechèch klasman an. Eseye ankò pita.'
        });
    }
}

module.exports = {
    name: 'standings',
    aliases: ['classement', 'table'],
    description: 'Montre klasman chanpyona foutbòl',
    category: 'Sports',
    execute: standingsCommand
};