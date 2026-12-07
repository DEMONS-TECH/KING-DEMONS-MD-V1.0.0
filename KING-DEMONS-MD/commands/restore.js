const fs = require('fs');
const path = require('path');
const config = require('../src/config');

async function restoreCommand(context) {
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
            text: '⛔ Se pwopriyetè bot la ki ka restore backup.'
        });
    }

    const backupName = args[0];

    const backupDir = path.resolve(
        process.env.BACKUP_PATH || '/app/data/backups'
    );

    const sessionPath = path.resolve(
        process.env.SESSION_PATH || '/app/data/session'
    );

    const databasePath = path.resolve(
        process.env.DATABASE_PATH || '/app/data/king-demons.db'
    );

    if (!backupName) {
        return sock.sendMessage(jid, {
            text:
                '📦 *RESTORE BACKUP*\n\n' +
                'Itilizasyon:\n' +
                '.restore non_backup\n\n' +
                'Pou wè backup ki disponib yo, itilize:\n' +
                '.restore list'
        });
    }

    try {
        if (!fs.existsSync(backupDir)) {
            return sock.sendMessage(jid, {
                text: '❌ Dosye backup la pa egziste.'
            });
        }

        if (backupName === 'list') {
            const backups = fs.readdirSync(backupDir)
                .filter(name => {
                    const fullPath = path.join(backupDir, name);

                    return fs.existsSync(fullPath) &&
                        fs.statSync(fullPath).isDirectory();
                });

            return sock.sendMessage(jid, {
                text: backups.length
                    ? '📦 *BACKUP DISPONIB YO*\n\n' +
                      backups.map((name, index) =>
                          `${index + 1}. ${name}`
                      ).join('\n')
                    : '⚠️ Pa gen okenn backup ki disponib.'
            });
        }

        // Prevent directory traversal.
        if (
            backupName.includes('/') ||
            backupName.includes('\\') ||
            backupName === '.' ||
            backupName === '..'
        ) {
            return sock.sendMessage(jid, {
                text: '❌ Non backup sa a pa valab.'
            });
        }

        const backupPath = path.resolve(
            backupDir,
            backupName
        );

        if (!backupPath.startsWith(backupDir + path.sep)) {
            return sock.sendMessage(jid, {
                text: '❌ Chemen backup la pa otorize.'
            });
        }

        if (!fs.existsSync(backupPath) ||
            !fs.statSync(backupPath).isDirectory()) {
            return sock.sendMessage(jid, {
                text: '❌ Backup sa a pa jwenn.'
            });
        }

        const backupSession = path.join(backupPath, 'session');
        const backupDatabase = path.join(
            backupPath,
            'king-demons.db'
        );

        const hasSession = fs.existsSync(backupSession);
        const hasDatabase = fs.existsSync(backupDatabase);

        if (!hasSession && !hasDatabase) {
            return sock.sendMessage(jid, {
                text: '❌ Backup sa a pa gen session oswa database.'
            });
        }

        // Restore session files.
        if (hasSession) {
            fs.mkdirSync(sessionPath, { recursive: true });

            fs.cpSync(
                backupSession,
                sessionPath,
                { recursive: true, force: true }
            );
        }

        // Restore database.
        if (hasDatabase) {
            fs.mkdirSync(path.dirname(databasePath), {
                recursive: true
            });

            fs.copyFileSync(
                backupDatabase,
                databasePath
            );
        }

        return sock.sendMessage(jid, {
            text:
                '✅ *RESTORE FINI!*\n\n' +
                `📦 Backup: ${backupName}\n` +
                `📱 Session: ${hasSession ? 'Retabli' : 'Pa ladan'}\n` +
                `🗄️ Database: ${hasDatabase ? 'Retabli' : 'Pa ladan'}\n\n` +
                '⚠️ Rekòmanse bot la pou chanjman session yo pran efè.\n\n' +
                '👑 KING DEMONS MD'
        });

    } catch (error) {
        console.error('[RESTORE ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Erè pandan restore la.\n' +
                'Verifye pèmisyon dosye yo epi asire bot la pa ap itilize database la.'
        });
    }
}

module.exports = {
    name: 'restore',
    aliases: ['recover'],
    description: 'Retabli session ak database apati yon backup',
    category: 'Owner',
    execute: restoreCommand
};