
'use strict';

const config = require('../src/config');
const settingsStore = require('../src/settingsStore');

/* =========================================
   KING DEMONS MD - DYNAMIC MENU
   Automatically loads registered commands
========================================= */

// Commands that should not appear in the menu.
const HIDDEN_COMMANDS = new Set([
    'prefix'
]);

// Menu category names and icons.
const CATEGORY_CONFIG = {
    general: {
        title: 'GENERAL',
        icon: '🛠️'
    },
    group: {
        title: 'GROUP',
        icon: '👥'
    },
    'profile & status': {
        title: 'PROFILE & STATUS',
        icon: '🖼️'
    },
    profile: {
        title: 'PROFILE',
        icon: '👤'
    },
    status: {
        title: 'PROFILE & STATUS',
        icon: '🖼️'
    },
    ai: {
        title: 'ARTIFICIAL INTELLIGENCE',
        icon: '🤖'
    },
    artificialintelligence: {
        title: 'ARTIFICIAL INTELLIGENCE',
        icon: '🤖'
    },
    media: {
        title: 'STICKER & MEDIA',
        icon: '🎨'
    },
    sticker: {
        title: 'STICKER & MEDIA',
        icon: '🎨'
    },
    audio: {
        title: 'AUDIO & VOICE',
        icon: '🎙️'
    },
    voice: {
        title: 'AUDIO & VOICE',
        icon: '🎙️'
    },
    music: {
        title: 'MUSIC & VIDEO',
        icon: '🎵'
    },
    video: {
        title: 'MUSIC & VIDEO',
        icon: '🎵'
    },
    sports: {
        title: 'SPORTS',
        icon: '⚽'
    },
    tools: {
        title: 'TOOLS',
        icon: '🌍'
    },
    settings: {
        title: 'SETTINGS',
        icon: '⚙️'
    },
    automation: {
        title: 'AUTOMATION',
        icon: '🔄'
    },
    referral: {
        title: 'REFERRAL SYSTEM',
        icon: '🎁'
    },
    owner: {
        title: 'OWNER',
        icon: '👑'
    },
    other: {
        title: 'OTHER COMMANDS',
        icon: '📌'
    }
};

// Categories order in the menu.
const CATEGORY_ORDER = [
    'general',
    'group',
    'profile & status',
    'profile',
    'ai',
    'media',
    'sticker',
    'audio',
    'voice',
    'music',
    'video',
    'sports',
    'tools',
    'settings',
    'automation',
    'referral',
    'owner',
    'other'
];

// Normalize category names.
function normalizeCategory(category) {
    if (!category || typeof category !== 'string') {
        return 'other';
    }

    const normalized = category
        .trim()
        .toLowerCase()
        .replace(/[-_]+/g, ' ');

    return normalized || 'other';
}

// Read current bot settings.
function getBotSettings() {
    try {
        return settingsStore.readSettings() || {};
    } catch (error) {
        console.error('[MENU SETTINGS ERROR]', error);
        return {};
    }
}

// Automatically retrieve registered commands.
function getRegisteredCommands() {
    try {
        // Lazy loading prevents a circular dependency
        // while commands/index.js is loading menu.js.
        const commandLoader = require('./index');

        if (typeof commandLoader.getCommands !== 'function') {
            return [];
        }

        return commandLoader.getCommands()
            .filter(command =>
                command &&
                typeof command.name === 'string' &&
                typeof command.execute === 'function'
            )
            .filter(command =>
                !HIDDEN_COMMANDS.has(command.name.toLowerCase())
            );

    } catch (error) {
        console.error('[MENU COMMAND LOADER ERROR]', error);
        return [];
    }
}

// Organize commands by category.
function organizeCommands(commands) {
    const categories = new Map();

    for (const command of commands) {
        const category = normalizeCategory(command.category);

        if (!categories.has(category)) {
            categories.set(category, []);
        }

        categories.get(category).push(command);
    }

    for (const commandList of categories.values()) {
        commandList.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }

    return categories;
}

// Generate menu sections automatically.
function buildMenuSections(categories, prefix) {
    const sections = [];

    const orderedCategories = [
        ...CATEGORY_ORDER,
        ...Array.from(categories.keys())
            .filter(category =>
                !CATEGORY_ORDER.includes(category)
            )
            .sort()
    ];

    for (const category of orderedCategories) {
        const commands = categories.get(category);

        if (!commands || commands.length === 0) {
            continue;
        }

        const categoryInfo =
            CATEGORY_CONFIG[category] ||
            CATEGORY_CONFIG.other;

        const commandLines = commands.map(command =>
            `┃ ${prefix}${command.name}`
        );

        sections.push(
            [
                `╭━━━〔 ${categoryInfo.icon} ${categoryInfo.title} 〕`,
                ...commandLines,
                '╰━━━━━━━━━━━━━━━━━━'
            ].join('\n')
        );
    }

    return sections.join('\n\n');
}

// Main menu command.
async function menuCommand(context) {
    const { sock, jid, pushName, prefix } = context;

    try {
        const settings = getBotSettings();

        const botName =
            settings.botName ||
            config.BOT_NAME ||
            'KING DEMONS MD';

        const version =
            config.BOT_VERSION ||
            '1.0.0';

        const ownerName =
            settings.ownerName ||
            config.OWNER_NAME ||
            'DEMONS-TECH';

        const commandPrefix =
            prefix ||
            settings.prefix ||
            config.PREFIX ||
            '.';

        // Load all commands automatically.
        const commands = getRegisteredCommands();

        const categories = organizeCommands(commands);

        const menuSections = buildMenuSections(
            categories,
            commandPrefix
        );

        const menu = `
╭━━━━━━━━━━━━━━━━━━━━╮
       👑 *${botName}*
           *V${version}*
╰━━━━━━━━━━━━━━━━━━━━╯

👋 Bonjou ${pushName || 'Itilizatè'}!

🤖 Mwen se ${botName},
yon WhatsApp Multi-Functional Bot.

👨‍💻 Developer: ${ownerName}
⚙️ Prefix: ${commandPrefix}
📡 Status: ONLINE

━━━━━━━━━━━━━━━━━━━━
          📚 *MAIN MENU*
━━━━━━━━━━━━━━━━━━━━

${menuSections || '❌ Pa gen kòmand ki disponib.'}

━━━━━━━━━━━━━━━━━━━━
👑 *${botName} V${version}*
⚡ Developed by ${ownerName}
🚀 Powered by DEMONS-TECH
━━━━━━━━━━━━━━━━━━━━
`;

        await sock.sendMessage(jid, {
            text: menu
        });

    } catch (error) {
        console.error('[MENU ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab montre meni an kounye a.'
        });
    }
}

module.exports = {
    name: 'menu',
    aliases: ['helpall', 'commands'],
    description: 'Montre meni dinamik tout kòmand bot la',
    category: 'General',
    execute: menuCommand
};
