/**
 * COMMAND: PARRAIN
 * FUNCTION:
 * Montre sistèm parennaj KING DEMONS MD
 * epi pèmèt itilizatè a jwenn kòd referans li.
 *
 * REMAK:
 * Kòd referans lan dwe kreye epi anrejistre
 * nan yon baz done pou sistèm nan fonksyone nèt.
 */

const crypto = require('crypto');

async function parrainCommand(context) {
  const { sock, jid, sender, message } = context;

  try {
    if (!sender) {
      return sock.sendMessage(
        jid,
        { text: '❌ Mwen pa kapab idantifye itilizatè a.' },
        { quoted: message }
      );
    }

    // Kreye yon kòd referans ki baze sou nimewo itilizatè a.
    const userNumber = sender.split('@')[0];
    const hash = crypto
      .createHash('sha256')
      .update(userNumber)
      .digest('hex')
      .slice(0, 8)
      .toUpperCase();

    const referralCode = `KD-${hash}`;

    const response =
      `👑 *KING DEMONS MD — PARRAINAGE*\n` +
      `━━━━━━━━━━━━━━━━━━\n\n` +
      `👤 *Itilizatè:* @${userNumber}\n` +
      `🎟️ *Kòd parennaj ou:* ${referralCode}\n\n` +
      `📢 Pataje kòd sa a ak zanmi ou yo ` +
      `pou envite yo dekouvri KING DEMONS MD.\n\n` +
      `⚠️ Sistèm sa a poko anrejistre envitasyon ` +
      `nan baz done a. Kòd la se yon idantifyan ` +
      `pwovizwa, li pa bay rekonpans otomatik.\n\n` +
      `🔥 Powered by DEMONS-TECH`;

    await sock.sendMessage(
      jid,
      {
        text: response,
        mentions: [sender]
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[PARRAIN ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Yon erè rive nan sistèm parennaj la.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'parrain',
  aliases: ['referral', 'refer', 'parrainage'],
  description: 'Montre kòd parennaj itilizatè a.',
  category: 'referral',
  execute: parrainCommand
};