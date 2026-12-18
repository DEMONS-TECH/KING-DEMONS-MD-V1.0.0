
'use strict';

const statusService = require('../service/statusService');

async function execute(context) {
    const { sock, message, jid } = context;

    try {
        if (jid.endsWith('@g.us')) {
            return sock.sendMessage(jid, {
                text: '❌ Kòmand sa a disponib sèlman nan DM bot la.'
            }, { quoted: message });
        }

        await sock.sendMessage(jid, {
            text: '⏳ M ap chèche dènye status ki anrejistre a...'
        }, { quoted: message });

        await statusService.sendLatestStatus(sock, jid);

    } catch (error) {
        console.error('[STATUS SAVE COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab voye status sa a kounye a.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'statussave',
    aliases: ['save', 'send', '😴'],
    description: 'Anrejistre epi voye status WhatsApp.',
    category: 'Status',
    execute
};
