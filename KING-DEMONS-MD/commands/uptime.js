/**
 * COMMAND: UPTIME
 * FUNCTION:
 * Montre kantite tan KING DEMONS MD pase ap fonksyone
 * depi dènye fwa pwosesis bot la te demare.
 */

module.exports = {
  name: 'uptime',
  aliases: ['up', 'runtime'],
  description: 'Montre tan bot la ap fonksyone.',
  category: 'general',

  execute: async (context) => {
    const { sock, jid, message } = context;

    try {
      const totalSeconds = Math.floor(process.uptime());

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      const uptime =
        `${days} jou, ${hours} èdtan, ` +
        `${minutes} minit, ${seconds} segonn`;

      const response =
        `👑 *KING DEMONS MD — UPTIME*\n` +
        `━━━━━━━━━━━━━━━━━━\n\n` +
        `🟢 Status: ONLINE\n` +
        `⏱️ Tan fonksyònman:\n` +
        `*${uptime}*\n\n` +
        `⚙️ Version: 1.0.0\n` +
        `🔥 Powered by DEMONS-TECH\n\n` +
        `━━━━━━━━━━━━━━━━━━`;

      await sock.sendMessage(
        jid,
        { text: response },
        { quoted: message }
      );

    } catch (error) {
      console.error('[UPTIME ERROR]:', error);

      await sock.sendMessage(
        jid,
        { text: '❌ Pa kapab jwenn uptime bot la.' },
        { quoted: message }
      );
    }
  }
};