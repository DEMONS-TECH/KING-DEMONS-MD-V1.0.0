const config = require('../src/config');

async function prefixCommand(context) {
    const { sock, jid, sender, args } = context;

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
            text: '⛔ Se pwopriyetè bot la ki gen dwa chanje prefix la.'
        });
    }

    const newPrefix = args[0];

    if (!newPrefix) {
        return sock.sendMessage(jid, {
            text:
                `⚙️ *PREFIX SETTINGS*\n\n` +
                `Prefix aktyèl: ${config.PREFIX || '.'}\n\n` +
                `Pou chanje li:\n` +
                `.prefix !\n\n` +
                `Egzanp nouvo kòmand:\n` +
                `!menu\n` +
                `!ping\n\n` +
                `👑 KING DEMONS MD`
        });
    }

    if (
        newPrefix.length > 3 ||
        /\s/.test(newPrefix) ||
        /^[a-zA-Z0-9]+$/.test(newPrefix)
    ) {
        return sock.sendMessage(jid, {
            text:
                '❌ Prefix la pa valab.\n\n' +
                'Itilize 1 a 3 karaktè san espas, tankou: !, #, $, /.'
        });
    }

    try {
        config.PREFIX = newPrefix;

        await sock.sendMessage(jid, {
            text:
                `✅ *PREFIX CHANJE!*\n\n` +
                `Nouvo prefix: *${newPrefix}*\n\n` +
                `Egzanp:\n` +
                `${newPrefix}menu\n` +
                `${newPrefix}ping\n\n` +
                `⚠️ Chanjman sa a rete nan memwa pwosesis la sèlman. Li ka pèdi lè bot la rekòmanse.\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[PREFIX COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab chanje prefix la.'
        });
    }
}

module.exports = {
    name: 'prefix',
    aliases: ['setprefix'],
    description: 'Chanje prefix kòmand bot la',
    category: 'Settings',
    execute: prefixCommand
};