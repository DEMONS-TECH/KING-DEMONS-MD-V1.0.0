
'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.PANEL_DATA_DIR
    ? path.resolve(process.env.PANEL_DATA_DIR)
    : path.resolve(__dirname, '../panel/data');

const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

const DEFAULT_SETTINGS = {
    botName: 'KING DEMONS MD',
    location: 'Haïti',
    botOld: '999',
    prefix: '.',
    botFooter: 'DEMONS-TECH',
    language: 'ht',
    ownerName: 'DEMONS-TECH',
    ownerNumber: '',
    mode: 'public',

    autoReaction: {
        enabled: false,
        mode: 'ai',
        cooldown: 3000
    },

    automation: {
        alwaysOnline: false,
        fakeTyping: false,
        fakeRecording: false,
        statusSeen: false,
        statusReact: false,
        statusReply: false,
        autoReact: false,
        autoRead: false,
        autoBlock: false,
        excludedNumbers: '',
        antiSpam: false,
        antiDelete: {
            enabled: false,
            mode: 'all',
            action: 'same-chat'
        },
        antiLink: false,
        antiBot: {
            enabled: false,
            action: 'delete'
        },
        antiBug: false,
        antiCall: false,
        groupAdmin: '',
        groupOpen: '',
        groupClose: '',
        groupBio: ''
    }
};

function mergeSettings(saved = {}) {
    const source = saved && typeof saved === 'object' && !Array.isArray(saved)
        ? saved
        : {};

    const savedAutomation =
        source.automation &&
        typeof source.automation === 'object' &&
        !Array.isArray(source.automation)
            ? source.automation
            : {};

    const savedAntiDelete =
        savedAutomation.antiDelete &&
        typeof savedAutomation.antiDelete === 'object' &&
        !Array.isArray(savedAutomation.antiDelete)
            ? savedAutomation.antiDelete
            : {};

    const savedAntiBot =
        savedAutomation.antiBot &&
        typeof savedAutomation.antiBot === 'object' &&
        !Array.isArray(savedAutomation.antiBot)
            ? savedAutomation.antiBot
            : {};

    const savedAutoReaction =
        source.autoReaction &&
        typeof source.autoReaction === 'object' &&
        !Array.isArray(source.autoReaction)
            ? source.autoReaction
            : {};

    return {
        ...DEFAULT_SETTINGS,
        ...source,

        autoReaction: {
            ...DEFAULT_SETTINGS.autoReaction,
            ...savedAutoReaction
        },

        automation: {
            ...DEFAULT_SETTINGS.automation,
            ...savedAutomation,

            antiDelete: {
                ...DEFAULT_SETTINGS.automation.antiDelete,
                ...savedAntiDelete
            },

            antiBot: {
                ...DEFAULT_SETTINGS.automation.antiBot,
                ...savedAntiBot
            }
        }
    };
}

function ensureDataDirectory() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readSettings() {
    try {
        ensureDataDirectory();

        if (!fs.existsSync(SETTINGS_FILE)) {
            const initialSettings = mergeSettings();
            writeSettings(initialSettings);
            return initialSettings;
        }

        const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
        const saved = JSON.parse(raw);

        return mergeSettings(saved);
    } catch (error) {
        console.error('[SETTINGS] Read error:', error.message);
        return mergeSettings();
    }
}

function writeSettings(value) {
    ensureDataDirectory();

    const merged = mergeSettings(value);
    const temporaryFile = `${SETTINGS_FILE}.tmp`;

    fs.writeFileSync(
        temporaryFile,
        JSON.stringify(merged, null, 2),
        'utf8'
    );

    fs.renameSync(temporaryFile, SETTINGS_FILE);

    return merged;
}

module.exports = {
    DEFAULT_SETTINGS,
    readSettings,
    writeSettings,
    SETTINGS_FILE
};
