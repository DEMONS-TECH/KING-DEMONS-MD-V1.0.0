
'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.resolve(
    process.env.PANEL_DATA_DIR ||
    path.join(__dirname, '../panel/data')
);

const DEFAULT_SETTINGS = {
    botName: 'KING DEMONS MD',
    location: 'Haïti',
    botOld: '999',
    prefix: '.',
    botFooter: 'DEMONS-TECH',
    language: 'ht',
    ownerName: 'true',
    ownerNumber: 'true',
    mode: 'public',

    autoReaction: {
        enabled: false,
        mode: 'ai',
        statusEmojis: [],
        autoEmojis: []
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

function isObject(value) {
    return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value)
    );
}

function normalizeSessionId(sessionId = 'default') {
    const id = String(sessionId).trim();

    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        throw new Error('Session ID pa valab.');
    }

    return id;
}

function getSettingsFile(sessionId = 'default') {
    const id = normalizeSessionId(sessionId);

    return path.join(
        DATA_DIR,
        'sessions',
        id,
        'settings.json'
    );
}

function mergeSettings(saved = {}) {
    const source = isObject(saved) ? saved : {};

    const sourceAutomation = isObject(source.automation)
        ? source.automation
        : {};

    // Fake Typing ak Fake Recording pa ka ON ansanm.
    const fakeTyping = sourceAutomation.fakeTyping === true;

    const fakeRecording = fakeTyping
        ? false
        : sourceAutomation.fakeRecording === true;

    return {
        ...DEFAULT_SETTINGS,
        ...source,

        autoReaction: {
            ...DEFAULT_SETTINGS.autoReaction,
            ...(isObject(source.autoReaction)
                ? source.autoReaction
                : {})
        },

        automation: {
            ...DEFAULT_SETTINGS.automation,
            ...sourceAutomation,

            fakeTyping,
            fakeRecording,

            antiDelete: {
                ...DEFAULT_SETTINGS.automation.antiDelete,
                ...(isObject(sourceAutomation.antiDelete)
                    ? sourceAutomation.antiDelete
                    : {})
            },

            antiBot: {
                ...DEFAULT_SETTINGS.automation.antiBot,
                ...(isObject(sourceAutomation.antiBot)
                    ? sourceAutomation.antiBot
                    : {})
            }
        }
    };
}

function ensureDirectory(sessionId = 'default') {
    const directory = path.dirname(
        getSettingsFile(sessionId)
    );

    fs.mkdirSync(directory, { recursive: true });

    return directory;
}

function readSettings(sessionId = 'default') {
    const id = normalizeSessionId(sessionId);
    const file = getSettingsFile(id);

    try {
        ensureDirectory(id);

        if (!fs.existsSync(file)) {
            return writeSettings(DEFAULT_SETTINGS, id);
        }

        const saved = JSON.parse(
            fs.readFileSync(file, 'utf8')
        );

        return mergeSettings(saved);

    } catch (error) {
        console.error(
            `[SETTINGS] Read error (${id}):`,
            error.message
        );

        return mergeSettings();
    }
}

function writeSettings(value, sessionId = 'default') {
    const id = normalizeSessionId(sessionId);
    const file = getSettingsFile(id);

    ensureDirectory(id);

    const merged = mergeSettings(value);
    const temporaryFile =
        `${file}.${process.pid}.${Date.now()}.tmp`;

    try {
        fs.writeFileSync(
            temporaryFile,
            JSON.stringify(merged, null, 2),
            'utf8'
        );

        fs.renameSync(temporaryFile, file);

        return merged;

    } catch (error) {
        if (fs.existsSync(temporaryFile)) {
            fs.unlinkSync(temporaryFile);
        }

        throw error;
    }
}

function updateSettings(updates, sessionId = 'default') {
    if (!isObject(updates)) {
        throw new Error('Paramèt pou mete ajou yo pa valab.');
    }

    const current = readSettings(sessionId);

    const next = {
        ...current,
        ...updates,

        autoReaction: {
            ...current.autoReaction,
            ...(isObject(updates.autoReaction)
                ? updates.autoReaction
                : {})
        },

        automation: {
            ...current.automation,
            ...(isObject(updates.automation)
                ? updates.automation
                : {}),

            antiDelete: {
                ...current.automation.antiDelete,
                ...(isObject(updates.automation?.antiDelete)
                    ? updates.automation.antiDelete
                    : {})
            },

            antiBot: {
                ...current.automation.antiBot,
                ...(isObject(updates.automation?.antiBot)
                    ? updates.automation.antiBot
                    : {})
            }
        }
    };

    return writeSettings(next, sessionId);
}

function deleteSettings(sessionId = 'default') {
    const file = getSettingsFile(sessionId);

    if (fs.existsSync(file)) {
        fs.unlinkSync(file);
    }

    return true;
}

function createSessionStore(sessionId) {
    const id = normalizeSessionId(sessionId);

    return {
        readSettings: () => readSettings(id),
        writeSettings: value => writeSettings(value, id),
        updateSettings: updates => updateSettings(updates, id),
        deleteSettings: () => deleteSettings(id),
        getSettingsFile: () => getSettingsFile(id)
    };
}

module.exports = {
    DEFAULT_SETTINGS,
    readSettings,
    writeSettings,
    updateSettings,
    deleteSettings,
    getSettingsFile,
    createSessionStore
};
