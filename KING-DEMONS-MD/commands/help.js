'use strict';

// ============================================
// KING DEMONS MD - HELP COMMAND
// File: command/help.js
// Developer: DEMONS-TECH
// ============================================

const config = require('../src/config');

async function helpCommand(context) {
    const {
        sock,
        jid,
        pushName,
        prefix
    } = context;

    const helpMessage = `
👑 *KING DEMONS MD V${config.VERSION}*

━━━━━━━━━━━━━━━━━━━━
       📚 *HELP CENTER*
━━━━━━━━━━━━━━━━━━━━

👋 Bonjou ${pushName}!

Mwen se *${config.BOT_NAME}*,
yon WhatsApp Multi-Functional Bot
devlope pa *${config.OWNER_NAME}*.

📌 *KÒMAN POU ITILIZE BOT LA*

Ekri prefix la devan chak command.

Egzanp:
${prefix}menu
${prefix}ping
${prefix}alive
${prefix}info

━━━━━━━━━━━━━━━━━━━━
       ⚙️ *COMMAND INFORMATION*
━━━━━━━━━━━━━━━━━━━━

🔹 ${prefix}menu
   Montre tout command bot la.

🔹 ${prefix}ping
   Verifye repons bot la.

🔹 ${prefix}alive
   Verifye si bot la aktif.

🔹 ${prefix}info
   Montre enfòmasyon bot la.

🔹 ${prefix}language
   Chanje lang bot la.

🔹 ${prefix}settings
   Jere paramèt bot la.

━━━━━━━━━━━━━━━━━━━━
       🛠️ *SUPPORT*
━━━━━━━━━━━━━━━━━━━━

Si ou rankontre yon pwoblèm,
kontakte administratè bot la.

👑 *DEMONS-TECH*
🤖 *${config.BOT_NAME}*
━━━━━━━━━━━━━━━━━━━━
`;

    await sock.sendMessage(jid, {
        text: helpMessage
    });
}

module.exports = {
    name: 'help',
    aliases: ['h', 'aide', 'commands'],
    description: 'Montre èd ak enfòmasyon sou itilizasyon bot la.',
    category: 'general',
    execute: helpCommand
};