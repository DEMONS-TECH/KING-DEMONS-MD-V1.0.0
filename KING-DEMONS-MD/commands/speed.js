/**
 * COMMAND: SPEED
 * FUNCTION:
 * Mezire tan bot la pran pou voye yon repons
 * apre li fin resevwa kòmand lan.
 */

module.exports = {
  name: 'speed',
  aliases: ['latency', 'vitesse'],
  description: 'Mezire vitès repons bot la.',
  category: 'general',

  execute: async (context) => {
    const { sock, jid, message } = context;

    try {
      const start = Date.now();

      const sentMessage = await sock.sendMessage(
        jid,
        { text: '⚡ KING DEMONS MD ap mezire vitès li...' },
        { quoted: message }
      );

      const end = Date.now();
      const latency = end - start;

      let performance;

      if (latency < 500) {
        performance = '🚀 Ekselan';
      } else if (latency < 1000) {
        performance = '✅ Bon';
      } else if (latency < 2000) {
        performance = '⚠️ Mwayen';
      } else {
        performance = '🐢 Ralanti';
      }

      await sock.sendMessage(
        jid,
        {
          text:
            `👑 *KING DEMONS MD — SPEED TEST*\n` +
            `━━━━━━━━━━━━━━━━━━\n\n` +
            `⚡ Response time: *${latency} ms*\n` +
            `📊 Performance: ${performance}\n` +
            `🟢 Status: ONLINE\n\n` +
            `🔥 Powered by DEMONS-TECH`
        },
        { quoted: sentMessage }
      );

    } catch (error) {
      console.error('[SPEED ERROR]:', error);

      await sock.sendMessage(
        jid,
        { text: '❌ Erè pandan mezi vitès la.' },
        { quoted: message }
      );
    }
  }
};