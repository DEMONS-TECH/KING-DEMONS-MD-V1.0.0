
'use strict';

const settingsStore = require('../src/settingsStore');

/* =========================================
   PANEL SETTINGS SERVICE
   KING DEMONS MD V1.0.0
========================================= */

function isObject(value) {
    return value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value);
}

function getString(value, fallback, maxLength) {
    if (typeof value !== 'string') {
        return fallback;
    }

    return value.trim().slice(0, maxLength);
}

function getBoolean(value, fallback) {
    return typeof value === 'boolean'
        ? value
        : fallback === true;
}

function validateSettings(settings) {
    if (!settings.botName) {
        return 'Bot name is required.';
    }

    if (!settings.prefix) {
        return 'Command prefix is required.';
    }

    if (!settings.ownerName) {
        return 'Owner name is required.';
    }

    if (!/^[0-9]{8,15}$/.test(settings.ownerNumber)) {
        return 'Owner number must contain 8 to 15 digits.';
    }

    if (!['en', 'fr', 'ht', 'es'].includes(settings.language)) {
        return 'Invalid language.';
    }

    if (!['public', 'private', 'admin-group'].includes(settings.mode)) {
        return 'Invalid bot mode.';
    }

    return null;
}

/* =========================================
   READ SETTINGS
========================================= */

function getSettings(sessionId = 'default') {
    return settingsStore.readSettings(sessionId);
}

/* =========================================
   SAVE SETTINGS
========================================= */

function saveSettings(body = {}, sessionId = 'default') {
    if (!isObject(body)) {
        return {
            success: false,
            status: 400,
            message: 'Invalid settings data.'
        };
    }

    const current = settingsStore.readSettings(sessionId);

    const automationInput = isObject(body.automation)
        ? body.automation
        : {};

    const reactionInput = isObject(body.autoReaction)
        ? body.autoReaction
        : {};

    const currentAutomation = current.automation || {};
    const currentReaction = current.autoReaction || {};

    const antiDeleteInput = isObject(automationInput.antiDelete)
        ? automationInput.antiDelete
        : {};

    const antiBotInput = isObject(automationInput.antiBot)
        ? automationInput.antiBot
        : {};

    const cooldown = Number(reactionInput.cooldown);

    const cleanSettings = {
        ...current,

        botName: getString(body.botName, current.botName, 50),
        location: getString(body.location, current.location, 100),
        botOld: getString(body.botOld, current.botOld, 20),
        botFooter: getString(body.botFooter, current.botFooter, 100),
        prefix: getString(body.prefix, current.prefix, 5),
        language: getString(body.language, current.language, 5),
        ownerName: getString(body.ownerName, current.ownerName, 50),
        ownerNumber: getString(body.ownerNumber, current.ownerNumber, 20),
        mode: getString(body.mode, current.mode, 20),

        autoReaction: {
            ...currentReaction,

            enabled: getBoolean(
                reactionInput.enabled,
                currentReaction.enabled
            ),

            mode: ['ai', 'random'].includes(reactionInput.mode)
                ? reactionInput.mode
                : currentReaction.mode || 'ai',

            cooldown: Number.isFinite(cooldown)
                ? Math.min(60000, Math.max(1000, cooldown))
                : currentReaction.cooldown || 3000
        },

        automation: {
            ...currentAutomation,

            alwaysOnline: getBoolean(automationInput.alwaysOnline, currentAutomation.alwaysOnline),
            fakeTyping: getBoolean(automationInput.fakeTyping, currentAutomation.fakeTyping),
            fakeRecording: getBoolean(automationInput.fakeRecording, currentAutomation.fakeRecording),
            statusSeen: getBoolean(automationInput.statusSeen, currentAutomation.statusSeen),
            statusReact: getBoolean(automationInput.statusReact, currentAutomation.statusReact),
            statusReply: getBoolean(automationInput.statusReply, currentAutomation.statusReply),
            autoReact: getBoolean(automationInput.autoReact, currentAutomation.autoReact),
            autoRead: getBoolean(automationInput.autoRead, currentAutomation.autoRead),
            autoBlock: getBoolean(automationInput.autoBlock, currentAutomation.autoBlock),
            antiSpam: getBoolean(automationInput.antiSpam, currentAutomation.antiSpam),
            antiLink: getBoolean(automationInput.antiLink, currentAutomation.antiLink),
            antiBug: getBoolean(automationInput.antiBug, currentAutomation.antiBug),
            antiCall: getBoolean(automationInput.antiCall, currentAutomation.antiCall),

            excludedNumbers: getString(
                automationInput.excludedNumbers,
                currentAutomation.excludedNumbers || '',
                2000
            ),

            antiDelete: {
                ...(currentAutomation.antiDelete || {}),

                enabled: getBoolean(
                    antiDeleteInput.enabled,
                    currentAutomation.antiDelete?.enabled
                ),

                mode: ['inbox', 'group', 'all'].includes(antiDeleteInput.mode)
                    ? antiDeleteInput.mode
                    : currentAutomation.antiDelete?.mode || 'all',

                action: ['same-chat', 'owner'].includes(antiDeleteInput.action)
                    ? antiDeleteInput.action
                    : currentAutomation.antiDelete?.action || 'same-chat'
            },

            antiBot: {
                ...(currentAutomation.antiBot || {}),

                enabled: getBoolean(
                    antiBotInput.enabled,
                    currentAutomation.antiBot?.enabled
                ),

                action: ['delete', 'delete-kick'].includes(antiBotInput.action)
                    ? antiBotInput.action
                    : currentAutomation.antiBot?.action || 'delete'
            },

            groupAdmin: getString(
                automationInput.groupAdmin,
                currentAutomation.groupAdmin || '',
                100
            ),

            groupOpen: getString(
                automationInput.groupOpen,
                currentAutomation.groupOpen || '',
                100
            ),

            groupClose: getString(
                automationInput.groupClose,
                currentAutomation.groupClose || '',
                100
            ),

            groupBio: getString(
                automationInput.groupBio,
                currentAutomation.groupBio || '',
                500
            )
        }
    };

    const validationError = validateSettings(cleanSettings);

    if (validationError) {
        return {
            success: false,
            status: 400,
            message: validationError
        };
    }

    try {
        const savedSettings = settingsStore.writeSettings(
    cleanSettings,
    sessionId
);

        return {
            success: true,
            status: 200,
            message: 'Settings saved successfully.',
            settings: savedSettings
        };

    } catch (error) {
        console.error('[PANEL SETTINGS SERVICE] Save error:', error);

        return {
            success: false,
            status: 500,
            message: 'Unable to save settings.'
        };
    }
}

module.exports = {
    getSettings,
    saveSettings,
    validateSettings
};
