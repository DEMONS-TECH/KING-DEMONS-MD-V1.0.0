
'use strict';

const fs = require('fs');
const path = require('path');

const settingsStore = require('../src/settingsStore');
const config = require('../src/config');
const panelAccessService = require('./panelAccessService');

const LOGO_PATH = path.resolve(__dirname, '../assets/logo.png');

function getAutomationStatus(value) {
    // Sipòte ni true/false ni { enabled: true/false }.
    if (value && typeof value === 'object') {
        return value.enabled === true ? 'ON' : 'OFF';
    }

    return value === true ? 'ON' : 'OFF';
}

function getPhoneNumber(jid) {
    if (!jid) return 'Pa disponib';

    return jid.split('@')[0].split(':')[0];
}

function getPanelUrl() {
    let baseUrl = process.env.PANEL_URL;

    // Railway ka bay domèn piblik la otomatikman.
    if (!baseUrl && process.env.RAILWAY_PUBLIC_DOMAIN) {
        baseUrl = `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
    }

    if (!baseUrl) {
        return 'URL RAILWAY POKO KONFIGIRE';
    }

    baseUrl = baseUrl.trim().replace(/\/+$/, '');

    // Evite ajoute /settings de fwa.
    if (baseUrl.endsWith('/settings')) {
        return baseUrl;
    }

    return `${baseUrl}/settings`;
}

function buildSettingsMessage(settings, userName, userNumber) {
    const automation = settings.automation || {};

    return `╔═══『 👹 』════════════╗
KING DEMONS
⚜️ PANEL SETTINGS ⚜️
╚════════════『 👹 』═══╝

      👤 *USER INFORMATION*

◈ USER NAME       : ${userName}
◈ NUMBER USER     : ${userNumber}
◈ BOT LOCATION    : ${settings.location || 'Haïti'}
◈ BOT PREFIX      : ${settings.prefix || '.'}
◈ BOT MODE        : ${settings.mode || 'public'}
◈ BOT LANGUAGE    : ${settings.language || 'ht'}
◈ BOT ÂGE         : ${settings.botOld || 'Pa disponib'}

━━━━━━━━━━━━━━━━━━━━━━

  ⚡ *SYSTEM AUTOMATION* ⚡

🟢 Always online       : ${getAutomationStatus(automation.alwaysOnline)}
✍️ Fake typing         : ${getAutomationStatus(automation.fakeTyping)}
🎤 Fake recording      : ${getAutomationStatus(automation.fakeRecording)}
👁️ Status seen         : ${getAutomationStatus(automation.statusSeen)}
💖 Status react        : ${getAutomationStatus(automation.statusReact)}
💌 Status Reply        : ${getAutomationStatus(automation.statusReply)}
⚡ Auto Réact           : ${getAutomationStatus(automation.autoReact)}
📖 Auto reed            : ${getAutomationStatus(automation.autoRead)}
🚷 Auto block           : ${getAutomationStatus(automation.autoBlock)}
🚫 Anti spam            : ${getAutomationStatus(automation.antiSpam)}
🔗 Anti link            : ${getAutomationStatus(automation.antiLink)}
👹 Anti bug             : ${getAutomationStatus(automation.antiBug)}
📵 Anti call            : ${getAutomationStatus(automation.antiCall)}
🗑️ Anti delete          : ${getAutomationStatus(automation.antiDelete)}
👾 Anti bot             : ${getAutomationStatus(automation.antiBot)}

╭━━━━━━━━━━━━━━━━━━━━━━╮
   👑 POWERED BY KING DEMONS ⚡
╰━━━━━━━━━━━━━━━━━━━━━━╯`;
}

function buildLoginMessage(ownerNumber, accessCode, panelUrl) {
    return `╔═══『 🔐 』════════════╗
       *KING DEMONS LOGIN*
╚════════════『 🔐 』═══╝

       ✨ *Owner Number*
       ╰───➤ ${ownerNumber}

       🔑 *Password*
       ╰───➤ ${accessCode}

       🌐 *Web Settings*
       ╰───➤ ${king-demons-md-v1.up.railway.app/settings}

╭━━━━━━━━━━━━━━━━━━━━━━╮
   👹 *KEEP SAFE & DON'T SHARE* 👹
╰━━━━━━━━━━━━━━━━━━━━━━╯

          ⚡ *BY DEMONS TECH* ⚡`;
}

async function sendSettings(context) {
    const { sock, jid, sender, pushName, isGroup } = context;

    if (isGroup) {
        await sock.sendMessage(jid, {
            text: '🔒 Pou sekirite, voye kòmand .settings la nan prive bot la.'
        });
        return;
    }

    const settings = settingsStore.readSettings();
    const userName = pushName || 'User';
    const userNumber = getPhoneNumber(sender);

    // Premye mesaj: logo ak enfòmasyon paramèt yo.
    const settingsMessage = buildSettingsMessage(
        settings,
        userName,
        userNumber
    );

    if (fs.existsSync(LOGO_PATH)) {
        await sock.sendMessage(jid, {
            image: fs.readFileSync(LOGO_PATH),
            caption: settingsMessage
        });
    } else {
        console.warn('[SETTINGS SERVICE] assets/logo.png pa jwenn.');

        await sock.sendMessage(jid, {
            text: settingsMessage
        });
    }

    // Jenere kòd aksè a avèk sèvis ki deja nan pwojè a.
    const access = panelAccessService.createAccessCode(sender);

    const ownerNumber =
        settings.ownerNumber ||
        config.OWNER_NUMBER ||
        'Pa konfigire';

    const panelUrl = getPanelUrl();

    // Dezyèm mesaj: enfòmasyon koneksyon ak bouton COPY CODE.
    const loginMessage = buildLoginMessage(
        ownerNumber,
        access.code,
        panelUrl
    );

    await sock.sendMessage(jid, {
        text: loginMessage,
        interactiveButtons: [
            {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: 'COPY CODE',
                    copy_code: access.code
                })
            }
        ]
    });

    // Twazyèm mesaj: eksplikasyon pou itilizatè a.
    const instructionMessage =
`To change your bot's settings, please click on the web link in the message above and go to the web page.

Use the ownerNumber and password provided in the message above to change your settings.

After submitting the settings on the web, your bot will be updated with the new settings within three minutes. ✅`;

    await sock.sendMessage(jid, {
        text: instructionMessage
    });
}

module.exports = {
    sendSettings,
    getPanelUrl,
    buildSettingsMessage,
    buildLoginMessage
};
