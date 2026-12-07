const { setLanguage, getLanguage } = require('../src/language');

const supportedLanguages = {
    ht: 'Kreyòl Ayisyen 🇭🇹',
    fr: 'Français 🇫🇷',
    en: 'English 🇺🇸',
    es: 'Español 🇪🇸'
};

async function languageCommand(context) {
    const { sock, jid, sender, args } = context;
    const selectedLanguage = args[0]?.toLowerCase();

    if (!selectedLanguage) {
        const currentLanguage = getLanguage(sender);

        return sock.sendMessage(jid, {
            text:
                `🌍 *LANGUAGE SETTINGS*\n\n` +
                `Lang aktyèl: ${supportedLanguages[currentLanguage] || 'English 🇺🇸'}\n\n` +
                `Chwazi yon lang:\n\n` +
                `🇭🇹 .language ht\n` +
                `🇫🇷 .language fr\n` +
                `🇺🇸 .language en\n` +
                `🇪🇸 .language es\n\n` +
                `👑 KING DEMONS MD`
        });
    }

    if (!supportedLanguages[selectedLanguage]) {
        return sock.sendMessage(jid, {
            text:
                '❌ Lang sa a pa disponib.\n\n' +
                'Lang ki disponib: ht, fr, en, es.'
        });
    }

    try {
        setLanguage(sender, selectedLanguage);

        await sock.sendMessage(jid, {
            text:
                `✅ *LANG CHANJE AK SIKSÈ!*\n\n` +
                `🌍 Nouvo lang: ${supportedLanguages[selectedLanguage]}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[LANGUAGE COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab chanje lang lan.'
        });
    }
}

module.exports = {
    name: 'language',
    aliases: ['lang', 'setlang'],
    description: 'Chanje lang bot la',
    category: 'Settings',
    execute: languageCommand
};