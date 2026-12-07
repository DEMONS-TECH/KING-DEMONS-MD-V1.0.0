async function imagineCommand(context) {
    const {
        sock,
        message,
        jid,
        args
    } = context;

    try {
        const prompt = args.join(' ').trim();

        if (!prompt) {
            return sock.sendMessage(jid, {
                text:
                    '🎨 *KING DEMONS AI IMAGE GENERATOR*\n\n' +
                    'Ekri yon deskripsyon pou imaj ou vle kreye a.\n\n' +
                    'Egzanp:\n' +
                    '.imagine Yon vil futuristik nan mitan lannwit, stil sinematik.'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text: '❌ OPENAI_API_KEY pa konfigire nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text:
                '🎨 KING DEMONS AI ap kreye imaj ou a...\n' +
                '⏳ Tanpri tann.'
        }, { quoted: message });

        const response = await fetch(
            'https://api.openai.com/v1/images/generations',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-image-1',
                    prompt,
                    size: '1024x1024'
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || 'Image generation failed'
            );
        }

        const imageBase64 = data.data?.[0]?.b64_json;

        if (!imageBase64) {
            throw new Error('Pa gen imaj ki retounen.');
        }

        const imageBuffer = Buffer.from(
            imageBase64,
            'base64'
        );

        return sock.sendMessage(jid, {
            image: imageBuffer,
            caption:
                `🎨 *KING DEMONS AI IMAGE GENERATOR*\n\n` +
                `📝 *Prompt:* ${prompt}\n\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[IMAGINE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab kreye imaj la.\n\n' +
                'Verifye API Key la, aksè Image Generation lan ak limit itilizasyon kont OpenAI ou.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'imagine',
    aliases: ['imageai', 'draw'],
    description: 'Kreye imaj apati yon deskripsyon avèk AI.',
    category: 'AI',
    execute: imagineCommand
};