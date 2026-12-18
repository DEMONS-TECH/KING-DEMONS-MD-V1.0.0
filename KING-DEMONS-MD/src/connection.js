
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

// AI SERVICE
const aiService = require('../service/ai');

// AI STATUS REACTION
const AIReactionService =
    require('../service/aiReactionService');

const aiReactionService = new AIReactionService({
    aiService
});

// NORMAL MESSAGE AUTO REACTION
const autoReactionService =
    require('../service/autoReactionService');

// AUTOMATION SERVICE
const automationService =
    require('../service/automationService');

// PROTECTION SERVICE
const protectionService =
    require('../service/protectionService');

// STATUS REPLY SERVICE
const StatusReplyService =
    require('../service/statusReplyService');

const statusReplyService = new StatusReplyService({
    aiService
});

// STATUS HANDLER
const statusHandler =
    require('./statusHadler');

// STATUS SAVER
const statusService =
    require('../service/statusService');

// PANEL ACCESS
const panelAccessService =
    require('../service/panelAccessService');

let socket = null;
let reconnecting = false;
let pairingRequested = false;
let activationMessageSent = false;

const SESSION_PATH = path.resolve(config.SESSION_PATH);

// ==========================================
// AUTOMATIC ACTIVATION MESSAGE
// ==========================================

async function sendActivationMessage(sock) {
    if (activationMessageSent) return false;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    if (!ownerNumber) {
        console.error(
            '❌ ACTIVATION MESSAGE: OWNER_NUMBER pa konfigire.'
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
            '👑 ACTIVATION MESSAGE SENT TO BOT OWNER.'
        );

        return true;

    } catch (error) {
        console.error(
            '❌ ACTIVATION MESSAGE ERROR:',
            error.message
        );

        return false;
    }
}

// ==========================================
// START WHATSAPP CONNECTION
// ==========================================

