async function aiCommand(context) {
    const {
        sock,
        message,
        jid,
        args
    } = context;

    try {
        const question = args.join(' ').trim();

        if (!question) {
            return sock.sendMessage(jid, {
                text:
                    '🤖 *KING DEMONS AI*\n\n' +
                    'Tanpri ekri yon kesyon pou AI a.\n\n' +
                    'Egzanp:\n.ai Ki sa entèlijans atifisyèl ye?'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text:
                    '❌ OpenAI API Key pa konfigire.\n\n' +
                    'Ajoute OPENAI_API_KEY nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '🤖 KING DEMONS AI ap prepare repons ou...'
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
                    input: question
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || 'OpenAI API error'
            );
        }

        const answer = data.output
            ?.flatMap(item => item.content || [])
            ?.filter(item => item.type === 'output_text')
            ?.map(item => item.text)
            ?.join('\n')
            ?.trim();

        if (!answer) {
            throw new Error('AI pa retounen okenn repons.');
        }

        return sock.sendMessage(jid, {
            text:
                `🤖 *KING DEMONS AI*\n\n` +
                `${answer}\n\n` +
                `━━━━━━━━━━━━━━━━━━\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[AI COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ KING DEMONS AI rankontre yon pwoblèm.\n\n' +
                'Verifye API Key ou, balans API a ak koneksyon entènèt la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'ai',
    aliases: ['gpt', 'openai'],
    description: 'Poze entèlijans atifisyèl kesyon.',
    category: 'AI',
    execute: aiCommand
};
