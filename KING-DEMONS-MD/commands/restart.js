const config = require('../src/config');

async function restartCommand(context) {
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
            text: '⛔ Se pwopriyetè bot la ki ka rekòmanse li.'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text:
                '🔄 *KING DEMONS MD AP REKÒMANSE...*\n\n' +
                'Railway ap bezwen relanse sèvis la.'
        });

        // Allow WhatsApp to send the message before exiting.
        setTimeout(() => {
            process.exit(1);
        }, 1500);

    } catch (error) {
        console.error('[RESTART ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab lanse rekòmansman an.'
        });
    }
}

module.exports = {
    name: 'restart',
    aliases: ['reboot'],
    description: 'Rekòmanse KING DEMONS MD',
    category: 'Owner',
    execute: restartCommand
};