
'use strict';

const config = require('../config');
const settingsStore = require('./settingsStore');
const { executeCommand } = require('../commands');

async function messageHandler(sock, message) {
    try {
        if (!message || !message.message) return;

        const jid = message.key.remoteJid;

        if (!jid || jid === 'status@broadcast') return;
        if (message.key.fromMe) return;

        const sender = message.key.participant || jid;
        const isGroup = jid.endsWith('@g.us');

        const messageContent =
            message.message.ephemeralMessage?.message ||
            message.message.viewOnceMessage?.message ||
            message.message.viewOnceMessageV2?.message ||
            message.message;

        const text =
            messageContent.conversation ||
            messageContent.extendedTextMessage?.text ||
            messageContent.imageMessage?.caption ||
            messageContent.videoMessage?.caption ||
            messageContent.documentMessage?.caption ||
            '';

        if (!text.trim()) return;

        // Li paramèt ki anrejistre nan panel la
        const settings = settingsStore.readSettings();

        const prefix = settings.prefix || config.PREFIX;
        const mode = settings.mode || 'public';

        if (!text.trim().startsWith(prefix)) return;

        const args = text.trim()
            .slice(prefix.length)
            .trim()
            .split(/\s+/);

        const commandName = args.shift()?.toLowerCase();

        if (!commandName) return;

        // Verifye si moun nan se mèt bot la
        const ownerNumber = String(settings.ownerNumber || config.OWNER_NUMBER)
            .replace(/\D/g, '');

        const senderNumber = String(sender)
            .split('@')[0]
            .replace(/\D/g, '');

        const isOwner =
            ownerNumber &&
            senderNumber === ownerNumber;

        // PRIVATE: mèt bot la sèlman
        if (mode === 'private' && !isOwner) {
            return;
        }

        // ADMIN GROUP: mèt bot la oswa admin gwoup la
        if (mode === 'admin-group' && !isOwner) {
            if (!isGroup) return;

            let metadata;

            try {
                metadata = await sock.groupMetadata(jid);
            } catch (error) {
                console.error('[ADMIN GROUP CHECK]', error);
                return;
            }

            const participant = metadata.participants.find(
                p => p.id === sender ||
                     p.phoneNumber === sender
            );

            const isGroupAdmin =
                participant &&
                (participant.admin === 'admin' ||
                 participant.admin === 'superadmin');

            if (!isGroupAdmin) return;
        }

        const context = {
            sock,
            message,
            jid,
            sender,
            isGroup,
            text,
            commandName,
            args,
            prefix,
            pushName: message.pushName || 'User'
        };

        console.log(
            `👑 COMMAND: ${commandName} | FROM: ${sender} | MODE: ${mode}`
        );

        await executeCommand(context);

    } catch (error) {
        console.error('❌ Message Handler Error:', error);

        try {
            await sock.sendMessage(
                message.key.remoteJid,
                { text: config.MESSAGES.ERROR }
            );
        } catch (sendError) {
            console.error('❌ Error sending message:', sendError);
        }
    }
}

module.exports = messageHandler;
