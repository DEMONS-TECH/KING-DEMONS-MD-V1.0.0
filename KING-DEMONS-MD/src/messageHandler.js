
'use strict';

const config = require('../config');
const settingsStore = require('./settingsStore');
const {
    executeCommand,
    getCommand
} = require('../commands');

async function messageHandler(sock, message, sessionId = 'default') {
    try {
        console.log('[DEBUG HANDLER] MESSAGE RECEIVED');
        console.log('[DEBUG SESSION]', sessionId);

        if (!message || !message.message || !message.key) {
            console.log('[DEBUG] Invalid message structure');
            return false;
        }

        const jid = message.key.remoteJid;

        if (!jid || jid === 'status@broadcast') {
            console.log('[DEBUG] Invalid JID or status message');
            return false;
        }


        const sender = message.key.participant || jid;
        const isGroup = jid.endsWith('@g.us');

        let messageContent = message.message;

        while (messageContent) {
            if (messageContent.ephemeralMessage?.message) {
                messageContent = messageContent.ephemeralMessage.message;
                continue;
            }

            if (messageContent.viewOnceMessage?.message) {
                messageContent = messageContent.viewOnceMessage.message;
                continue;
            }

            if (messageContent.viewOnceMessageV2?.message) {
                messageContent = messageContent.viewOnceMessageV2.message;
                continue;
            }

            if (messageContent.documentWithCaptionMessage?.message) {
                messageContent = messageContent.documentWithCaptionMessage.message;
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
            console.log('[DEBUG] Message has no readable text');
            return false;
        }

        const trimmedText = text.trim();

        console.log('[DEBUG TEXT]', trimmedText);
        console.log('[DEBUG SENDER]', sender);
        console.log('[DEBUG JID]', jid);

        const settings = settingsStore.readSettings(sessionId);

        const prefix = String(
            settings.prefix || config.PREFIX || '.'
        );

        const mode = settings.mode || 'public';

        console.log('[DEBUG SETTINGS]', {
            sessionId,
            prefix,
            mode
        });

        if (!trimmedText.startsWith(prefix)) {
            console.log('[DEBUG] Message does not start with prefix');
            return false;
        }

        const commandText = trimmedText
            .slice(prefix.length)
            .trim();

        if (!commandText) {
            console.log('[DEBUG] Empty command');
            return false;
        }

        const args = commandText.split(/\s+/);
        const commandName = args.shift()?.toLowerCase();

// =========================================
// SETTINGS COMMAND - OWNER DM ONLY
// KING DEMONS MD
// =========================================

if (['setting', 'settings'].includes(commandName)) {

    const ownerNumber = String(
        settings.ownerNumber || config.OWNER_NUMBER || ''
    ).replace(/\D/g, '');

    const senderNumber = String(sender)
        .split('@')[0]
        .replace(/\D/g, '');

    const isOwner =
        Boolean(ownerNumber) &&
        senderNumber === ownerNumber;

    if (isGroup || !isOwner) {
        console.log(
            '[SETTINGS BLOCKED] Only owner can use settings in DM'
        );
        return false;
    }
}

        if (!commandName) {
            console.log('[DEBUG] Command name missing');
            return false;
        }

// Pa reponn ditou si kòmand lan pa egziste.
const registeredCommand = getCommand(commandName);

if (!registeredCommand) {
    console.log(`[COMMAND NOT FOUND] ${commandName} | SILENT`);
    return false;
}

        const ownerNumber = String(
            settings.ownerNumber || config.OWNER_NUMBER || ''
        ).replace(/\D/g, '');

        const senderNumber = String(sender)
            .split('@')[0]
            .replace(/\D/g, '');

        const isOwner =
            Boolean(ownerNumber) &&
            senderNumber === ownerNumber;

        console.log('[DEBUG OWNER CHECK]', {
            ownerNumber: ownerNumber ? 'CONFIGURED' : 'NOT CONFIGURED',
            isOwner,
            senderNumber
        });

        if (mode === 'private' && !isOwner) {
            console.log('[DEBUG BLOCKED] Private mode');
            return false;
        }

        if (mode === 'admin-group' && !isOwner) {
            if (!isGroup) {
                console.log('[DEBUG BLOCKED] Admin-group mode requires a group');
                return false;
            }

            let metadata;

            try {
                metadata = await sock.groupMetadata(jid);
            } catch (error) {
                console.error('[ADMIN GROUP CHECK]', error.message);
                return false;
            }

            const participant = metadata.participants.find(p =>
                p.id === sender || p.phoneNumber === sender
            );

            const isGroupAdmin =
                participant &&
                (
                    participant.admin === 'admin' ||
                    participant.admin === 'superadmin'
                );

            if (!isGroupAdmin) {
                console.log('[DEBUG BLOCKED] Sender is not group admin');
                return false;
            }
        }

        const context = {
            sock,
            message,
            jid,
            sender,
            sessionId,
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

        try {
            await sock.sendMessage(jid, {
                react: {
                    text: '👹',
                    key: message.key
                }
            });
        } catch (error) {
            console.error('[DEMON REACTION ERROR]', error.message);
        }

        console.log('[DEBUG] Executing command:', commandName);

        const result = await executeCommand(context);

        console.log('[DEBUG] Command completed:', commandName);

        return result;

    } catch (error) {
        console.error('❌ Message Handler Error:', error);

        try {
            if (message?.key?.remoteJid) {
                await sock.sendMessage(
                    message.key.remoteJid,
                    {
                        text: config.MESSAGES?.ERROR ||
                            '❌ Yon erè rive pandan kòmand lan.'
                    }
                );
            }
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
