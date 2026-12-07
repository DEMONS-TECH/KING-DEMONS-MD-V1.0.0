const config = require('../src/config');

async function shutdownCommand(context) {
    const { sock, jid, sender } = context;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .replace(/\D/g, '');

    const isOwner =
        ownerNumber &&
        senderNumber.endsWith(ownerNumber);

    if (!isOwner) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka fèmen li.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text:
                '🛑 *KING DEMONS MD AP FÈMEN...*\n\n' +
                'Pwosesis bot la pral kanpe.'
        });

        setTimeout(() => {
            process.exit(0);
        }, 1500);

    } catch (error) {
        console.error('[SHUTDOWN ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan fèmti bot la.'
        });
    }
}

module.exports = {
    name: 'shutdown',
    aliases: ['stopbot'],
    description: 'Fèmen pwosesis KING DEMONS MD',
    category: 'Owner',
    execute: shutdownCommand
};