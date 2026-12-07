const crypto = require('crypto');

async function passwordCommand(context) {
    const { sock, jid, args } = context;

    const requestedLength = args[0] ? Number(args[0]) : 16;

    if (
        !Number.isInteger(requestedLength) ||
        requestedLength < 8 ||
        requestedLength > 64
    ) {
        return sock.sendMessage(jid, {
            text:
                '❌ Longè modpas la dwe ant 8 ak 64 karaktè.\n\n' +
                'Egzanp:\n' +
                '.password\n' +
                '.password 20\n' +
                '.password 32'
        });
    }

    try {
        const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const lowercase = 'abcdefghijklmnopqrstuvwxyz';
        const numbers = '0123456789';
        const symbols = '!@#$%^&*_-+=?';

        const allCharacters =
            uppercase + lowercase + numbers + symbols;

        const passwordCharacters = [
            uppercase[crypto.randomInt(uppercase.length)],
            lowercase[crypto.randomInt(lowercase.length)],
            numbers[crypto.randomInt(numbers.length)],
            symbols[crypto.randomInt(symbols.length)]
        ];

        while (passwordCharacters.length < requestedLength) {
            passwordCharacters.push(
                allCharacters[
                    crypto.randomInt(allCharacters.length)
                ]
            );
        }

        // Melanje karaktè yo san itilize Math.random().
        for (let i = passwordCharacters.length - 1; i > 0; i--) {
            const j = crypto.randomInt(i + 1);

            [passwordCharacters[i], passwordCharacters[j]] =
                [passwordCharacters[j], passwordCharacters[i]];
        }

        const password = passwordCharacters.join('');

        await sock.sendMessage(jid, {
            text:
                `🔐 *PASSWORD GENERATOR*\n\n` +
                `🔑 Modpas ou:\n` +
                `\`${password}\`\n\n` +
                `📏 Longè: ${requestedLength} karaktè\n` +
                `🛡️ Sekirite: Modpas owaza\n\n` +
                `⚠️ Pa pataje modpas ou ak lòt moun.\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[PASSWORD COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab jenere modpas la.'
        });
    }
}

module.exports = {
    name: 'password',
    aliases: ['passgen', 'genpass'],
    description: 'Jenere modpas solid',
    category: 'Security',
    execute: passwordCommand
};