
'use strict';

// Eta StatusView
let statusViewEnabled = false;

// Verifye si moun nan se pwopriyetè bot la
function isOwner(sender) {
    const config = require('../src/config');

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .split(':')[0]
        .replace(/\D/g, '');

    return Boolean(ownerNumber && senderNumber === ownerNumber);
}

// STATUS: Pibliye yon status tèks
async function statusCommand(context) {
    const { sock, message, jid, sender, args } = context;

    try {
        if (!isOwner(sender)) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka pibliye Status.'
            }, { quoted: message });
        }

        const statusText = (args || []).join(' ').trim();

        if (!statusText) {
            return sock.sendMessage(jid, {
                text:
                    '❌ Ou dwe ekri tèks Status la.\n\n' +
                    'Egzanp: .status KING DEMONS MD ONLINE 👑'
            }, { quoted: message });
        }

        await sock.sendMessage('status@broadcast', {
            text: statusText
        });

        return sock.sendMessage(jid, {
            text:
                '✅ *STATUS PUBLISHED*\n\n' +
                '👑 KING DEMONS MD pibliye Status tèks la avèk siksè.'
        }, { quoted: message });

    } catch (error) {
        console.error('[STATUS COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan piblikasyon Status la.'
        }, { quoted: message });
    }
}

// STATUSVIEW: Aktive oswa dezaktive StatusView
async function statusviewCommand(context) {
    const { sock, message, jid, sender, args } = context;

    try {
        if (!isOwner(sender)) {
            return sock.sendMessage(jid, {
                text: '⛔ Se sèlman pwopriyetè KING DEMONS MD ki ka itilize kòmand sa a.'
            }, { quoted: message });
        }

        const option = (args?.[0] || '').toLowerCase();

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
                    'Opsyon StatusView la aktive.'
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

// Fonksyon pou lòt sèvis verifye eta StatusView
function isStatusViewEnabled() {
    return statusViewEnabled;
}

module.exports = {
    statusCommand,
    statusviewCommand,
    isStatusViewEnabled
};
