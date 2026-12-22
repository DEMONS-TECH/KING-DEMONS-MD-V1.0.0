
'use strict';

const {
    default: makeWASocket,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const config = require('../config');
const sessionManager = require('./sessionManager');
const settingsStore = require('./settingsStore');
const messageHandler = require('./messageHandler');

const aiService = require('../service/ai');

const AIReactionService = require('../service/aiReactionService');
const AutoReactionService = require('../service/autoReactionService');
const AutomationService = require('../service/automationService');
const ProtectionService = require('../service/protectionService');
const StatusReplyService = require('../service/statusReplyService');

const statusHandler = require('./statusHadler');
const statusService = require('../service/statusService');

const panelAccessService =
    require('../service/panelAccessService');

const sessions = new Map();

function normalizeNumber(number) {
    return String(number || '').replace(/\D/g, '');
}

// 👑 KING DEMONS MD - ALWAYS ONLINE SYSTEM

function startAlwaysOnline(sock, session) {
    if (session.presenceTimer) {
        clearInterval(session.presenceTimer);
    }

    const sendOnlinePresence = async () => {
        try {
            const settings = settingsStore.readSettings(session.id);
            const automation = settings.automation || {};

            if (automation.alwaysOnline !== true) return;
            if (!session.connected) return;

            await sock.sendPresenceUpdate('available');

            console.log(
                `[${session.id}] ALWAYS ONLINE: ACTIVE`
            );
        } catch (error) {
            console.error(
                `[${session.id}] ALWAYS ONLINE ERROR:`,
                error.message
            );
        }
    };

    sendOnlinePresence();

    session.presenceTimer = setInterval(
        sendOnlinePresence,
        45000
    );

    if (session.presenceTimer.unref) {
        session.presenceTimer.unref();
    }
}

function stopAlwaysOnline(session) {
    if (session.presenceTimer) {
        clearInterval(session.presenceTimer);
        session.presenceTimer = null;
    }
}

function createServices(sessionId, sock) {
    const autoReactionService =
        AutoReactionService.createInstance(sessionId);

    const automationService =
        AutomationService.createInstance(sessionId);

    const protectionService =
        ProtectionService.createInstance(sessionId);

    const aiReactionService =
        new AIReactionService({ aiService });

    const statusReplyService =
        new StatusReplyService({ aiService });

    autoReactionService.setSocket(sock);
    automationService.setSocket(sock);
    protectionService.setSocket(sock);
    aiReactionService.definirSocket(sock);
    statusReplyService.setSocket(sock);

    return {
        autoReactionService,
        automationService,
        protectionService,
        aiReactionService,
        statusReplyService
    };
}

async function sendActivationMessage(sock, phoneNumber) {
    const number = normalizeNumber(phoneNumber);

    if (!number) return false;

    const text =
`╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
       👑 KING DEMONS MD
          VERSION 1.0.0
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

🔥 SYSTEM CONNECTION SUCCESSFUL

Welcome to the official KING DEMONS MD
WhatsApp Automation System.

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ 👑 BOT INFORMATION
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ 🤖 Bot: KING DEMONS MD
┃ ⚙️ Version: 1.0.0
┃ 👨‍💻 Developer: DEMONS-TECH
┃ 🟢 Status: ALWAYS ONLINE
┃ 🔗 Connection: SUCCESSFUL
┃ 🛡️ Security: ENABLED
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ 🚀 QUICK ACCESS
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ 📌 .alive - Check bot status
┃ ⚙️ .settings - Bot settings
┃ 📖 .menu - All commands
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

✨ Your WhatsApp assistant is ready!

👹 POWERED BY DEMONS-TECH
       © 2026 KING DEMONS MD`;

    try {
        const fs = require('fs');
        const path = require('path');

        const logoPath = path.join(
            __dirname,
            '../assets/logo.png'
        );

        if (!fs.existsSync(logoPath)) {
            throw new Error('Bot logo not found: ' + logoPath);
        }

        const logo = fs.readFileSync(logoPath);

        await sock.sendMessage(
            `${number}@s.whatsapp.net`,
            {
                image: logo,
                caption: text
            }
        );

        return true;

    } catch (error) {
        console.error(
            '[ACTIVATION MESSAGE ERROR]',
            error.message
        );

        return false;
    }
}

async function startConnection(sessionId, phoneNumber) {
    const number = normalizeNumber(phoneNumber || sessionId);

    if (!number || number.length < 8 || number.length > 15) {
        throw new Error('Nimewo WhatsApp la pa valab.');
    }

    const id = normalizeNumber(sessionId || number);

    if (!id) {
        throw new Error('ID sesyon an pa valab.');
    }

    const existing = sessions.get(id);

    if (existing?.starting) {
        return existing.sock || null;
    }

    if (existing?.sock && existing.connected) {
        return existing.sock;
    }

    if (existing?.reconnectTimer) {
        clearTimeout(existing.reconnectTimer);
    }

    const session = {
        id,
        phoneNumber: number,
        sock: null,
        starting: true,
        connected: false,
        panelAccessToken: null,
        pairingRequested: false,
        pairingCode: null,
        pairingExpiresAt: 0,
        reconnectTimer: null,
        services: null,
        stopped: false,
        presenceTimer: null
    };

    sessions.set(id, session);

    try {
        const storedSession =
            await sessionManager.loadSession(id);

        const { state, saveCreds } = storedSession;

        const { version } =
            await fetchLatestBaileysVersion();

        const sock = makeWASocket({
            version,
            auth: state,
            printQRInTerminal: false,
            browser: ['KING DEMONS MD', 'Chrome', '1.0.0'],
            markOnlineOnConnect: true,
            syncFullHistory: false,
            generateHighQualityLinkPreview: false
        });

        session.sock = sock;
        session.services = createServices(id, sock);

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('connection.update', async (update) => {
            const {
                connection,
                lastDisconnect
            } = update;

            if (connection === 'connecting') {
                console.log(`[${id}] Connecting...`);
            }

            if (connection === 'open') {
                session.connected = true;

                if (!session.panelAccessToken) {
                    session.panelAccessToken =
                        panelAccessService.beginConnectionSession(id);
                }

                startAlwaysOnline(sock, session);
                session.starting = false;
                session.pairingRequested = false;
                session.pairingCode = null;

                console.log(`[${id}] WhatsApp connected!`);

                await sendActivationMessage(sock, number);

                try {
                    const settings = settingsStore.readSettings(id);
                    const automation = settings.automation || {};

                    if (automation.alwaysOnline === true) {
                        await sock.sendPresenceUpdate('available');
                    }
                } catch (error) {
                    console.error(
                        `[${id}] PRESENCE ERROR:`,
                        error.message
                    );
                }
            }

            if (connection === 'close') {
                session.connected = false;
                stopAlwaysOnline(session);
                session.starting = false;

                const statusCode =
                    lastDisconnect?.error?.output?.statusCode;

                const shouldReconnect =
                    statusCode !== DisconnectReason.loggedOut;

                console.log(`[${id}] Connection closed.`);

                if (session.stopped) return;

                if (shouldReconnect) {
                    if (session.reconnectTimer) {
                        clearTimeout(session.reconnectTimer);
                    }

                    session.reconnectTimer = setTimeout(() => {
                        session.reconnectTimer = null;

                        startConnection(id, number).catch(error => {
                            console.error(
                                `[${id}] RECONNECT ERROR:`,
                                error.message
                            );
                        });
                    }, 5000);
                } else {
                    panelAccessService.invalidateConnectionSession(id);

                    sessions.delete(id);
                    sessionManager.removeSession(id);

                    console.log(`[${id}] Session logged out.`);
                }
            }

            if (
                connection !== 'open' &&
                state.creds.registered !== true &&
                !session.pairingRequested
            ) {
                session.pairingRequested = true;

                try {
                    const code =
                        await sock.requestPairingCode(number);

                    console.log('================================');
                    console.log(`PAIRING CODE - ${id}`);
                    console.log(code);
                    console.log('================================');

                    session.pairingCode = code;
                    session.pairingExpiresAt =
                        Date.now() + 20000;

                    setTimeout(() => {
                        if (
                            session.pairingCode === code &&
                            Date.now() >= session.pairingExpiresAt
                        ) {
                            session.pairingCode = null;

                            console.log(
                                `[${id}] Pairing display expired.`
                            );
                        }
                    }, 20000);

                } catch (error) {
                    session.pairingRequested = false;

                    console.error(
                        `[${id}] PAIRING ERROR:`,
                        error.message
                    );
                }
            }
        });

        // ==========================================
        // MESSAGE EVENT HANDLER
        // ==========================================

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            console.log(
                `[${id}] MESSAGE EVENT: ${type} | COUNT: ${messages.length}`
            );

            console.log('🔥 MESSAGE EVENT DETECTED');
            console.log('📩 TYPE:', type);
            console.log('📦 MESSAGES:', messages?.length);

            for (const msg of messages || []) {
                console.log('👤 FROM:', msg.key?.remoteJid);
                console.log('💬 MESSAGE:', JSON.stringify(msg.message));
            }

            if (type !== 'notify') return;

            const services = session.services;

            for (const message of messages || []) {
                try {
                    if (!message?.key) continue;

                    if (message.key.remoteJid === 'status@broadcast') {
                        const settings = settingsStore.readSettings(id);
                        const automation = settings.automation || {};

                        await statusHandler.handleStatus(sock, message);
                        await statusService.captureStatus(message);

                        if (automation.statusSeen === true) {
                            await sock.readMessages([message.key]).catch(() => {});
                        }

                        services.aiReactionService.actualiserParametres();

                        if (
                            automation.statusReact === true ||
                            settings.autoReaction?.enabled === true
                        ) {
                            await services.aiReactionService.reagirAuStatut(message);
                        }

                        await services.statusReplyService.replyToStatus(message);
                        continue;
                    }

                    if (message.key.fromMe) continue;

                    // ==========================================
                    // PROTECTION SERVICE
                    // Must never block commands
                    // ==========================================

                    try {
                        await services.protectionService.processMessage(message);
                    } catch (error) {
                        console.error(
                            `[${id}] PROTECTION SERVICE ERROR:`,
                            error.message
                        );
                    }

                    // ==========================================
                    // COMMAND HANDLER
                    // Always execute even if automation fails
                    // ==========================================

                    let handlerExecuted = false;

                    const executeMessageHandler = async () => {
                        if (handlerExecuted) return;

                        handlerExecuted = true;

                        // AUTO REACTION - Isolated
                        try {
                            await services.autoReactionService.processMessage(message);
                        } catch (error) {
                            console.error(
                                `[${id}] AUTO REACTION ERROR:`,
                                error.message
                            );
                        }

                        // MAIN COMMAND HANDLER
                        await messageHandler(sock, message, id);
                    };

                    // AUTOMATION SERVICE
                    try {
                        await services.automationService.processMessage(
                            message,
                            executeMessageHandler
                        );
                    } catch (error) {
                        console.error(
                            `[${id}] AUTOMATION SERVICE ERROR:`,
                            error.message
                        );

                        if (!handlerExecuted) {
                            await executeMessageHandler();
                        }
                    }

                } catch (error) {
                    console.error(
                        `[${id}] MESSAGE ERROR:`,
                        error
                    );
                }
            }
        });

        // ==========================================
        // ANTI-CALL SYSTEM
        // ==========================================

        sock.ev.on('call', async (calls) => {
            try {
                const settings = settingsStore.readSettings(id);
                const automation = settings.automation || {};

                if (
                    automation.antiCall !== true ||
                    !Array.isArray(calls)
                ) {
                    return;
                }

                for (const call of calls) {
                    if (call?.id && call?.from) {
                        await sock.rejectCall(
                            call.id,
                            call.from
                        ).catch(() => {});
                    }
                }
            } catch (error) {
                console.error(`[${id}] ANTI-CALL ERROR:`, error);
            }
        });

        session.starting = false;
        return sock;

    } catch (error) {
        session.starting = false;

        console.error(
            `[${id}] CONNECTION START ERROR:`,
            error
        );

        throw error;
    }
}

