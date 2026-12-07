const fs = require('fs');
const path = require('path');
const config = require('../src/config');

async function backupCommand(context) {
    const { sock, jid, sender } = context;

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
            text: '⛔ Se pwopriyetè bot la ki ka fè backup.'
        });
    }

    const sessionPath = path.resolve(
        process.env.SESSION_PATH || '/app/data/session'
    );

    const databasePath = path.resolve(
        process.env.DATABASE_PATH || '/app/data/king-demons.db'
    );

    const backupDir = path.resolve(
        process.env.BACKUP_PATH || '/app/data/backups'
    );

    try {
        fs.mkdirSync(backupDir, { recursive: true });

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, '-');

        const backupPath = path.join(
            backupDir,
            `king-demons-backup-${timestamp}`
        );

        fs.mkdirSync(backupPath, { recursive: true });

        let copied = [];

        // Backup session files.
        if (fs.existsSync(sessionPath)) {
            fs.cpSync(
                sessionPath,
                path.join(backupPath, 'session'),
                { recursive: true }
            );

            copied.push('WhatsApp Session');
        }

        // Backup database file.
        if (fs.existsSync(databasePath)) {
            fs.copyFileSync(
                databasePath,
                path.join(backupPath, 'king-demons.db')
            );

            copied.push('Database');
        }

        if (copied.length === 0) {
            fs.rmSync(backupPath, {
                recursive: true,
                force: true
            });

            return sock.sendMessage(jid, {
                text:
                    '⚠️ Mwen pa jwenn okenn fichye session oswa database pou backup.'
            });
        }

        return sock.sendMessage(jid, {
            text:
                '✅ *BACKUP KREYE AK SIKSÈ!*\n\n' +
                `📁 Dosye: ${path.basename(backupPath)}\n\n` +
                `📦 Done konsève:\n${copied.map(item => `• ${item}`).join('\n')}\n\n` +
                `📍 Chemen: ${backupPath}\n\n` +
                '👑 KING DEMONS MD'
        });

    } catch (error) {
        console.error('[BACKUP ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan kreyasyon backup la.'
        });
    }
}

module.exports = {
    name: 'backup',
    aliases: ['createbackup'],
    description: 'Kreye yon backup session ak database',
    category: 'Owner',
    execute: backupCommand
};