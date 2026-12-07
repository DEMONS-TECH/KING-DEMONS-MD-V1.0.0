const axios = require('axios');

async function defineCommand(context) {
    const { sock, jid, args } = context;
    const word = args.join(' ').trim();

    if (!word) {
        return sock.sendMessage(jid, {
            text:
                '❌ Ekri mo ou vle defini a.\n\n' +
                'Egzanp: .define intelligence'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '📖 M ap chèche definisyon mo a...'
        });

        const response = await axios.get(
            `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
            { timeout: 15000 }
        );

        const entry = response.data[0];

        if (!entry || !entry.meanings?.length) {
            return sock.sendMessage(jid, {
                text: `❌ Mwen pa jwenn definisyon pou mo "${word}".`
            });
        }

        const definitions = [];

        for (const meaning of entry.meanings) {
            const firstDefinition = meaning.definitions?.[0];

            if (firstDefinition) {
                definitions.push(
                    `🔹 *Kategori:* ${meaning.partOfSpeech}\n` +
                    `📚 *Definisyon:* ${firstDefinition.definition}` +
                    (firstDefinition.example
                        ? `\n💡 *Egzanp:* ${firstDefinition.example}`
                        : '')
                );
            }

            if (definitions.length >= 4) break;
        }

        const phonetic = entry.phonetic || 'Pa disponib';

        await sock.sendMessage(jid, {
            text:
                `📖 *DICTIONARY — KING DEMONS MD*\n\n` +
                `🔤 *Mo:* ${entry.word}\n` +
                `🗣️ *Pwononsyasyon:* ${phonetic}\n\n` +
                definitions.join('\n\n') +
                '\n\n👑 DEMONS-TECH'
        });

    } catch (error) {
        console.error('[DEFINE COMMAND]', error.response?.data || error.message);

        let message = '❌ Mwen pa kapab jwenn definisyon mo sa a.';

        if (error.response?.status === 404) {
            message = `❌ Mo "${word}" pa jwenn nan diksyonè a.`;
        }

        await sock.sendMessage(jid, {
            text: message
        });
    }
}

module.exports = {
    name: 'define',
    aliases: ['dictionary', 'meaning'],
    description: 'Bay definisyon yon mo',
    category: 'Education',
    execute: defineCommand
};