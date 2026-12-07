const axios = require('axios');

async function currencyCommand(context) {
    const { sock, jid, args } = context;

    if (args.length < 3) {
        return sock.sendMessage(jid, {
            text:
                '💱 *CURRENCY CONVERTER*\n\n' +
                'Fòma:\n' +
                '.currency kantite lajan_sous lajan_destinasyon\n\n' +
                'Egzanp:\n' +
                '.currency 100 USD HTG\n' +
                '.currency 5000 HTG USD\n' +
                '.currency 50 EUR USD\n\n' +
                '👑 KING DEMONS MD'
        });
    }

    const amount = Number(args[0]);
    const from = args[1].toUpperCase();
    const to = args[2].toUpperCase();

    if (!Number.isFinite(amount) || amount <= 0) {
        return sock.sendMessage(jid, {
            text: '❌ Kantite lajan an pa valab.'
        });
    }

    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
        return sock.sendMessage(jid, {
            text: '❌ Itilize kòd lajan ki gen 3 lèt, tankou USD, HTG oswa EUR.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '💱 M ap chèche to echanj la...'
        });

        const response = await axios.get(
            `https://open.er-api.com/v6/latest/${from}`,
            { timeout: 15000 }
        );

        const data = response.data;

        if (data.result !== 'success' || !data.rates?.[to]) {
            return sock.sendMessage(jid, {
                text: '❌ Mwen pa jwenn to echanj pou lajan sa yo.'
            });
        }

        const rate = data.rates[to];
        const converted = amount * rate;

        await sock.sendMessage(jid, {
            text:
                `💱 *CURRENCY CONVERTER*\n\n` +
                `💵 Kantite: ${amount.toLocaleString('en-US')} ${from}\n` +
                `📊 To echanj: 1 ${from} = ${rate} ${to}\n\n` +
                `✅ *Rezilta: ${converted.toLocaleString('en-US', {
                    maximumFractionDigits: 2
                })} ${to}*\n\n` +
                `📅 Dènye mizajou API: ${data.time_last_update_utc}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[CURRENCY COMMAND]', error.response?.data || error.message);

        await sock.sendMessage(jid, {
            text: '❌ Konvèsyon an echwe. Eseye ankò pita.'
        });
    }
}

module.exports = {
    name: 'currency',
    aliases: ['convert', 'exchange'],
    description: 'Konvèti lajan ant diferan peyi',
    category: 'Utilities',
    execute: currencyCommand
};