async function startConnection() {
    if (reconnecting) return;

    reconnecting = true;

    try {
        console.log('👑 Starting KING DEMONS MD...');

        const { state, saveCreds } =
            await useMultiFileAuthState(SESSION_PATH);

        const { version } =
            await fetchLatestBaileysVersion();

        socket = makeWASocket({
            version,
            auth: state,
            printQRInTerminal: false,
            browser: ['KING DEMONS MD', 'Chrome', '1.0.0'],
            markOnlineOnConnect: false,
            syncFullHistory: false,
            generateHighQualityLinkPreview: false
        });

        // ==================================
        // CONNECT ALL SERVICES
        // ==================================

        aiReactionService.definirSocket(socket);

        console.log(
            '❤️ AI STATUS REACTION SERVICE CONNECTED'
        );

        autoReactionService.setSocket(socket);

        console.log(
            '❤️ AUTO REACTION SERVICE CONNECTED'
        );

        automationService.setSocket(socket);

        console.log(
            '⚙️ AUTOMATION SERVICE CONNECTED'
        );

        protectionService.setSocket(socket);

        console.log(
            '🛡️ PROTECTION SERVICE CONNECTED'
        );

        statusReplyService.setSocket(socket);

        console.log(
            '💬 STATUS REPLY SERVICE CONNECTED'
        );

        socket.ev.on('creds.update', saveCreds);

        // ==================================
        // CONNECTION EVENTS
        // ==================================

        socket.ev.on(
            'connection.update',
            async (update) => {

                const {
                    connection,
                    lastDisconnect
                } = update;

                if (connection === 'connecting') {
                    console.log(
                        '🔄 Connecting to WhatsApp...'
                    );
                }

                // ==============================
                // CONNECTION SUCCESSFUL
                // ==============================

                if (connection === 'open') {
                    console.log(
                        '✅ KING DEMONS MD CONNECTED!'
                    );

                    console.log(
                        `👑 Bot: ${config.BOT_NAME}`
                    );

                    reconnecting = false;
                    pairingRequested = false;

                    // PANEL SESSION
                    try {
                        panelAccessService.beginConnectionSession();

                        console.log(
                            '🔐 PANEL ACCESS SESSION STARTED'
                        );

                    } catch (error) {
                        console.error(
                            '❌ PANEL ACCESS SESSION ERROR:',
                            error.message
                        );
                    }

                    // AUTOMATIC ACTIVATION MESSAGE
                    await sendActivationMessage(socket);

                    // ALWAYS ONLINE
                    try {
                        const automation =
                            settingsStore.readSettings().automation || {};

                        if (automation.alwaysOnline === true) {
                            await socket.sendPresenceUpdate(
                                'available'
                            );
                        }

                    } catch (error) {
                        console.error(
                            '❌ ALWAYS ONLINE ERROR:',
                            error.message
                        );
                    }
                }

                // ==============================
                // CONNECTION CLOSED
                // ==============================

                if (connection === 'close') {
                    reconnecting = false;

                    try {
                        panelAccessService
                            .invalidateConnectionSession();

                        console.log(
                            '🔒 PANEL ACCESS SESSION INVALIDATED'
                        );

                    } catch (error) {
                        console.error(
                            '❌ PANEL ACCESS INVALIDATION ERROR:',
                            error.message
                        );
                    }

                    const statusCode =
                        lastDisconnect?.error?.output?.statusCode;

                    const shouldReconnect =
                        statusCode !== DisconnectReason.loggedOut;

                    console.log(
                        '⚠️ WhatsApp connection closed.'
                    );

                    if (shouldReconnect) {
                        console.log(
                            '🔄 Reconnecting...'
                        );

                        setTimeout(() => {
                            startConnection();
                        }, 5000);

                    } else {
                        console.log(
                            '❌ Session logged out. New authentication required.'
                        );
                    }
                }

                // ==============================
                // PAIRING CODE
                // ==============================

                if (
                    connection !== 'open' &&
                    !socket.authState.creds.registered &&
                    config.OWNER_NUMBER &&
                    !pairingRequested
                ) {
                    pairingRequested = true;

                    try {
                        const phoneNumber =
                            config.OWNER_NUMBER.replace(/\D/g, '');

                        const code =
                            await socket.requestPairingCode(
                                phoneNumber
                            );

                        console.log(
                            '================================'
                        );

                        console.log(
                            '🔐 KING DEMONS PAIRING CODE'
                        );

                        console.log(code);

                        console.log(
                            '================================'
                        );

                        console.log(
                            'Antre kòd sa a nan WhatsApp ou.'
                        );

                    } catch (error) {
                        pairingRequested = false;

                        console.error(
                            '❌ Pairing Code Error:',
                            error.message
                        );
                    }
                }
            }
        );

        // ==========================================
        // INCOMING WHATSAPP MESSAGES
        // ==========================================

        socket.ev.on(
            'messages.upsert',
            async ({ messages, type }) => {

                if (type !== 'notify') return;

                for (const message of messages) {
                    try {
                        if (!message?.key) continue;

                        // ==============================
                        // WHATSAPP STATUS EVENTS
                        // ==============================

                        if (
                            message.key.remoteJid ===
                            'status@broadcast'
                        ) {
                            const automation =
                                settingsStore.readSettings()
                                    .automation || {};

                            // STATUS HANDLER
                            await statusHandler.handleStatus(
                                socket,
                                message
                            );

                            // SAVE STATUS PHOTO / VIDEO
                            await statusService.captureStatus(
                                message
                            );

                            // STATUS SEEN
                            if (automation.statusSeen === true) {
                                await socket.readMessages([
                                    message.key
                                ]).catch(() => {});
                            }

                            // AI STATUS REACTION
                            aiReactionService.actualiserParametres();

                            if (
                                automation.statusReact === true ||
                                settingsStore.readSettings()
                                    .autoReaction?.enabled === true
                            ) {
                                await aiReactionService
                                    .reagirAuStatut(message);
                            }

                            // STATUS REPLY
                            await statusReplyService.replyToStatus(
                                message
                            );

                            continue;
                        }

                        // ==============================
                        // IGNORE BOT'S OWN MESSAGES
                        // ==============================

                        if (message.key.fromMe) continue;

                        // ==============================
                        // GROUP PROTECTION
                        // ==============================

                        await protectionService.processMessage(
                            message
                        );

                        // ==============================
                        // NORMAL MESSAGE AUTOMATION
                        // ==============================

                        await automationService.processMessage(
                            message,
                            async () => {

                                // AUTO REACTION
                                await autoReactionService
                                    .processMessage(message);

                                // COMMAND HANDLER
                                await messageHandler(
                                    socket,
                                    message
                                );
                            }
                        );

                    } catch (error) {
                        console.error(
                            '❌ Message Handler Error:',
                            error
                        );
                    }
                }
            }
        );

        // ==========================================
        // ANTI-DELETE
        // ==========================================

        socket.ev.on(
            'messages.delete',
            async (event) => {

                try {
                    const keys = Array.isArray(event)
                        ? event
                        : (event?.keys || []);

                    await messageHandler.handleDeletedMessages(
                        socket,
                        keys
                    );

                } catch (error) {
                    console.error(
                        '❌ ANTI-DELETE ERROR:',
                        error
                    );
                }
            }
        );

        // ==========================================
        // ANTI-CALL
        // ==========================================

        socket.ev.on(
            'call',
            async (calls) => {

                try {
                    const automation =
                        settingsStore.readSettings()
                            .automation || {};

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
                            typeof socket.rejectCall === 'function'
                        ) {
                            await socket.rejectCall(
                                call.id,
                                call.from
                            ).catch(() => {});
                        }
                    }

                } catch (error) {
                    console.error(
                        '❌ ANTI-CALL ERROR:',
                        error
                    );
                }
            }
        );

        return socket;

    } catch (error) {
        reconnecting = false;

        try {
            panelAccessService.invalidateConnectionSession();
        } catch (_) {}

        console.error(
            '❌ Connection Error:',
            error
        );

        setTimeout(() => {
            startConnection();
        }, 5000);
    }
}

// ==========================================
// LOGOUT WHATSAPP CONNECTION
// ==========================================

async function logoutConnection() {
    if (!socket) {
        throw new Error(
            'WhatsApp pa konekte.'
        );
    }

    const current = socket;

    try {
        panelAccessService.invalidateConnectionSession();

        await current.logout();

        if (socket === current) {
            socket = null;
        }

        return true;

    } catch (error) {
        console.error(
            '❌ LOGOUT ERROR:',
            error
        );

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
