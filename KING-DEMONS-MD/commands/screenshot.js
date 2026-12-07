const axios = require('axios');

async function screenshotCommand(context) {
    const { sock, jid, args } = context;
    const input = args.join(' ').trim();

    if (!input) {
        return sock.sendMessage(jid, {
            text:
                '❌ Voye yon lyen sit entènèt.\n\n' +
                'Egzanp:\n' +
                '.screenshot https://google.com'
        });
    }

    let url;

    try {
        url = new URL(
            /^https?:\/\//i.test(input) ? input : `https://${input}`
        );

        if (!['http:', 'https:'].includes(url.protocol)) {
            throw new Error('Pwotokòl pa otorize.');
        }

        if (url.username || url.password) {
            throw new Error('Lyen sa a pa otorize.');
        }

    } catch {
        return sock.sendMessage(jid, {
            text: '❌ Lyen an pa valab. Verifye adrès sit entènèt la.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '📸 M ap prepare screenshot paj entènèt la...'
        });

        const response = await axios.get(
            'https://image.thum.io/get/width/1280/crop/900/noanimate/' +
            encodeURIComponent(url.href),
            {
                responseType: 'arraybuffer',
                timeout: 60000,
                maxContentLength: 10 * 1024 * 1024,
                maxBodyLength: 10 * 1024 * 1024
            }
        );

        const imageBuffer = Buffer.from(response.data);

        if (!imageBuffer.length) {
            throw new Error('Pa gen imaj ki retounen.');
        }

        await sock.sendMessage(jid, {
            image: imageBuffer,
            mimetype: 'image/png',
            caption:
                `📸 *SCREENSHOT KREYE*\n\n` +
                `🌐 Sit: ${url.hostname}\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[SCREENSHOT COMMAND]', error.message);

        await sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab pran screenshot sit sa a.\n' +
                'Sèvis screenshot la ka pa disponib oswa sit la pa aksesib.'
        });
    }
}

module.exports = {
    name: 'screenshot',
    aliases: ['ss', 'capture'],
    description: 'Pran screenshot yon paj entènèt',
    category: 'Tools',
    execute: screenshotCommand
};