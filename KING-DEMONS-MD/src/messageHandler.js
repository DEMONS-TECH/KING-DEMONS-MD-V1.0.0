
'use strict';

const config = require('../config');
const settingsStore = require('./settingsStore');
const { executeCommand } = require('../commands');

async function messageHandler(sock, message, sessionId = 'default') {
        if (!message || !message.message || !message.key) {
            return false;
        }

        const jid = message.key.remoteJid;

        if (!jid || jid === 'status@broadcast') {
            return false;
        }

        if (message.key.fromMe) {
            return false;
        }

        const sender = message.key.participant || jid;
        const isGroup = jid.endsWith('@g.us');

        // Unwrap ephemeral and view-once messages.
        let messageContent = message.message;

        while (messageContent) {
            if (messageContent.ephemeralMessage?.message) {
                messageContent =
                    messageContent.ephemeralMessage.message;
                continue;
            }

            if (messageContent.viewOnceMessage?.message) {
                messageContent =
                    messageContent.viewOnceMessage.message;
                continue;
            }

            if (messageContent.viewOnceMessageV2?.message) {
                messageContent =
                    messageContent.viewOnceMessageV2.message;
                continue;
            }

            if (
                messageContent.documentWithCaptionMessage?.message
            ) {
                messageContent =
                    messageContent.documentWithCaptionMessage.message;
                continue;
            }

            break;
        }

        const text =
            messageContent.conversation ||
            messageContent.extendedTextMessage?.text ||
            messageContent.imageMessage?.caption ||
            messageContent.videoMessage?.caption ||
            messageContent.documentMessage?.caption ||
            messageContent.buttonsResponseMessage?.selectedButtonId ||
            messageContent.listResponseMessage?.singleSelectReply?.selectedRowId ||
            messageContent.templateButtonReplyMessage?.selectedId ||
            '';

        if (typeof text !== 'string' || !text.trim()) {
            return false;
        }

        // Read saved settings.
        const settings = settingsStore.readSettings(sessionId);

        const prefix = settings.prefix || config.PREFIX || '.';
        const mode = settings.mode || 'public';

        const trimmedText = text.trim();

        // Only prefixed commands are handled here.
        if (!trimmedText.startsWith(prefix)) {
            return false;
        }

        const commandText = trimmedText
            .slice(prefix.length)
            .trim();

        if (!commandText) {
            return false;
        }

        const args = commandText.split(/\s+/);
        const commandName = args.shift()?.toLowerCase();

        if (!commandName) {
            return false;
        }

        // Owner verification.
        const ownerNumber = String(
            settings.ownerNumber || config.OWNER_NUMBER || ''
        ).replace(/\D/g, '');

        const senderNumber = String(sender)
            .split('@')[0]
            .replace(/\D/g, '');

        const isOwner =
            Boolean(ownerNumber) &&
            senderNumber === ownerNumber;

        // PRIVATE MODE: owner only.
        if (mode === 'private' && !isOwner) {
            return false;
        }

        // ADMIN GROUP MODE.
        if (mode === 'admin-group' && !isOwner) {
            if (!isGroup) {
                return false;
            }

            let metadata;

            try {
                metadata = await sock.groupMetadata(jid);
            } catch (error) {
                console.error(
                    '[ADMIN GROUP CHECK]',
                    error.message
                );
                return false;
            }

            const participant =
                metadata.participants.find(p =>
                    p.id === sender ||
                    p.phoneNumber === sender
                );

            const isGroupAdmin =
                participant &&
                (
                    participant.admin === 'admin' ||
                    participant.admin === 'superadmin'
                );

            if (!isGroupAdmin) {
                return false;
            }
        }

        const context = {
            sock,
            message,
            jid,
            sender,
            isGroup,
            text: trimmedText,
            commandName,
            args,
            prefix,
            pushName: message.pushName || 'User'
        };

        console.log(
            `👑 COMMAND: ${commandName} | FROM: ${sender} | MODE: ${mode}`
        );

// 👹 KING DEMONS COMMAND REACTION
try {
    await sock.sendMessage(
        jid,
        {
            react: {
                text: '👹',
                key: message.key
            }
        }
    );
} catch (error) {
    console.error(
        '[DEMON REACTION ERROR]',
        error.message
    );
}

        return await executeCommand(context);

    } catch (error) {
        console.error(
            '❌ Message Handler Error:',
            error
        );

        try {
            await sock.sendMessage(
                message.key.remoteJid,
                {
                    text: config.MESSAGES?.ERROR ||
                        '❌ Yon erè rive pandan kòmand lan.'
                }
            );
        } catch (sendError) {
            console.error(
                '❌ Error sending message:',
                sendError
            );
        }

        return false;
    }
}

module.exports = messageHandler;
