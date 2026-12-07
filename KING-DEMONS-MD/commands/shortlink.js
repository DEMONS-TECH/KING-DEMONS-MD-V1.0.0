const axios = require('axios');

async function shortlinkCommand(context) {
    const { sock, jid, args } = context;
    const url = args.join(' ').trim();

    if (!url) {
        return sock.sendMessage(jid, {
            text:
                '❌ Voye lyen ou vle diminye a.\n\n' +
                'Egzanp:\n' +
                '.shortlink https://www.google.com/search?q=technology'
        });
    }

    try {
        const parsedUrl = new URL(url);

        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            throw new Error('Lyen an pa sekirize.');
        }

        await sock.sendMessage(jid, {
            text: '🔗 M ap kreye lyen kout ou a...'
        });

        const response = await axios.get(
            'https://tinyurl.com/api-create.php',
            {
                params: {
                    url: parsedUrl.href
                },
                timeout: 15000,
                responseType: 'text'
            }
        );

        const shortUrl = String(response.data).trim();

        if (
            !shortUrl.startsWith('https://tinyurl.com/') ||
            shortUrl.length > 200
        ) {
            throw new Error('Sèvis la pa retounen yon lyen valab.');
        }

        await sock.sendMessage(jid, {
            text:
                `✅ *LYEN KOUT KREYE!*\n\n` +
                `🔗 *Lyen orijinal:*\n${parsedUrl.href}\n\n` +
                `⚡ *Lyen kout:*\n${shortUrl}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[SHORTLINK COMMAND]', error.response?.data || error.message);

        await sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab diminye lyen sa a.\n\n' +
                'Verifye lyen an epi eseye ankò.'
        });
    }
}

module.exports = {
    name: 'shortlink',
    aliases: ['tinyurl', 'shorturl'],
    description: 'Konvèti yon lyen long an lyen kout',
    category: 'Tools',
    execute: shortlinkCommand
};