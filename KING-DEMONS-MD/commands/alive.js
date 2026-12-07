/**
 * COMMAND: ALIVE
 * FUNCTION:
 * Montre si KING DEMONS MD aktif epi bay
 * enfòmasyon debaz sou bot la.
 */

const config = require('../src/config');

module.exports = {
  name: 'alive',
  aliases: ['online', 'statusbot'],
  description: 'Verifye si bot la aktif.',
  category: 'general',

  execute: async (context) => {
    const { sock, jid, message, pushName } = context;

    try {
      const botName = config.BOT_NAME || 'KING DEMONS MD';
      const version = config.BOT_VERSION || '1.0.0';
      const owner = config.OWNER_NAME || 'DEMONS-TECH';

      const uptimeSeconds = Math.floor(process.uptime());

      const days = Math.floor(uptimeSeconds / 86400);
      const hours = Math.floor((uptimeSeconds % 86400) / 3600);
      const minutes = Math.floor((uptimeSeconds % 3600) / 60);
      const seconds = uptimeSeconds % 60;

      const uptime =
        `${days} jou, ${hours} è, ` +
        `${minutes} min, ${seconds} seg`;

      const text =
        `👑 *${botName}*\n\n` +
        `✅ Status: ONLINE\n` +
        `⚙️ Version: ${version}\n` +
        `⏱️ Uptime: ${uptime}\n` +
        `👨‍💻 Developer: ${owner}\n` +
        `👤 Requested by: ${pushName || 'User'}\n\n` +
        `🔥 KING DEMONS MD ap fonksyone nòmalman!\n\n` +
        `© DEMONS-TECH`;

      await sock.sendMessage(
        jid,
        { text },
        { quoted: message }
      );

    } catch (error) {
      console.error('[ALIVE ERROR]:', error);

      await sock.sendMessage(
        jid,
        { text: '❌ Pa kapab jwenn enfòmasyon sou bot la.' },
        { quoted: message }
      );
    }
  }
};