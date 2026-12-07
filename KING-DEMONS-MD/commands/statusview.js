// Eta StatusView
let statusViewEnabled = false;

async function statusviewCommand(context) {
    const {
        sock,
        message,
        jid,
        sender,
        args
    } = context;

    try {
        const config = require('../src/config');

        const ownerNumber = String(config.OWNER_NUMBER || '')
            .replace(/\D/g, '');

        const senderNumber = String(sender || '')
            .split('@')[0]
            .split(':')[0]
            .replace(/\D/g, '');

        // Verifye pwopriyetè bot la
        if (!ownerNumber || senderNumber !== ownerNumber) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        const option = (args[0] || '').toLowerCase();

        if (!['on', 'off'].includes(option)) {
            return sock.sendMessage(jid, {
                text:
                    `👁️ *KING DEMONS MD — STATUS VIEW*\n\n` +
                    `📌 Estati: ${statusViewEnabled ? 'ON' : 'OFF'}\n\n` +
                    `Pou aktive: .statusview on\n` +
                    `Pou dezaktive: .statusview off`
            }, { quoted: message });
        }

        if (option === 'on') {
            statusViewEnabled = true;

            return sock.sendMessage(jid, {
                text:
                    '✅ *STATUS VIEW AKTIVE*\n\n' +
                    'Opsyon an aktive nan konfigirasyon an.\n' +
                    'Li poko konekte ak evènman Status Baileys yo.'
            }, { quoted: message });
        }

        statusViewEnabled = false;

        return sock.sendMessage(jid, {
            text: '🔕 *STATUS VIEW DEZAKTIVE*\n\nOpsyon an dezaktive.'
        }, { quoted: message });

    } catch (error) {
        console.error('[STATUSVIEW COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan konfigirasyon StatusView la.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'statusview',
    aliases: ['readstatus'],
    description: 'Aktive oswa dezaktive opsyon StatusView.',
    category: 'Status',
    execute: statusviewCommand
};