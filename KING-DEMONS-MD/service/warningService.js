
'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.PANEL_DATA_DIR
    ? path.resolve(process.env.PANEL_DATA_DIR)
    : path.resolve(__dirname, '../panel/data');

const WARNINGS_FILE = path.join(DATA_DIR, 'warnings.json');

class WarningService {
    constructor() {
        this.queue = Promise.resolve();
        this.ensureStorage();
    }

    ensureStorage() {
        try {
            fs.mkdirSync(DATA_DIR, { recursive: true });

            if (!fs.existsSync(WARNINGS_FILE)) {
                fs.writeFileSync(
                    WARNINGS_FILE,
                    JSON.stringify({}, null, 2),
                    'utf8'
                );
            }
        } catch (error) {
            console.error('[WARNING SERVICE] Storage error:', error);
        }
    }

    async withLock(callback) {
        const operation = this.queue.then(callback, callback);

        this.queue = operation.catch(() => {});

        return operation;
    }

    readWarnings() {
        this.ensureStorage();

        try {
            const content = fs.readFileSync(WARNINGS_FILE, 'utf8');
            const data = JSON.parse(content);

            return data && typeof data === 'object' && !Array.isArray(data)
                ? data
                : {};
        } catch (error) {
            console.error('[WARNING SERVICE] Read error:', error);
            return {};
        }
    }

    writeWarnings(data) {
        this.ensureStorage();

        const temporaryFile = `${WARNINGS_FILE}.tmp`;

        fs.writeFileSync(
            temporaryFile,
            JSON.stringify(data, null, 2),
            'utf8'
        );

        fs.renameSync(temporaryFile, WARNINGS_FILE);
    }

    async warn(context) {
        const {
            sock,
            message,
            jid,
            sender,
            isGroup,
            args = []
        } = context;

        if (!isGroup) {
            return sock.sendMessage(jid, {
                text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
            }, { quoted: message });
        }

        try {
            const metadata = await sock.groupMetadata(jid);

            const senderParticipant = metadata.participants.find(
                participant => participant.id === sender
            );

            if (
                !senderParticipant ||
                !['admin', 'superadmin'].includes(senderParticipant.admin)
            ) {
                return sock.sendMessage(jid, {
                    text: '⛔ Se sèlman administratè ki ka bay WARN.'
                }, { quoted: message });
            }

            const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

            const botParticipant = metadata.participants.find(
                participant => participant.id === botJid
            );

            if (
                !botParticipant ||
                !['admin', 'superadmin'].includes(botParticipant.admin)
            ) {
                return sock.sendMessage(jid, {
                    text: '⚠️ Bot la dwe administratè gwoup la.'
                }, { quoted: message });
            }

            const contextInfo =
                message.message?.extendedTextMessage?.contextInfo;

            const target = contextInfo?.mentionedJid?.[0]
                || contextInfo?.participant;

            if (!target) {
                return sock.sendMessage(jid, {
                    text: '❌ Tag manm ou vle bay WARN lan.\n\nEgzanp: .warn @moun rezon'
                }, { quoted: message });
            }

            const targetParticipant = metadata.participants.find(
                participant => participant.id === target
            );

            if (!targetParticipant) {
                return sock.sendMessage(jid, {
                    text: '❌ Manm sa a pa nan gwoup la.'
                }, { quoted: message });
            }

            if (['admin', 'superadmin'].includes(targetParticipant.admin)) {
                return sock.sendMessage(jid, {
                    text: '⛔ Ou pa ka bay yon administratè WARN.'
                }, { quoted: message });
            }

            if (target === sender) {
                return sock.sendMessage(jid, {
                    text: '❌ Ou pa ka bay tèt ou WARN.'
                }, { quoted: message });
            }

            const reason = args.join(' ').trim() || 'Pa gen rezon presize';
            const key = `${jid}:${target}`;

            const newWarnings = await this.withLock(() => {
                const data = this.readWarnings();

                const previous = data[key] || {
                    count: 0,
                    history: []
                };

                previous.count = Number(previous.count) || 0;
                previous.history = Array.isArray(previous.history)
                    ? previous.history
                    : [];

                previous.count += 1;

                previous.history.push({
                    reason,
                    by: sender,
                    date: new Date().toISOString()
                });

                data[key] = previous;

                this.writeWarnings(data);

                return previous.count;
            });

            return sock.sendMessage(jid, {
                text:
                    `⚠️ *KING DEMONS MD — WARNING*\n\n` +
                    `👤 Manm: @${target.split('@')[0]}\n` +
                    `🔢 Avètisman: ${newWarnings}/3\n` +
                    `📝 Rezon: ${reason}\n\n` +
                    (newWarnings >= 3
                        ? '🚨 Manm sa a rive nan 3 WARN.'
                        : '⚠️ Tanpri respekte règ gwoup la.'),
                mentions: [target]
            }, { quoted: message });

        } catch (error) {
            console.error('[WARNING SERVICE] Warn error:', error);

            return sock.sendMessage(jid, {
                text: '❌ Yon erè rive pandan WARN lan.'
            }, { quoted: message });
        }
    }

