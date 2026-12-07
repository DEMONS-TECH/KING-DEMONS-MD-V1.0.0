/**
 * COMMAND: MYCODE
 * FUNCTION:
 * Montre kòd referans pèsonèl itilizatè a.
 *
 * REMAK:
 * Kòd la baze sou nimewo WhatsApp itilizatè a.
 * Pou yon sistèm parennaj konplè, kòd sa a
 * dwe anrejistre epi verifye nan baz done a.
 */

const crypto = require('crypto');

async function mycodeCommand(context) {
  const { sock, jid, sender, message } = context;

  try {
    if (!sender) {
      await sock.sendMessage(
        jid,
        { text: '❌ Mwen pa kapab idantifye kont WhatsApp ou.' },
        { quoted: message }
      );
      return;
    }

    const userNumber = sender.split('@')[0];

    const hash = crypto
      .createHash('sha256')
      .update(userNumber)
      .digest('hex')
      .slice(0, 10)
      .toUpperCase();

    const referralCode = `KD-${hash}`;

    const response =
      `👑 *KING DEMONS MD — MY CODE*\n` +
      `━━━━━━━━━━━━━━━━━━\n\n` +
      `👤 *Kont ou:* @${userNumber}\n\n` +
      `🎟️ *KÒD REFERANS OU*\n` +
      `\`${referralCode}\`\n\n` +
      `📢 Pataje kòd sa a ak zanmi ou yo.\n` +
      `Yo kapab itilize li pou fè referans ak ou.\n\n` +
      `⚠️ Kòd sa a poko konekte ak yon baz done ` +
      `pou valide envitasyon oswa rekonpans.\n\n` +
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
    console.error('[MYCODE ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan m ap kreye kòd referans ou.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'mycode',
  aliases: ['myref', 'code'],
  description: 'Montre kòd referans pèsonèl itilizatè a.',
  category: 'referral',
  execute: mycodeCommand
};