
'use strict';

const {
    default: makeWASocket,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const config = require('../config');
const sessionManager = require('./sessionManager');

const CHANNEL_ID = '0029VbFQh0sGzzKJdqkVxk2O';

const settingsStore = require('./settingsStore');
const messageHandler = require('./messageHandler');


const aiService = require('../service/ai');

const AIReactionService = require('../service/aiReactionService');
const AutoReactionService = require('../service/autoReactionService');
const AutomationService = require('../service/automationService');
const ProtectionService = require('../service/protectionService');
const StatusReplyService = require('../service/statusReplyService');
const GroupBioModerationService =
    require('../service/groupBioModerationService');

const statusHandler = require('./statusHadler');
const statusService = require('../service/statusService');

const panelAccessService =
    require('../service/panelAccessService');

const sessions = new Map();

function normalizeNumber(number) {
    return String(number || '').replace(/\D/g, '');
}

// ==========================================
// 👑 KING DEMONS MD - ALWAYS ONLINE SYSTEM
// ==========================================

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

// ==========================================
// SERVICES
// ==========================================

function createServices(sessionId, sock) {
    const autoReactionService =
        AutoReactionService.createInstance(sessionId);

    const automationService =
        AutomationService.createInstance(sessionId);

    const protectionService =
        ProtectionService.createInstance(sessionId);

    // Chak sesyon gen pwòp paramèt reyaksyon status li.
    const aiReactionService =
        new AIReactionService({
            aiService,
            sessionId
        });

    const statusReplyService =
        new StatusReplyService({
            aiService,
            sessionId
        });

    const groupBioModerationService =
        GroupBioModerationService.createInstance(sessionId);

    autoReactionService.setSocket(sock);
    automationService.setSocket(sock);
    protectionService.setSocket(sock);

    aiReactionService.definirSocket(sock);
    statusReplyService.setSocket(sock);

    groupBioModerationService.setSocket(sock);

    return {
        autoReactionService,
        automationService,
        protectionService,
        aiReactionService,
        statusReplyService,
        groupBioModerationService
    };
}

// ==========================================
// ACTIVATION MESSAGE
// ==========================================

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

// ==========================================
// CONNECTION SYSTEM
// ==========================================

async function startConnection(sessionId, phoneNumber) {
    const number = normalizeNumber(phoneNumber || sessionId);

    console.log('[PAIRING DEBUG] Original:', phoneNumber);
    console.log('[PAIRING DEBUG] Normalized:', number);
    console.log('[PAIRING DEBUG] Length:', number.length);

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
        paused: existing?.paused === true,
        panelAccessToken: null,
        pairingRequested: false,
        pairingCode: null,
        pairingExpiresAt: 0,
        pairingTimer: null,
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

        // ==========================================
        // CONNECTION UPDATE
        // ==========================================

        sock.ev.on('connection.update', async (update) => {
            const {
                connection,
                lastDisconnect
            } = update;

            if (session.stopped || sessions.get(id) !== session) {
                return;
            }

            if (connection === 'connecting') {
                console.log(`[${id}] Connecting...`);
            }

            // ======================================
            // PAIRING CODE SYSTEM
            // ======================================

            if (
                connection === 'connecting' &&
                state.creds.registered !== true &&
                !session.pairingRequested
            ) {
                session.pairingRequested = true;

                console.log(
                    `[${id}] Preparing WhatsApp Pairing Code...`
                );

                try {
                    await new Promise(resolve =>
                        setTimeout(resolve, 2000)
                    );

                    if (
                        session.stopped ||
                        sessions.get(id) !== session ||
                        session.sock !== sock ||
                        session.connected ||
                        state.creds.registered === true
                    ) {
                        return;
                    }

                    console.log(
                        `[${id}] Requesting WhatsApp Pairing Code...`
                    );

                    const code =
                        await sock.requestPairingCode(number);

                    if (
                        session.stopped ||
                        sessions.get(id) !== session ||
                        session.sock !== sock
                    ) {
                        return;
                    }

                    if (!code) {
                        throw new Error(
                            'WhatsApp did not return a pairing code.'
                        );
                    }

                    console.log('================================');
                    console.log(`👑 KING DEMONS MD`);
                    console.log(`PAIRING CODE - ${id}`);
                    console.log(code);
                    console.log('================================');

                    session.pairingCode = code;
                    session.pairingExpiresAt =
                        Date.now() + 60000;

                    if (session.pairingTimer) {
                        clearTimeout(session.pairingTimer);
                    }

                    session.pairingTimer = setTimeout(() => {
                        if (session.pairingCode === code) {
                            session.pairingCode = null;
                            session.pairingExpiresAt = 0;

                            console.log(
                                `[${id}] Pairing code display expired.`
                            );
                        }
                    }, 60000);

                    if (session.pairingTimer.unref) {
                        session.pairingTimer.unref();
                    }

                } catch (error) {
                    console.error(
                        `[${id}] PAIRING ERROR:`,
                        error.message
                    );

                    session.pairingCode = null;
                    session.pairingExpiresAt = 0;

                    console.log(
                        `[${id}] Pairing request stopped. Manual retry required.`
                    );
                }
            }

            // ======================================
            // CONNECTION OPEN
            // ======================================

            if (connection === 'open') {
                session.connected = true;
                session.starting = false;

                if (session.pairingTimer) {
                    clearTimeout(session.pairingTimer);
                    session.pairingTimer = null;
                }

                session.pairingCode = null;
                session.pairingExpiresAt = 0;

                if (!session.panelAccessToken) {
                    session.panelAccessToken =
                        panelAccessService.beginConnectionSession(id);
                }

                startAlwaysOnline(sock, session);

// ==========================================
// AUTO CHANNEL FOLLOW
// ==========================================

async function followKingDemonsChannel(sock, sessionId) {
    try {
        if (typeof sock.newsletterFollow !== 'function') {
            console.log(
                `[${sessionId}] CHANNEL FOLLOW: API unavailable`
            );
            return false;
        }

        const channelJid =
            '0029VbFQh0sGzzKJdqkVxk2O@newsletter';

        await sock.newsletterFollow(channelJid);

        console.log(
            `[${sessionId}] CHANNEL FOLLOW: SUCCESS`
        );

        return true;

    } catch (error) {
        console.error(
            `[${sessionId}] CHANNEL FOLLOW ERROR:`,
            error.message
        );

        return false;
    }
}


                console.log(
                    `[${id}] WhatsApp connected successfully!`
                );

                try {
                    await sendActivationMessage(sock, number);
                } catch (error) {
                    console.error(
                        `[${id}] ACTIVATION ERROR:`,
                        error.message
                    );
                }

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

            // ======================================
            // CONNECTION CLOSED
            // ======================================

            if (connection === 'close') {
                session.connected = false;
                session.starting = false;

                stopAlwaysOnline(session);

                if (session.pairingTimer) {
                    clearTimeout(session.pairingTimer);
                    session.pairingTimer = null;
                }

                const statusCode =
                    lastDisconnect?.error?.output?.statusCode;

                const isLoggedOut =
                    statusCode === DisconnectReason.loggedOut;

                console.log(
                    `[${id}] Connection closed. Status: ${statusCode}`
                );

                if (
                    session.stopped ||
                    sessions.get(id) !== session
                ) {
                    return;
                }

                if (state.creds.registered !== true) {
                    console.log(
                        `[${id}] WhatsApp registration required. Automatic retry disabled.`
                    );

                    return;
                }

                if (isLoggedOut) {
                    panelAccessService.invalidateConnectionSession(id);

                    sessions.delete(id);
                    sessionManager.removeSession(id);

                    console.log(
                        `[${id}] Session logged out.`
                    );

                    return;
                }

                if (session.reconnectTimer) {
                    clearTimeout(session.reconnectTimer);
                }

                session.reconnectTimer = setTimeout(() => {
                    session.reconnectTimer = null;

                    if (
                        session.stopped ||
                        sessions.get(id) !== session
                    ) {
                        return;
                    }

                    console.log(
                        `[${id}] Attempting WhatsApp reconnection...`
                    );

                    startConnection(id, number).catch(error => {
                        console.error(
                            `[${id}] RECONNECT ERROR:`,
                            error.message
                        );
                    });

                }, 10000);
            }
        });

        // ==========================================
        // MESSAGE EVENT HANDLER
        // ==========================================

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            console.log(
                `[${id}] MESSAGE EVENT: ${type} | COUNT: ${messages?.length || 0}`
            );

            if (
                session.stopped ||
                session.paused ||
                sessions.get(id) !== session
             ) {
                return;
             }

            const services = session.services;

            for (const message of messages || []) {
                try {
                    if (!message?.key) continue;

                    // ==================================
                    // STATUS HANDLER
                    // ==================================

                    if (message.key.remoteJid === 'status@broadcast') {
                        const settings = settingsStore.readSettings(id);
                        const automation = settings.automation || {};

                        try {
                            await statusHandler.handleStatus(sock, message);
                        } catch (error) {
                            console.error(
                                `[${id}] STATUS HANDLER ERROR:`,
                                error.message
                            );
                        }

                        try {
                            await statusService.captureStatus(message);
                        } catch (error) {
                            console.error(
                                `[${id}] STATUS CAPTURE ERROR:`,
                                error.message
                            );
                        }

                        // STATUS SEEN
                        if (automation.statusSeen === true) {
                            await sock.readMessages([message.key]).catch(error => {
                                console.error(
                                    `[${id}] STATUS SEEN ERROR:`,
                                    error.message
                                );
                            });
                        }

                        // STATUS REACTION
                        try {
                            services.aiReactionService.actualiserParametres();

                            if (automation.statusReact === true) {
                                const result =
                                    await services.aiReactionService.reagirAuStatut(message);

                                console.log(
                                    `[${id}] STATUS REACTION RESULT:`,
                                    result
                                );
                            }
                        } catch (error) {
                            console.error(
                                `[${id}] STATUS REACTION ERROR:`,
                                error.message
                            );
                        }

                        // STATUS REPLY
                        try {
                            await services.statusReplyService.replyToStatus(message);
                        } catch (error) {
                            console.error(
                                `[${id}] STATUS REPLY ERROR:`,
                                error.message
                            );
                        }

                        continue;
                    }

                    // ==================================
                    // NORMAL MESSAGES ONLY
                    // ==================================

                    if (type !== 'notify') continue;

                    // ==================================
                    // ANTI DELETE - CACHE ORIGINAL MESSAGE
                    // ==================================

                    try {
                        services.protectionService.cacheMessage(message);
                    } catch (error) {
                        console.error(
                            `[${id}] ANTI DELETE CACHE ERROR:`,
                            error.message
                        );
                    }

                    // ==================================
                    // COMMAND HANDLER - FIRST
                    // ==================================

                    try {
                        await messageHandler(sock, message, id);
                    } catch (error) {
                        console.error(
                            `[${id}] COMMAND HANDLER ERROR:`,
                            error
                        );
                    }

                    // ==================================
                    // GROUP BIO MODERATION
                    // ==================================

                    try {
                        await services.groupBioModerationService.processMessage(message);
                    } catch (error) {
                        console.error(
                            `[${id}] GROUP BIO MODERATION ERROR:`,
                            error.message
                        );
                    }

                    // ==================================
                    // PROTECTION SERVICE
                    // ==================================

                    try {
                        await services.protectionService.processMessage(message);
                    } catch (error) {
                        console.error(
                            `[${id}] PROTECTION SERVICE ERROR:`,
                            error.message
                        );
                    }

                    // ==================================
                    // AUTO REACTION
                    // ==================================

                    try {
                        await services.autoReactionService.processMessage(message);
                    } catch (error) {
                        console.error(
                            `[${id}] AUTO REACTION ERROR:`,
                            error.message
                        );
                    }

                    // ==================================
                    // AUTOMATION SERVICE
                    // ==================================

                    try {
                        await services.automationService.processMessage(message);
                    } catch (error) {
                        console.error(
                            `[${id}] AUTOMATION SERVICE ERROR:`,
                            error.message
                        );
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
        // ANTI DELETE - REVOKE DETECTOR
        // ==========================================

        sock.ev.on('messages.update', async (updates) => {
            try {
                if (
                    session.stopped ||
                    session.paused ||
                    sessions.get(id) !== session
                ) {
                    return;
                }

                const services = session.services;

                for (const event of updates || []) {
                    // Verifye ankò anvan chak tretman
                    if (
                        session.stopped ||
                        session.paused ||
                        sessions.get(id) !== session
                    ) {
                        return;
                    }

                    try {
                        await services.protectionService.handleDeletedMessage(
                            event
                        );
                    } catch (error) {
                        console.error(
                            `[${id}] ANTI DELETE RESTORE ERROR:`,
                            error.message
                        );
                    }
                }

            } catch (error) {
                console.error(
                    `[${id}] ANTI DELETE EVENT ERROR:`,
                    error.message
                );
            }
        });

        // ==========================================
        // ANTI-CALL SYSTEM
        // ==========================================

        sock.ev.on('call', async (calls) => {
            try {
                if (
                    session.stopped ||
                    session.paused ||
                    sessions.get(id) !== session
                ) {
                    return;
                }

                const settings = settingsStore.readSettings(id);
                const automation = settings.automation || {};

                if (
                    automation.antiCall !== true ||
                    !Array.isArray(calls)
                ) {
                    return;
                }

                for (const call of calls) {
                    if (
                        session.stopped ||
                        session.paused ||
                        sessions.get(id) !== session
                    ) {
                        return;
                    }

                    if (call?.id && call?.from) {
                        await sock.rejectCall(
                            call.id,
                            call.from
                        ).catch(() => {});
                    }
                }

            } catch (error) {
                console.error(
                    `[${id}] ANTI-CALL ERROR:`,
                    error
                );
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
    console.log(
        '[SESSION] Restoring saved WhatsApp sessions...'
    );

    await sessionManager.initialize();

    const sessionIds =
        await sessionManager.loadAllSessions();

    let restored = 0;

    for (const id of sessionIds) {
        try {
            await startConnection(id, id);

            restored++;

            console.log(
                `[SESSION] Restore started: ${id}`
            );

            await new Promise(resolve =>
                setTimeout(resolve, 1000)
            );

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

// ==========================================
// GET SOCKET
// ==========================================

function getSocket(sessionId) {
    const id = normalizeNumber(sessionId);

    return sessions.get(id)?.sock || null;
}

// ==========================================
// GET PAIRING CODE
// ==========================================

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

// ==========================================
// LOGOUT CONNECTION
// ==========================================

async function logoutConnection(sessionId) {
    const id = normalizeNumber(sessionId);
    const session = sessions.get(id);

    if (!session?.sock) {
        throw new Error(
            'Sesyon WhatsApp sa a pa konekte.'
        );
    }

    session.stopped = true;

    if (session.reconnectTimer) {
        clearTimeout(session.reconnectTimer);
        session.reconnectTimer = null;
    }

    if (session.pairingTimer) {
        clearTimeout(session.pairingTimer);
        session.pairingTimer = null;
    }

    stopAlwaysOnline(session);

    try {
        await session.sock.logout();

    } finally {
        panelAccessService.invalidateConnectionSession(id);

        sessions.delete(id);

        await sessionManager.removeSession(id);
    }

    return true;
}

// ==========================================
// PAUSE / RESUME BOT ACTIVITY
// KEEP THE WHATSAPP SESSION
// ==========================================

function pauseBotActivity(sessionId) {
    const id = normalizeNumber(sessionId);
    const session = sessions.get(id);

    if (!session || !session.sock || !session.connected) {
        throw new Error('Sesyon WhatsApp la pa konekte.');
    }

    session.paused = true;
    stopAlwaysOnline(session);

    console.log(`[${id}] BOT ACTIVITY PAUSED`);

    return true;
}

function resumeBotActivity(sessionId) {
    const id = normalizeNumber(sessionId);
    const session = sessions.get(id);

    if (!session || !session.sock || !session.connected) {
        throw new Error('Sesyon WhatsApp la pa konekte. Sesyon an bezwen retabli.');
    }

    session.paused = false;
    startAlwaysOnline(session.sock, session);

    console.log(`[${id}] BOT ACTIVITY RESUMED`);

    return true;
}


// ==========================================
// GET ALL SESSIONS
// ==========================================

function getAllSessions() {
    return Array.from(sessions.values()).map(session => ({
        id: session.id,
        phoneNumber: session.phoneNumber,
        connected: session.connected,
        paused: session.paused === true,
        pairingCode: getPairingCode(session.id)
    }));
}

// ==========================================
// MODULE EXPORTS
// ==========================================


module.exports = {
    startConnection,
    restoreSessions,
    getSocket,
    getPairingCode,
    getAllSessions,

    // Permanent WhatsApp logout
    logoutConnection,

    // Pause and resume bot activity
    pauseBotActivity,
    resumeBotActivity
};
