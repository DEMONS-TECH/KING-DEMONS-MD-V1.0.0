
'use strict';

const viewOnceService = require('../service/viewOnceService');

module.exports = {
    name: 'vo',
    aliases: ['vo2'],
    description: 'View Once DM ak menm chat.',
    category: 'privacy',

    execute: async (context) => {
        return viewOnceService.handleCommand(context);
    }
};
