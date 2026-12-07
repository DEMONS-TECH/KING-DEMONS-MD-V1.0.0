/**
 * COMMAND: RUNTIME
 * FUNCTION:
 * Montre tan KING DEMONS MD ap fonksyone
 * depi dènye demaraj pwosesis la.
 */

async function runtimeCommand(context) {
  const { sock, jid, message } = context;

  try {
    const totalSeconds = Math.floor(process.uptime());

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const response =
      `👑 *KING DEMONS MD — RUNTIME*\n` +
      `━━━━━━━━━━━━━━━━━━\n\n` +
      `🟢 Status: ONLINE\n\n` +
      `📅 Jou: ${days}\n` +
      `⏰ Èdtan: ${hours}\n` +
      `⏳ Minit: ${minutes}\n` +
      `⌛ Segonn: ${seconds}\n\n` +
      `⚙️ Total: ${days}d ${hours}h ${minutes}m ${seconds}s\n\n` +
      `🔥 Powered by DEMONS-TECH`;

    await sock.sendMessage(
      jid,
      { text: response },
      { quoted: message }
    );

  } catch (error) {
    console.error('[RUNTIME ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan rekiperasyon tan fonksyònman an.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'runtime',
  aliases: ['run', 'botruntime'],
  description: 'Montre tan fonksyònman bot la.',
  category: 'general',
  execute: runtimeCommand
};