// ==========================================
// RESTORE SAVED WHATSAPP SESSIONS
// ==========================================

async function restoreSessions() {
    console.log('[SESSION] Restoring saved WhatsApp sessions...');

    await sessionManager.initialize();

    const sessionIds =
        await sessionManager.loadAllSessions();

    let restored = 0;

    for (const id of sessionIds) {
        try {
            await startConnection(id, id);
            restored++;

            console.log(`[SESSION] Restore started: ${id}`);

            await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
            console.error(
                `[SESSION] Restore failed: ${id}`,
                error.message
            );
        }
    }

    console.log(
        `[SESSION] ${restored} saved session(s) restored.`
    );

    return restored;
}

function getSocket(sessionId) {
    const id = normalizeNumber(sessionId);
    return sessions.get(id)?.sock || null;
}

function getPairingCode(sessionId) {
    const id = normalizeNumber(sessionId);
    const session = sessions.get(id);

    if (!session) return null;

    if (
        !session.pairingCode ||
        Date.now() >= session.pairingExpiresAt
    ) {
        return null;
    }

    return session.pairingCode;
}

async function logoutConnection(sessionId) {
    const id = normalizeNumber(sessionId);
    const session = sessions.get(id);

    if (!session?.sock) {
        throw new Error('Sesyon WhatsApp sa a pa konekte.');
    }

    session.stopped = true;

    if (session.reconnectTimer) {
        clearTimeout(session.reconnectTimer);
    }

    stopAlwaysOnline(session);

    try {
        await session.sock.logout();
    } finally {
        panelAccessService.invalidateConnectionSession(id);

        sessions.delete(id);
        sessionManager.removeSession(id);
    }

    return true;
}

function getAllSessions() {
    return Array.from(sessions.values()).map(session => ({
        id: session.id,
        phoneNumber: session.phoneNumber,
        connected: session.connected,
        pairingCode: getPairingCode(session.id)
    }));
}

module.exports = {
    startConnection,
    restoreSessions,
    getSocket,
    getPairingCode,
    getAllSessions,
    logoutConnection
};
