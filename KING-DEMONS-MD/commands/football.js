const axios = require('axios');

async function footballCommand(context) {
    const { sock, jid, args } = context;
    const query = args.join(' ').trim();
    const apiKey = process.env.FOOTBALL_API_KEY;

    if (!query) {
        return sock.sendMessage(jid, {
            text:
                '❌ Ekri non ekip ou vle chèche a.\n\n' +
                'Egzanp: .football Real Madrid'
        });
    }

    if (!apiKey) {
        return sock.sendMessage(jid, {
            text: '⚠️ FOOTBALL_API_KEY pa konfigire sou sèvè a.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '⚽ M ap chèche enfòmasyon sou ekip la...'
        });

        const response = await axios.get(
            'https://v3.football.api-sports.io/teams',
            {
                params: { search: query },
                headers: {
                    'x-apisports-key': apiKey
                },
                timeout: 20000
            }
        );

        const teams = response.data.response || [];

        if (!teams.length) {
            return sock.sendMessage(jid, {
                text: `❌ Mwen pa jwenn ekip ki rele "${query}".`
            });
        }

        const results = teams.slice(0, 5).map((item, index) => {
            const team = item.team;
            const venue = item.venue || {};

            return (
                `*${index + 1}. ${team.name}*\n` +
                `🌍 Peyi: ${team.country || 'Pa disponib'}\n` +
                `📅 Ane fondasyon: ${team.founded || 'Pa disponib'}\n` +
                `🏟️ Estad: ${venue.name || 'Pa disponib'}\n` +
                `📍 Vil: ${venue.city || 'Pa disponib'}`
            );
        });

        await sock.sendMessage(jid, {
            text:
                `⚽ *KING DEMONS MD — FOOTBALL*\n\n` +
                `🔎 Rechèch: ${query}\n\n` +
                results.join('\n\n') +
                '\n\n👑 DEMONS-TECH'
        });

    } catch (error) {
        console.error('[FOOTBALL COMMAND]', error.response?.data || error.message);

        await sock.sendMessage(jid, {
            text: '❌ Gen yon pwoblèm pandan rechèch ekip la. Eseye ankò pita.'
        });
    }
}

module.exports = {
    name: 'football',
    aliases: ['team', 'equipe'],
    description: 'Chèche enfòmasyon sou ekip foutbòl',
    category: 'Sports',
    execute: footballCommand
};