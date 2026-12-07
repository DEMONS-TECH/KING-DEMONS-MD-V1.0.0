const axios = require('axios');

async function weatherCommand(context) {
    const { sock, jid, args } = context;
    const city = args.join(' ').trim();

    if (!city) {
        return sock.sendMessage(jid, {
            text:
                '❌ Ekri non vil ou vle konnen meteyo li.\n\n' +
                'Egzanp: .weather Port-au-Prince'
        });
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;

    if (!apiKey) {
        return sock.sendMessage(jid, {
            text: '⚠️ OPENWEATHER_API_KEY pa konfigire sou sèvè a.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '🌤️ M ap verifye kondisyon meteyo yo...'
        });

        const response = await axios.get(
            'https://api.openweathermap.org/data/2.5/weather',
            {
                params: {
                    q: city,
                    appid: apiKey,
                    units: 'metric',
                    lang: 'fr'
                },
                timeout: 15000
            }
        );

        const data = response.data;

        const temperature = Math.round(data.main.temp);
        const feelsLike = Math.round(data.main.feels_like);
        const description = data.weather[0].description;

        const message =
            `🌤️ *METEYО — KING DEMONS MD*\n\n` +
            `📍 Vil: ${data.name}, ${data.sys.country}\n` +
            `🌡️ Tanperati: ${temperature}°C\n` +
            `🤒 Tanperati santi: ${feelsLike}°C\n` +
            `☁️ Kondisyon: ${description}\n` +
            `💧 Imidite: ${data.main.humidity}%\n` +
            `💨 Vitès van: ${data.wind.speed} m/s\n` +
            `🌡️ Presyon: ${data.main.pressure} hPa\n\n` +
            `👑 DEMONS-TECH`;

        await sock.sendMessage(jid, {
            text: message
        });

    } catch (error) {
        console.error('[WEATHER COMMAND]', error.response?.data || error.message);

        let errorMessage = '❌ Mwen pa kapab jwenn enfòmasyon meteyo yo.';

        if (error.response?.status === 404) {
            errorMessage = '❌ Vil sa a pa jwenn. Verifye non vil la.';
        }

        await sock.sendMessage(jid, {
            text: errorMessage
        });
    }
}

module.exports = {
    name: 'weather',
    aliases: ['meteo', 'climate'],
    description: 'Montre enfòmasyon sou meteyo yon vil',
    category: 'Utilities',
    execute: weatherCommand
};