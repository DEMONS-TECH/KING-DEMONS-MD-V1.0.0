const fs = require('fs');
const path = require('path');
const config = require('../src/config');

async function logsCommand(context) {
    const { sock, jid, sender, args } = context;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .replace(/\D/g, '');

    const isOwner =
        ownerNumber &&
        senderNumber.endsWith(ownerNumber);

    if (!isOwner) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka konsilte logs.'
        });
    }

    const logPath = path.resolve(
        process.env.LOG_FILE || '/app/data/logs/king-demons.log'
    );

    const requestedLines = Number.parseInt(args[0], 10);
    const numberOfLines = Number.isInteger(requestedLines)
        ? Math.min(Math.max(requestedLines, 1), 100)
        : 30;

    try {
        if (!fs.existsSync(logPath)) {
            return sock.sendMessage(jid, {
                text:
                    '⚠️ Mwen pa jwenn fichye log la.\n\n' +
                    `Chemen mwen verifye a:\n${logPath}\n\n` +
                    'Verifye si sistèm logging la deja konfigire.'
            });
        }

        const content = fs.readFileSync(logPath, 'utf8');

        const lines = content
            .split(/\r?\n/)
            .filter(Boolean);

        const recentLines = lines.slice(-numberOfLines);

        if (recentLines.length === 0) {
            return sock.sendMessage(jid, {
                text: '📋 Fichye log la vid.'
            });
        }

        const output =
            '📋 *KING DEMONS MD — LOGS*\n\n' +
            recentLines.join('\n');

        // WhatsApp messages have a size limit.
        const safeOutput = output.length > 60000
            ? output.slice(-60000)
            : output;

        return sock.sendMessage(jid, {
            text: safeOutput
        });

    } catch (error) {
        console.error('[LOGS COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan lekti fichye logs la.'
        });
    }
}

module.exports = {
    name: 'logs',
    aliases: ['log', 'botlogs'],
    description: 'Montre dènye liy nan fichye log bot la',
    category: 'Owner',
    execute: logsCommand
};