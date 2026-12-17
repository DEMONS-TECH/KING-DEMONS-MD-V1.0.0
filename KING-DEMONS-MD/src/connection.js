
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

const aiService = require('../service/ai');

// WHATSAPP STATUS AI REACTION SERVICE
const AIReactionService =
    require('../service/aiReactionService');

const aiReactionService = new AIReactionService({
    aiService
});

// NORMAL MESSAGE AUTO REACTION SERVICE
const autoReactionService =
    require('../service/autoReactionService');

// STATUS REPLY SERVICE
const StatusReplyService =
    require('../service/statusReplyService');

const statusReplyService = new StatusReplyService({
    aiService
});

// PANEL ACCESS SERVICE
const panelAccessService =
    require('../service/panelAccessService');

let socket = null;
let reconnecting = false;
let pairingRequested = false;

const SESSION_PATH = path.resolve(config.SESSION_PATH);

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

        // CONNECT AI STATUS REACTION SERVICE
        aiReactionService.definirSocket(socket);

        console.log('❤️ AI STATUS REACTION SERVICE CONNECTED');

        // CONNECT NORMAL MESSAGE AUTO REACTION SERVICE
        autoReactionService.setSocket(socket);

        console.log('❤️ AUTO REACTION SERVICE CONNECTED');

        // CONNECT STATUS REPLY SERVICE
        statusReplyService.setSocket(socket);

        console.log('💬 STATUS REPLY SERVICE CONNECTED');

        socket.ev.on('creds.update', saveCreds);

        socket.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect } = update;

            if (connection === 'connecting') {
                console.log('🔄 Connecting to WhatsApp...');
            }

            if (connection === 'open') {
                console.log('✅ KING DEMONS MD CONNECTED!');
                console.log(`👑 Bot: ${config.BOT_NAME}`);

                reconnecting = false;
                pairingRequested = false;

                // CREATE SETTINGS PANEL SESSION
                try {
                    panelAccessService.beginConnectionSession();

                    console.log('🔐 PANEL ACCESS SESSION STARTED');

                } catch (error) {
                    console.error(
                        '❌ PANEL ACCESS SESSION ERROR:',
                        error.message
                    );
                }

                if (
                    settingsStore.readSettings().automation?.alwaysOnline
                ) {
                    socket.sendPresenceUpdate('available')
                        .catch(() => {});
                }
            }

            if (connection === 'close') {
                reconnecting = false;

                // INVALIDATE OLD PANEL SESSION
                try {
                    panelAccessService.invalidateConnectionSession();

                    console.log('🔒 PANEL ACCESS SESSION INVALIDATED');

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

                console.log('⚠️ WhatsApp connection closed.');

                if (shouldReconnect) {
                    console.log('🔄 Reconnecting...');

                    setTimeout(() => {
                        startConnection();
                    }, 5000);

                } else {
                    console.log(
                        '❌ Session logged out. New authentication required.'
                    );
                }
            }

            // PAIRING CODE FOR FIRST CONNECTION
            if (
                !socket.authState.creds.registered &&
                config.OWNER_NUMBER &&
                !pairingRequested
            ) {
                pairingRequested = true;

                try {
                    const phoneNumber =
                        config.OWNER_NUMBER.replace(/\D/g, '');

                    const code =
                        await socket.requestPairingCode(phoneNumber);

                    console.log('================================');
                    console.log('🔐 KING DEMONS PAIRING CODE');
                    console.log(code);
                    console.log('================================');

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
        });

        socket.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify') return;

            for (const message of messages) {
                try {
                    // WHATSAPP STATUS SERVICES
                    if (
                        message?.key?.remoteJid === 'status@broadcast'
                    ) {
                        const automation =
                            settingsStore.readSettings().automation || {};

                        if (automation.statusSeen) {
                            await socket.readMessages([message.key])
                                .catch(() => {});
                        }

                        // EXISTING AI STATUS REACTION
                        aiReactionService.actualiserParametres();

                        if (
                            automation.statusReact ||
                            settingsStore.readSettings().autoReaction?.enabled
                        ) {
                            await aiReactionService.reagirAuStatut(message);
                        }

                        // STATUS REPLY
                        await statusReplyService.replyToStatus(message);

                        continue;
                    }

                    // NORMAL MESSAGE AUTO REACTION
                    await autoReactionService.processMessage(message);

                    // NORMAL MESSAGE HANDLER
                    await messageHandler(socket, message);

                } catch (error) {
                    console.error(
                        '❌ Message Handler Error:',
                        error
                    );
                }
            }
        });

        // ANTI-DELETE: RECOVER DELETED MESSAGES
        socket.ev.on('messages.delete', async event => {
            const keys = Array.isArray(event)
                ? event
                : (event?.keys || []);

            await messageHandler.handleDeletedMessages(
                socket,
                keys
            );
        });

        // ANTI-CALL: REJECT INCOMING WHATSAPP CALLS
        socket.ev.on('call', async calls => {
            const automation =
                settingsStore.readSettings().automation || {};

            if (!automation.antiCall || !Array.isArray(calls)) return;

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
        });

        return socket;

    } catch (error) {
        reconnecting = false;

        // INVALIDATE PANEL SESSION IF CONNECTION STARTUP FAILS
        try {
            panelAccessService.invalidateConnectionSession();
        } catch (_) {}

        console.error('❌ Connection Error:', error);

        setTimeout(() => {
            startConnection();
        }, 5000);
    }
}

async function logoutConnection() {
    if (!socket) {
        throw new Error('WhatsApp pa konekte.');
    }

    const current = socket;

    // INVALIDATE PANEL ACCESS BEFORE LOGOUT
    panelAccessService.invalidateConnectionSession();

    await current.logout();

    if (socket === current) {
        socket = null;
    }

    return true;
}

module.exports = {
    startConnection,
    getSocket: () => socket,
    logoutConnection
};
