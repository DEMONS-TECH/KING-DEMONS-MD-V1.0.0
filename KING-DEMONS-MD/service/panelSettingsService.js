
'use strict';

const settingsStore = require('../src/settingsStore');

/* =========================================
   PANEL SETTINGS SERVICE
   KING DEMONS MD V1.0.0
   SETTINGS ARE ISOLATED PER WHATSAPP SESSION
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

function getEnum(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}

function cleanEmojiList(value, fallback = []) {
    if (!Array.isArray(value)) {
        return fallback;
    }

    return value
        .filter(item => typeof item === 'string')
        .map(item => item.trim())
        .filter(Boolean)
        .slice(0, 40);
}

function validateSettings(settings) {
    if (!settings.botName) {
        return 'Bot name is required.';
    }

    if (!settings.prefix) {
        return 'Command prefix is required.';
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

    try {
        const current = settingsStore.readSettings(sessionId);

        const automationInput = isObject(body.automation)
            ? body.automation
            : {};

        const reactionInput = isObject(body.autoReaction)
            ? body.autoReaction
            : {};

        const currentAutomation = current.automation || {};
        const currentReaction = current.autoReaction || {};

        // REMOVE OLD COOLDOWN
        const {
            cooldown: ignoredCooldown,
            ...reactionWithoutCooldown
        } = currentReaction;

        const antiDeleteInput = isObject(automationInput.antiDelete)
            ? automationInput.antiDelete
            : {};

        const antiBotInput = isObject(automationInput.antiBot)
            ? automationInput.antiBot
            : {};

        // FAKE TYPING / FAKE RECORDING
        // ONLY ONE CAN BE ENABLED AT A TIME.

        const fakeTyping = getBoolean(
            automationInput.fakeTyping,
            currentAutomation.fakeTyping
        );

        const fakeRecording = fakeTyping
            ? false
            : getBoolean(
                automationInput.fakeRecording,
                currentAutomation.fakeRecording
            );

        const cleanSettings = {
            ...current,

            // GENERAL CONFIGURATION

            botName: getString(
                body.botName,
                current.botName,
                50
            ),

            location: getString(
                body.location,
                current.location,
                100
            ),

            botOld: getString(
                body.botOld,
                current.botOld,
                20
            ),

            prefix: getString(
                body.prefix,
                current.prefix,
                5
            ),

            language: getEnum(
                body.language,
                ['en', 'fr', 'ht', 'es'],
                current.language
            ),

            mode: getEnum(
                body.mode,
                ['public', 'private', 'admin-group'],
                current.mode
            ),

            // OWNER DATA

            ownerName: current.ownerName,
            ownerNumber: current.ownerNumber,

            // BOT FOOTER

            botFooter: getString(
                body.botFooter,
                current.botFooter,
                100
            ),

            // AUTOMATIC REACTIONS

            autoReaction: {
                ...reactionWithoutCooldown,

                enabled: getBoolean(
                    reactionInput.enabled,
                    currentReaction.enabled
                ),

                mode: getEnum(
                    reactionInput.mode,
                    ['ai', 'custom'],
                    currentReaction.mode === 'random'
                        ? 'custom'
                        : currentReaction.mode || 'ai'
                ),

                statusEmojis: cleanEmojiList(
                    reactionInput.statusEmojis,
                    currentReaction.statusEmojis || []
                ),

                autoEmojis: cleanEmojiList(
                    reactionInput.autoEmojis,
                    currentReaction.autoEmojis || []
                )
            },

            // SYSTEM AUTOMATION

            automation: {
                ...currentAutomation,

                alwaysOnline: getBoolean(
                    automationInput.alwaysOnline,
                    currentAutomation.alwaysOnline
                ),

                // EXCLUSIVE FAKE TYPING
                fakeTyping,

                // EXCLUSIVE FAKE RECORDING
                fakeRecording,

                statusSeen: getBoolean(
                    automationInput.statusSeen,
                    currentAutomation.statusSeen
                ),

                statusReact: getBoolean(
                    automationInput.statusReact,
                    currentAutomation.statusReact
                ),

                statusReply: getBoolean(
                    automationInput.statusReply,
                    currentAutomation.statusReply
                ),

                autoReact: getBoolean(
                    automationInput.autoReact,
                    currentAutomation.autoReact
                ),

                autoRead: getBoolean(
                    automationInput.autoRead,
                    currentAutomation.autoRead
                ),

                autoBlock: getBoolean(
                    automationInput.autoBlock,
                    currentAutomation.autoBlock
                ),

                antiSpam: getBoolean(
                    automationInput.antiSpam,
                    currentAutomation.antiSpam
                ),

                antiLink: getBoolean(
                    automationInput.antiLink,
                    currentAutomation.antiLink
                ),

                antiBug: getBoolean(
                    automationInput.antiBug,
                    currentAutomation.antiBug
                ),

                antiCall: getBoolean(
                    automationInput.antiCall,
                    currentAutomation.antiCall
                ),

                excludedNumbers: getString(
                    automationInput.excludedNumbers,
                    currentAutomation.excludedNumbers || '',
                    2000
                ),

                // ANTI DELETE

                antiDelete: {
                    ...(currentAutomation.antiDelete || {}),

                    enabled: getBoolean(
                        antiDeleteInput.enabled,
                        currentAutomation.antiDelete?.enabled
                    ),

                    mode: getEnum(
                        antiDeleteInput.mode,
                        ['group', 'private', 'all'],
                        currentAutomation.antiDelete?.mode || 'all'
                    ),

                    action: getEnum(
                        antiDeleteInput.action,
                        ['same-chat', 'same-dm'],
                        currentAutomation.antiDelete?.action || 'same-chat'
                    )
                },

                // ANTI BOT

                antiBot: {
                    ...(currentAutomation.antiBot || {}),

                    enabled: getBoolean(
                        antiBotInput.enabled,
                        currentAutomation.antiBot?.enabled
                    ),

                    action: getEnum(
                        antiBotInput.action,
                        ['delete', 'delete-copy'],
                        currentAutomation.antiBot?.action || 'delete'
                    )
                },

                // GROUP MANAGEMENT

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

                // GROUP BIOGRAPHY

                groupBio: getString(
                    automationInput.groupBio,
                    currentAutomation.groupBio || '',
                    10000
                )
            }
        };

        // VALIDATE SETTINGS

        const validationError = validateSettings(cleanSettings);

        if (validationError) {
            return {
                success: false,
                status: 400,
                message: validationError
            };
        }

        // SAVE SETTINGS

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
        console.error(
            '[PANEL SETTINGS SERVICE] Save error:',
            error
        );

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
