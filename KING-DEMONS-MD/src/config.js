
'use strict';

const path = require('path');
const dotenv = require('dotenv');

// Chaje anviwònman pwojè a
dotenv.config({
    path: path.resolve(__dirname, '../.env')
});

const config = {
    BOT_NAME: process.env.BOT_NAME || 'KING DEMONS MD',
    BOT_VERSION: process.env.BOT_VERSION || '1.0.0',
    VERSION: process.env.BOT_VERSION || '1.0.0',

    OWNER_NAME: process.env.OWNER_NAME || 'DEMONS-TECH',
    OWNER_NUMBER: process.env.OWNER_NUMBER || '',

    PREFIX: process.env.PREFIX || '.',
    DEFAULT_LANGUAGE: process.env.DEFAULT_LANGUAGE || 'en',

    SESSION_PATH: process.env.SESSION_PATH || './session',

    PORT: Number(process.env.PORT) || 3000,
    NODE_ENV: process.env.NODE_ENV || 'development',

    MESSAGES: {
        ERROR: '❌ Yon erè rive pandan kòmand lan t ap egzekite. Tanpri eseye ankò.'
    },

    provider: process.env.AI_PROVIDER || 'openai',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    temperature: 0.7,
    maxTokens: 3000,
    timeout: 60000
};

module.exports = config;
