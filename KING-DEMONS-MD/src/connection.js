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

const aiService = require('../service/ai');

const AIReactionService =
    require('../service/aiReactionService');

const aiReactionService = new AIReactionService({
    aiService
});

// STATUS REPLY SERVICE
const StatusReplyService =
    require('../service/statusReplyService');

const statusReplyService = new StatusReplyService({
    aiService
});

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

        const { version } = await fetchLatestBaileysVersion();

        socket = makeWASocket({
            version,
            auth: state,
            printQRInTerminal: false,
            browser: ['KING DEMONS MD', 'Chrome', '1.0.0'],
            markOnlineOnConnect: false,
            syncFullHistory: false,
            generateHighQualityLinkPreview: false
        });

// CONNECT AI REACTION SERVICE
aiReactionService.definirSocket(socket);

console.log('❤️ AI REACTION SERVICE CONNECTED');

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
            }

            if (connection === 'close') {
                reconnecting = false;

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

            // Pairing Code pou premye koneksyon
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
    // AUTO STATUS REACTION
    aiReactionService.actualiserParametres();

    await aiReactionService.reagirAuStatut(message);

    // AUTO STATUS REPLY
    await statusReplyService.replyToStatus(message);

    continue;
}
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

        return socket;

    } catch (error) {
        reconnecting = false;
        console.error('❌ Connection Error:', error);

        setTimeout(() => {
            startConnection();
        }, 5000);
    }
}

module.exports = {
    startConnection,
    getSocket: () => socket
};