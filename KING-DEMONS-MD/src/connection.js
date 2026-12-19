
'use strict';

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const path = require('path');
const config = require('../config');
const messageHandler = require('./messageHandler');
const settingsStore = require('./settingsStore');

// AI
const aiService = require('../service/ai');

const AIReactionService =
    require('../service/aiReactionService');

const aiReactionService = new AIReactionService({
    aiService
});

// Services ki ekspòte kòm singleton
const autoReactionService =
    require('../service/autoReactionService');

const automationService =
    require('../service/automationService');

const protectionService =
    require('../service/protectionService');

// Status reply
const StatusReplyService =
    require('../service/statusReplyService');

const statusReplyService = new StatusReplyService({
    aiService
});

// Status
const statusHandler = require('./statusHadler');
const statusService = require('../service/statusService');

// Panel
const panelAccessService =
    require('../service/panelAccessService');

let socket = null;
let starting = false;
let pairingRequested = false;
let activationMessageSent = false;
let reconnectTimer = null;

const SESSION_PATH = path.resolve(config.SESSION_PATH);

// ==========================================
// ACTIVATION MESSAGE
// ==========================================

async function sendActivationMessage(sock) {
    if (activationMessageSent) return false;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    if (!ownerNumber) {
        console.error(
            '[ACTIVATION] OWNER_NUMBER pa konfigire.'
        );
        return false;
    }

    const ownerJid = `${ownerNumber}@s.whatsapp.net`;

    const activationMessage =
`╭━━━━━━━━━━━⟪ 👑 ⟫━━━━━━━━━━━╮
        ⚜️𝐊𝐈𝐍𝐆 𝐃𝐄𝐌𝐎𝐍𝐒 𝐌𝐃 V1.0.0 ⚜️
╰━━━━━━━━━━━⟪ 👹 ⟫━━━━━━━━━━━╯

      ✦ 𝐒𝐘𝐒𝐓𝐄𝐌 𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐈𝐎𝐍 ✦

◈ Your bot is currently being activated.
◈ Please wait approximately 03 minutes
for the activation process to complete.

⏳ ACTIVATION TIME: 03 MINUTES

✧ After activation, use the command:
".alive"

⚠️ ACTIVATION TROUBLESHOOTING
├─ If your bot fails to activate:
├─ Log out of your WhatsApp session.
└─ Re-link your WhatsApp account.

━━━━━━━━━━━〔 ⚙️ 〕━━━━━━━━━━━
𝐒𝐘𝐒𝐓𝐄𝐌 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒

◈ To customize your bot settings, use:
".settings"

◈ WEB PANEL LOGIN
Enter your country code and phone number
without the leading zero.

✧ Example: "509XXXXXXXX"

◈ APPLYING NEW SETTINGS
Please wait approximately 03 minutes
for your new settings to take effect.

━━━━━━━━━━━〔 👑 〕━━━━━━━━━━━

          ⚜️ *BY DEMONS TECH* ⚜️

      👹 THANK YOU FOR CHOOSING US!

╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;

    try {
        await sock.sendMessage(ownerJid, {
            text: activationMessage
        });

        activationMessageSent = true;

        console.log(
            '[ACTIVATION] Message voye bay pwopriyetè a.'
        );

        return true;
    } catch (error) {
        console.error(
            '[ACTIVATION ERROR]',
            error.message
        );

        return false;
    }
}

// ==========================================
// CONNECT SERVICES
// ==========================================

function connectServices(sock) {
    aiReactionService.definirSocket(sock);
    autoReactionService.setSocket(sock);
    automationService.setSocket(sock);
    protectionService.setSocket(sock);
    statusReplyService.setSocket(sock);

    console.log('[SERVICES] Sèvis prensipal yo konekte.');
}

// ==========================================
// START CONNECTION
// ==========================================

async function startConnection() {
    if (starting) {
        console.log('[CONNECTION] Koneksyon deja ap demare.');
        return socket;
    }

    starting = true;

    try {
        console.log('👑 Starting KING DEMONS MD...');

        const { state, saveCreds } =
            await useMultiFileAuthState(SESSION_PATH);

        const { version } =
            await fetchLatestBaileysVersion();

        const sock = makeWASocket({
            version,
            auth: state,
            printQRInTerminal: false,
            browser: ['KING DEMONS MD', 'Chrome', '1.0.0'],
            markOnlineOnConnect: false,
            syncFullHistory: false,
            generateHighQualityLinkPreview: false
        });

        socket = sock;

        connectServices(sock);

        sock.ev.on('creds.update', saveCreds);

        // ==================================
        // CONNECTION UPDATE
        // ==================================

        sock.ev.on('connection.update', async (update) => {
            const {
                connection,
                lastDisconnect
            } = update;

            if (connection === 'connecting') {
                console.log('🔄 Connecting to WhatsApp...');
            }

            // CONNECTION OPEN
            if (connection === 'open') {
                console.log('✅ KING DEMONS MD CONNECTED!');
                console.log(`👑 Bot: ${config.BOT_NAME}`);

                pairingRequested = false;

                try {
                    panelAccessService.beginConnectionSession();
                    console.log('[PANEL] Session started.');
                } catch (error) {
                    console.error(
                        '[PANEL SESSION ERROR]',
                        error.message
                    );
                }

                // Send activation message once per process.
                await sendActivationMessage(sock);

                // ALWAYS ONLINE
                try {
                    const settings = settingsStore.readSettings();
                    const automation = settings.automation || {};

                    if (automation.alwaysOnline === true) {
                        await sock.sendPresenceUpdate('available');
                    }
                } catch (error) {
                    console.error(
                        '[ALWAYS ONLINE ERROR]',
                        error.message
                    );
                }
            }

            // CONNECTION CLOSED
            if (connection === 'close') {
                try {
                    panelAccessService.invalidateConnectionSession();
                } catch (error) {
                    console.error(
                        '[PANEL INVALIDATION ERROR]',
                        error.message
                    );
                }

                const statusCode =
                    lastDisconnect?.error?.output?.statusCode;

                const shouldReconnect =
                    statusCode !== DisconnectReason.loggedOut;

                console.log('⚠️ WhatsApp connection closed.');

                if (socket === sock) {
                    socket = null;
                }

                if (shouldReconnect) {
                    console.log('🔄 Reconnecting in 5 seconds...');

                    if (reconnectTimer) {
                        clearTimeout(reconnectTimer);
                    }

                    reconnectTimer = setTimeout(() => {
                        reconnectTimer = null;
                        startConnection();
                    }, 5000);
                } else {
                    console.log(
                        '❌ Session logged out. New authentication required.'
                    );
                }
            }

            // PAIRING CODE
            // Use state.creds, not sock.authState.creds.
            if (
                connection !== 'open' &&
                state.creds.registered !== true &&
                config.OWNER_NUMBER &&
                !pairingRequested
            ) {
                pairingRequested = true;

                try {
                    const phoneNumber =
                        String(config.OWNER_NUMBER).replace(/\D/g, '');

                    const code = await sock.requestPairingCode(
                        phoneNumber
                    );

                    console.log('================================');
                    console.log('🔐 KING DEMONS PAIRING CODE');
                    console.log(code);
                    console.log('================================');
                    console.log('Antre kòd sa a nan WhatsApp ou.');
                } catch (error) {
                    pairingRequested = false;

                    console.error(
                        '[PAIRING CODE ERROR]',
                        error.message
                    );
                }
            }
        });

        // ==================================
        // INCOMING MESSAGES
        // ==================================

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify') return;

            for (const message of messages) {
                try {
                    if (!message?.key) continue;

                    // WHATSAPP STATUS
                    if (
                        message.key.remoteJid === 'status@broadcast'
                    ) {
                        const settings = settingsStore.readSettings();
                        const automation = settings.automation || {};

                        await statusHandler.handleStatus(
                            sock,
                            message
                        );

                        // Save received status media.
                        await statusService.captureStatus(message);

                        if (automation.statusSeen === true) {
                            await sock.readMessages([
                                message.key
                            ]).catch(() => {});
                        }

                        aiReactionService.actualiserParametres();

                        if (
                            automation.statusReact === true ||
                            settings.autoReaction?.enabled === true
                        ) {
                            await aiReactionService.reagirAuStatut(
                                message
                            );
                        }

                        await statusReplyService.replyToStatus(
                            message
                        );

                        continue;
                    }

                    // Ignore bot's own messages.
                    if (message.key.fromMe) continue;

                    // Protection
                    await protectionService.processMessage(message);

                    // Automation + command handler
                    await automationService.processMessage(
                        message,
                        async () => {
                            await autoReactionService.processMessage(
                                message
                            );

                            await messageHandler(sock, message);
                        }
                    );

                } catch (error) {
                    console.error(
                        '[MESSAGE EVENT ERROR]',
                        error
                    );
                }
            }
        });

        // ==================================
        // ANTI-CALL
        // ==================================

        sock.ev.on('call', async (calls) => {
            try {
                const settings = settingsStore.readSettings();
                const automation = settings.automation || {};

                if (
                    automation.antiCall !== true ||
                    !Array.isArray(calls)
                ) {
                    return;
                }

                for (const call of calls) {
                    if (
                        call?.id &&
                        call?.from &&
                        typeof sock.rejectCall === 'function'
                    ) {
                        await sock.rejectCall(
                            call.id,
                            call.from
                        ).catch(() => {});
                    }
                }
            } catch (error) {
                console.error('[ANTI-CALL ERROR]', error);
            }
        });

        return sock;

    } catch (error) {
        console.error('[CONNECTION START ERROR]', error);

        if (socket) {
            socket = null;
        }

        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
        }

        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            startConnection();
        }, 5000);

        return null;

    } finally {
        starting = false;
    }
}

// ==========================================
// LOGOUT
// ==========================================

async function logoutConnection() {
    if (!socket) {
        throw new Error('WhatsApp pa konekte.');
    }

    const currentSocket = socket;

    try {
        panelAccessService.invalidateConnectionSession();

        await currentSocket.logout();

        if (socket === currentSocket) {
            socket = null;
        }

        return true;
    } catch (error) {
        console.error('[LOGOUT ERROR]', error);
        throw error;
    }
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    startConnection,
    getSocket: () => socket,
    logoutConnection
};
