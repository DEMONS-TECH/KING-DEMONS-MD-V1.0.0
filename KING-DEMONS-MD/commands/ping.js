/**
 * COMMAND: PING
 * FUNCTION:
 * Verifye si KING DEMONS MD aktif epi mezire
 * tan li pran pou reponn yon mesaj.
 */

module.exports = {
  name: 'ping',
  aliases: ['p', 'speedtest'],
  description: 'Verifye vitès repons bot la.',
  category: 'general',

  execute: async (context) => {
    const { sock, jid, message } = context;

    try {
      const start = Date.now();

      const sent = await sock.sendMessage(
        jid,
        { text: '🏓 KING DEMONS MD ap teste vitès li...' },
        { quoted: message }
      );

      const latency = Date.now() - start;

      await sock.sendMessage(jid, {
        text:
          `👑 *KING DEMONS MD — PING*\n\n` +
          `🏓 Status: ONLINE\n` +
          `⚡ Response: ${latency} ms\n` +
          `🤖 Bot: KING DEMONS MD\n\n` +
          `© DEMONS-TECH`
      }, { quoted: sent });

    } catch (error) {
      console.error('[PING ERROR]:', error);

      await sock.sendMessage(jid, {
        text: '❌ Erè pandan tès vitès la. Eseye ankò.'
      }, { quoted: message });
    }
  }
};