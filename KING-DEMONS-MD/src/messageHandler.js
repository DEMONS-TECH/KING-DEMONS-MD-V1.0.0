'use strict';

const config = require('../config');

async function messageHandler(sock, message) {
    try {
        if (!message || !message.message) return;

        const jid = message.key.remoteJid;

        // Pa trete mesaj status WhatsApp
        if (!jid || jid === 'status@broadcast') return;

        // Pa trete mesaj bot la voye poukont li
        if (message.key.fromMe) return;

        // Idantifye moun ki voye mesaj la
        const sender = message.key.participant || jid;

        // Idantifye kalite chat la
        const isGroup = jid.endsWith('@g.us');

        // Retire wrapper mesaj yo
        const messageContent =
            message.message.ephemeralMessage?.message ||
            message.message.viewOnceMessage?.message ||
            message.message.viewOnceMessageV2?.message ||
            message.message;

        // Ekstrè tèks mesaj la
        const text =
            messageContent.conversation ||
            messageContent.extendedTextMessage?.text ||
            messageContent.imageMessage?.caption ||
            messageContent.videoMessage?.caption ||
            messageContent.documentMessage?.caption ||
            '';

        if (!text.trim()) return;

        const prefix = config.PREFIX;

        // Verifye si mesaj la se yon command
        if (!text.startsWith(prefix)) return;

        const args = text.slice(prefix.length).trim().split(/\s+/);

        const commandName = args.shift()?.toLowerCase();

        if (!commandName) return;

        const commandArgs = args;

        // Enfòmasyon sou command lan
        const context = {
            sock,
            message,
            jid,
            sender,
            isGroup,
            text,
            commandName,
            args: commandArgs,
            prefix,
            pushName: message.pushName || 'User'
        };

        console.log(
            `👑 COMMAND: ${commandName} | FROM: ${sender}`
        );

        // Chaje sistèm command lan
        const {
    executeCommand
} = require('../commands');

await executeCommand(context);

        await executeCommand(context);

    } catch (error) {
        console.error('❌ Message Handler Error:', error);

        try {
            await sock.sendMessage(
                message.key.remoteJid,
                {
                    text: config.MESSAGES.ERROR
                }
            );
        } catch (sendError) {
            console.error('❌ Error sending message:', sendError);
        }
    }
}

module.exports = messageHandler;