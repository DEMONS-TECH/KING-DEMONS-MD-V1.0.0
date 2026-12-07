async function askCommand(context) {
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
                    '❓ *KING DEMONS AI — ASK*\n\n' +
                    'Ekri kesyon ou vle poze a.\n\n' +
                    'Egzanp:\n' +
                    '.ask Kijan mwen ka aprann JavaScript depi nan zewo?'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text: '❌ OPENAI_API_KEY pa konfigire nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '🧠 KING DEMONS AI ap reflechi sou kesyon ou a...'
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
                    instructions:
                        'You are KING DEMONS AI, a helpful and accurate assistant. ' +
                        'Answer clearly and directly. Respond in the language used by the user.',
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
                `❓ *KING DEMONS AI — ANSWER*\n\n` +
                `${answer}\n\n` +
                `━━━━━━━━━━━━━━━━━━\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[ASK COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ KING DEMONS AI pa kapab reponn kesyon sa a kounye a.\n\n' +
                'Verifye API Key ou epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'ask',
    aliases: ['question', 'askai'],
    description: 'Poze entèlijans atifisyèl nenpòt kesyon.',
    category: 'AI',
    execute: askCommand
};