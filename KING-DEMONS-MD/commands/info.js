/**
 * COMMAND: INFO
 * FUNCTION:
 * Montre enfòmasyon jeneral sou KING DEMONS MD.
 */

const config = require('../src/config');

module.exports = {
  name: 'info',
  aliases: ['botinfo', 'about'],
  description: 'Montre enfòmasyon sou bot la.',
  category: 'general',

  execute: async (context) => {
    const { sock, jid, message } = context;

    try {
      const botName = config.BOT_NAME || 'KING DEMONS MD';
      const version = config.BOT_VERSION || '1.0.0';
      const owner = config.OWNER_NAME || 'DEMONS-TECH';
      const prefix = config.PREFIX || '.';
      const language = config.DEFAULT_LANGUAGE || 'ht';

      const infoText =
        `👑 *${botName}*\n` +
        `━━━━━━━━━━━━━━━━━━\n\n` +
        `🤖 *Non:* ${botName}\n` +
        `🏷️ *Vèsyon:* ${version}\n` +
        `👨‍💻 *Developer:* ${owner}\n` +
        `⚙️ *Prefix:* ${prefix}\n` +
        `🌍 *Lang default:* ${language}\n` +
        `🟢 *Status:* Online\n` +
        `📦 *Platform:* WhatsApp\n` +
        `🔧 *Engine:* Baileys\n\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🔥 *Powered by DEMONS-TECH*\n` +
        `© ${new Date().getFullYear()} ${owner}`;

      await sock.sendMessage(
        jid,
        { text: infoText },
        { quoted: message }
      );

    } catch (error) {
      console.error('[INFO ERROR]:', error);

      await sock.sendMessage(
        jid,
        { text: '❌ Yon erè rive pandan m ap montre enfòmasyon bot la.' },
        { quoted: message }
      );
    }
  }
};