    async warnings(context) {
        const {
            sock,
            message,
            jid,
            sender,
            isGroup
        } = context;

        if (!isGroup) {
            return sock.sendMessage(jid, {
                text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
            }, { quoted: message });
        }

        try {
            const metadata = await sock.groupMetadata(jid);

            const senderParticipant = metadata.participants.find(
                participant => participant.id === sender
            );

            if (
                !senderParticipant ||
                !['admin', 'superadmin'].includes(senderParticipant.admin)
            ) {
                return sock.sendMessage(jid, {
                    text: '⛔ Se sèlman administratè ki ka verifye WARN yo.'
                }, { quoted: message });
            }

            const contextInfo =
                message.message?.extendedTextMessage?.contextInfo;

            const target = contextInfo?.mentionedJid?.[0]
                || contextInfo?.participant;

            if (!target) {
                return sock.sendMessage(jid, {
                    text: '❌ Tag manm ou vle verifye a.\n\nEgzanp: .warnings @moun'
                }, { quoted: message });
            }

            const targetParticipant = metadata.participants.find(
                participant => participant.id === target
            );

            if (!targetParticipant) {
                return sock.sendMessage(jid, {
                    text: '❌ Manm sa a pa nan gwoup la.'
                }, { quoted: message });
            }

            const key = `${jid}:${target}`;
            const data = this.readWarnings();
            const record = data[key] || { count: 0, history: [] };

            const history = Array.isArray(record.history)
                ? record.history
                : [];

            let text =
                `📋 *KING DEMONS MD — WARNINGS*\n\n` +
                `👤 Manm: @${target.split('@')[0]}\n` +
                `⚠️ Kantite WARN: ${record.count || 0}/3\n`;

            if (history.length > 0) {
                text += '\n📝 *Istwa avètisman yo:*\n';

                history.forEach((item, index) => {
                    text +=
                        `\n${index + 1}. ${item.reason}\n` +
                        `📅 ${item.date || 'Dat pa disponib'}\n`;
                });
            } else {
                text += '\n✅ Manm sa a pa gen okenn WARN.';
            }

            return sock.sendMessage(jid, {
                text,
                mentions: [target]
            }, { quoted: message });

        } catch (error) {
            console.error('[WARNING SERVICE] Warnings error:', error);

            return sock.sendMessage(jid, {
                text: '❌ Erè pandan verifikasyon WARN yo.'
            }, { quoted: message });
        }
    }

    async resetwarn(context) {
        const {
            sock,
            message,
            jid,
            sender,
            isGroup
        } = context;

        if (!isGroup) {
            return sock.sendMessage(jid, {
                text: '❌ Kòmand sa a disponib sèlman nan gwoup.'
            }, { quoted: message });
        }

        try {
            const metadata = await sock.groupMetadata(jid);

            const senderParticipant = metadata.participants.find(
                participant => participant.id === sender
            );

            if (
                !senderParticipant ||
                !['admin', 'superadmin'].includes(senderParticipant.admin)
            ) {
                return sock.sendMessage(jid, {
                    text: '⛔ Se sèlman administratè ki ka itilize resetwarn.'
                }, { quoted: message });
            }

            const contextInfo =
                message.message?.extendedTextMessage?.contextInfo;

            const target = contextInfo?.mentionedJid?.[0]
                || contextInfo?.participant;

            if (!target) {
                return sock.sendMessage(jid, {
                    text: '❌ Tag manm ou vle reset WARN li.\n\nEgzanp: .resetwarn @moun'
                }, { quoted: message });
            }

            const targetParticipant = metadata.participants.find(
                participant => participant.id === target
            );

            if (!targetParticipant) {
                return sock.sendMessage(jid, {
                    text: '❌ Manm sa a pa nan gwoup la.'
                }, { quoted: message });
            }

            const key = `${jid}:${target}`;

            const existed = await this.withLock(() => {
                const data = this.readWarnings();
                const found = Boolean(data[key]);

                delete data[key];

                this.writeWarnings(data);

                return found;
            });

            return sock.sendMessage(jid, {
                text:
                    `♻️ *KING DEMONS MD — RESET WARN*\n\n` +
                    `👤 Manm: @${target.split('@')[0]}\n\n` +
                    (existed
                        ? '✅ Tout avètisman manm sa a te efase.'
                        : 'ℹ️ Manm sa a pa t gen okenn avètisman anrejistre.'),
                mentions: [target]
            }, { quoted: message });

        } catch (error) {
            console.error('[WARNING SERVICE] Reset error:', error);

            return sock.sendMessage(jid, {
                text: '❌ Erè pandan operasyon reset WARN lan.'
            }, { quoted: message });
        }
    }
}

module.exports = new WarningService();
