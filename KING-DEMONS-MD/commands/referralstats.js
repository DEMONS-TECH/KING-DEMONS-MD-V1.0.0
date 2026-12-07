/**
 * COMMAND: REFERRALSTATS
 * FUNCTION:
 * Montre estatistik pèsonèl itilizatè a
 * nan sistèm parennaj KING DEMONS MD.
 *
 * REMAK:
 * Done yo dwe soti nan baz done a.
 * Pou kounye a, kòmand sa a montre yon mesaj
 * ki endike sistèm estatistik la poko konekte.
 */

async function referralStatsCommand(context) {
  const { sock, jid, sender, message } = context;

  try {
    if (!sender) {
      await sock.sendMessage(
        jid,
        { text: '❌ Mwen pa kapab idantifye itilizatè a.' },
        { quoted: message }
      );
      return;
    }

    const userNumber = sender.split('@')[0];

    const response =
      `👑 *KING DEMONS MD — REFERRAL STATS*\n` +
      `━━━━━━━━━━━━━━━━━━\n\n` +
      `👤 *Kont:* ${userNumber}\n\n` +
      `📨 Moun envite: 0\n` +
      `✅ Envitasyon valide: 0\n` +
      `⏳ Envitasyon an atant: 0\n` +
      `🎁 Rekonpans jwenn: 0\n\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `⚠️ Sistèm estatistik la poko konekte ` +
      `ak baz done a. Chif sa yo se valè ` +
      `pwovizwa, yo pa done reyèl.\n\n` +
      `🔥 Powered by DEMONS-TECH`;

    await sock.sendMessage(
      jid,
      { text: response },
      { quoted: message }
    );

  } catch (error) {
    console.error('[REFERRALSTATS ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Pa kapab jwenn estatistik parennaj yo.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'referralstats',
  aliases: ['refstats', 'mystats'],
  description: 'Montre estatistik sistèm parennaj la.',
  category: 'referral',
  execute: referralStatsCommand
};