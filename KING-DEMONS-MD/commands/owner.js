/**
 * COMMAND: OWNER
 * FUNCTION:
 * Montre enfòmasyon pwopriyetè KING DEMONS MD
 * epi bay yon lyen pou kontakte li sou WhatsApp.
 */

const config = require('../src/config');

module.exports = {
  name: 'owner',
  aliases: ['creator', 'dev', 'developer'],
  description: 'Montre enfòmasyon sou pwopriyetè bot la.',
  category: 'general',

  execute: async (context) => {
    const { sock, jid, message } = context;

    try {
      const ownerName = config.OWNER_NAME || 'DEMONS-TECH';

      // Retire espas, +, ak lòt karaktè ki pa chif yo.
      const ownerNumber = String(
        config.OWNER_NUMBER || ''
      ).replace(/\D/g, '');

      let ownerText =
        `👑 *KING DEMONS MD — OWNER*\n` +
        `━━━━━━━━━━━━━━━━━━\n\n` +
        `👨‍💻 *Developer:* ${ownerName}\n` +
        `🤖 *Bot:* ${config.BOT_NAME || 'KING DEMONS MD'}\n` +
        `🏷️ *Version:* ${config.BOT_VERSION || '1.0.0'}\n`;

      if (ownerNumber) {
        ownerText +=
          `📱 *WhatsApp:* +${ownerNumber}\n\n` +
          `🔗 *Contact:* https://wa.me/${ownerNumber}\n`;
      } else {
        ownerText +=
          `📱 *WhatsApp:* Nimewo pa konfigire.\n`;
      }

      ownerText +=
        `\n━━━━━━━━━━━━━━━━━━\n` +
        `© DEMONS-TECH`;

      await sock.sendMessage(
        jid,
        { text: ownerText },
        { quoted: message }
      );

    } catch (error) {
      console.error('[OWNER ERROR]:', error);

      await sock.sendMessage(
        jid,
        { text: '❌ Pa kapab jwenn enfòmasyon pwopriyetè a.' },
        { quoted: message }
      );
    }
  }
};