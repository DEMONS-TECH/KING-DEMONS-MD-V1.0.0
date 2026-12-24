
'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({
    path: path.resolve(__dirname, '../.env')
});

const botVersion = process.env.BOT_VERSION || '1.0.0';

const config = {
    BOT_NAME: process.env.BOT_NAME || 'KING DEMONS MD',
    BOT_VERSION: botVersion,
    VERSION: botVersion,

    OWNER_NAME: process.env.OWNER_NAME || 'DEMONS-TECH',
    OWNER_NUMBER: (process.env.OWNER_NUMBER || '').replace(/\D/g, ''),
OWNER_NUMBERS: [
    ...new Set(
        (process.env.OWNER_NUMBER || '')
            .split(',')
            .map(number => number.replace(/\D/g, ''))
            .filter(Boolean)
    )
],

    PREFIX: process.env.PREFIX || '.',
    DEFAULT_LANGUAGE: process.env.DEFAULT_LANGUAGE || 'en',

    SESSION_PATH: path.resolve(
        process.env.SESSION_PATH || path.join(__dirname, '../sessions')
    ),

    PORT: Number(process.env.PORT) || 3000,
    NODE_ENV: process.env.NODE_ENV || 'development',

    MESSAGES: {
        ERROR: '❌ Yon erè rive pandan kòmand lan t ap egzekite. Tanpri eseye ankò.'
    },

    provider: process.env.AI_PROVIDER || 'openai',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    temperature: Number(process.env.AI_TEMPERATURE) || 0.7,
    maxTokens: Number(process.env.AI_MAX_TOKENS) || 3000,
    timeout: Number(process.env.AI_TIMEOUT) || 60000
};

module.exports = config;
