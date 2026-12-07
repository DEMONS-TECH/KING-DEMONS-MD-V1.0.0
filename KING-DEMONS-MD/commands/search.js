const axios = require('axios');

async function searchCommand(context) {
    const { sock, jid, args } = context;
    const query = args.join(' ').trim();

    if (!query) {
        return sock.sendMessage(jid, {
            text: '❌ Ekri sa ou vle chèche a.\n\nEgzanp: .search Artificial Intelligence'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '🔎 KING DEMONS MD ap chèche sou entènèt...'
        });

        const response = await axios.get(
            'https://api.duckduckgo.com/',
            {
                params: {
                    q: query,
                    format: 'json',
                    no_html: 1,
                    skip_disambig: 1
                },
                timeout: 15000
            }
        );

        const data = response.data;
        const results = [];

        if (data.AbstractText) {
            results.push({
                title: data.Heading || 'Rezime',
                description: data.AbstractText,
                url: data.AbstractURL
            });
        }

        function collectTopics(topics) {
            for (const topic of topics || []) {
                if (topic.Topics) {
                    collectTopics(topic.Topics);
                } else if (topic.Text && topic.FirstURL) {
                    results.push({
                        title: topic.Text.split(' - ')[0],
                        description: topic.Text,
                        url: topic.FirstURL
                    });
                }

                if (results.length >= 5) break;
            }
        }

        collectTopics(data.RelatedTopics);

        if (!results.length) {
            return sock.sendMessage(jid, {
                text: '❌ Mwen pa jwenn rezilta pou rechèch sa a. Eseye yon lòt mo kle.'
            });
        }

        const message = results.slice(0, 5).map((item, index) => {
            return (
                `*${index + 1}. ${item.title}*\n` +
                `${item.description}\n` +
                (item.url ? `🔗 ${item.url}` : '')
            );
        }).join('\n\n');

        await sock.sendMessage(jid, {
            text:
                `🔍 *REZILTA RECHÈCH*\n` +
                `📌 Rechèch: ${query}\n\n` +
                `${message}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[SEARCH COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Rechèch la echwe. Eseye ankò pita.'
        });
    }
}

module.exports = {
    name: 'search',
    aliases: ['google', 'web'],
    description: 'Chèche enfòmasyon sou entènèt',
    category: 'Internet',
    execute: searchCommand
};