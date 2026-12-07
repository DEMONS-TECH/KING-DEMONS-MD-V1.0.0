async function translateCommand(context) {
    const {
        sock,
        message,
        jid,
        args
    } = context;

    try {
        const input = args.join(' ').trim();

        if (!input) {
            return sock.sendMessage(jid, {
                text:
                    '🌍 *KING DEMONS TRANSLATOR*\n\n' +
                    'Bay lang ou vle tradui tèks la ladan l, epi ekri tèks la.\n\n' +
                    'Egzanp:\n' +
                    '.translate English | Bonjour, comment vas-tu ?\n\n' +
                    '.translate Kreyòl | I love programming.'
            }, { quoted: message });
        }

        const separator = input.indexOf('|');

        if (separator === -1) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Fòma kòmand lan pa kòrèk.\n\n' +
                    'Itilize:\n.translate Lang | Tèks pou tradui'
            }, { quoted: message });
        }

        const targetLanguage = input
            .slice(0, separator)
            .trim();

        const textToTranslate = input
            .slice(separator + 1)
            .trim();

        if (!targetLanguage || !textToTranslate) {
            return sock.sendMessage(jid, {
                text: '❌ Ou dwe bay lang destinasyon an ak tèks pou tradui a.'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text: '❌ OPENAI_API_KEY pa konfigire nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '🌍 KING DEMONS ap tradui tèks ou a...'
        }, { quoted: message });

        const response = await fetch(
            'https://api.openai.com/v1/responses',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4.1-mini',
                    input:
                        `Translate the following text into ${targetLanguage}. ` +
                        `Preserve the original meaning and tone. ` +
                        `Return only the translation.\n\n` +
                        textToTranslate
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || 'Translation API error'
            );
        }

        const translation = data.output
            ?.flatMap(item => item.content || [])
            ?.filter(item => item.type === 'output_text')
            ?.map(item => item.text)
            ?.join('\n')
            ?.trim();

        if (!translation) {
            throw new Error('Pa gen tradiksyon ki retounen.');
        }

        return sock.sendMessage(jid, {
            text:
                `🌍 *KING DEMONS TRANSLATOR*\n\n` +
                `🎯 *Lang:* ${targetLanguage}\n\n` +
                `📥 *Tèks orijinal:*\n${textToTranslate}\n\n` +
                `📤 *Tradiksyon:*\n${translation}\n\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[TRANSLATE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Erè pandan tradiksyon an.\n\n' +
                'Verifye OpenAI API Key ou ak koneksyon entènèt la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'translate',
    aliases: ['tr', 'tradui'],
    description: 'Tradui tèks nan lang itilizatè a chwazi.',
    category: 'AI',
    execute: translateCommand
};
