async function summarizeCommand(context) {
    const {
        sock,
        message,
        jid,
        args
    } = context;

    try {
        const textToSummarize = args.join(' ').trim();

        if (!textToSummarize) {
            return sock.sendMessage(jid, {
                text:
                    '📝 *KING DEMONS AI SUMMARIZER*\n\n' +
                    'Voye tèks ou vle rezime a.\n\n' +
                    'Egzanp:\n' +
                    '.summarize Entèlijans atifisyèl se yon teknoloji ki pèmèt machin aprann...'
            }, { quoted: message });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            return sock.sendMessage(jid, {
                text: '❌ OPENAI_API_KEY pa konfigire nan Railway Variables.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '🧠 KING DEMONS AI ap prepare rezime tèks la...'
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
                        'Summarize the following text. ' +
                        'Preserve the main ideas, important facts, and conclusions. ' +
                        'Use clear and simple language.\n\n' +
                        textToSummarize
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || 'Summarization API error'
            );
        }

        const summary = data.output
            ?.flatMap(item => item.content || [])
            ?.filter(item => item.type === 'output_text')
            ?.map(item => item.text)
            ?.join('\n')
            ?.trim();

        if (!summary) {
            throw new Error('AI pa retounen okenn rezime.');
        }

        return sock.sendMessage(jid, {
            text:
                `📝 *KING DEMONS AI — RÉSUMÉ*\n\n` +
                `${summary}\n\n` +
                `━━━━━━━━━━━━━━━━━━\n` +
                `👑 Powered by DEMONS-TECH`
        }, { quoted: message });

    } catch (error) {
        console.error('[SUMMARIZE COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab rezime tèks la.\n\n' +
                'Verifye OpenAI API Key ou epi eseye ankò.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'summarize',
    aliases: ['summary', 'resume'],
    description: 'Fè rezime tèks avèk entèlijans atifisyèl.',
    category: 'AI',
    execute: summarizeCommand
};