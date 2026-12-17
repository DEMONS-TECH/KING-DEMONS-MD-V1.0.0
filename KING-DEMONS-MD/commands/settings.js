
'use strict';

const settingsService = require('../service/settingsService');

async function settingsCommand(context) {
    try {
        await settingsService.sendSettings(context);
    } catch (error) {
        console.error('[SETTINGS COMMAND ERROR]', error);

        await context.sock.sendMessage(context.jid, {
            text: '❌ Mwen pa kapab ouvri KING DEMONS PANEL SETTINGS la. Tanpri eseye ankò.'
        });
    }
}

module.exports = {
    name: 'settings',
    aliases: ['setting', 'config'],
    description: 'Louvri KING DEMONS Panel Settings',
    category: 'Settings',
    execute: settingsCommand
};
