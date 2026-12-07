/**
 * COMMAND: CLAIM
 * FUNCTION:
 * Pèmèt yon itilizatè soumèt yon demann
 * pou reklame yon rekonpans parennaj.
 *
 * REMAK:
 * Vèsyon sa a verifye si itilizatè a bay yon kòd.
 * Validasyon ak atribisyon rekonpans mande baz done.
 */

async function claimCommand(context) {
  const {
    sock,
    jid,
    sender,
    message,
    args
  } = context;

  try {
    const referralCode = args
      .join(' ')
      .trim()
      .toUpperCase();

    if (!sender) {
      await sock.sendMessage(
        jid,
        { text: '❌ Mwen pa kapab idantifye kont ou.' },
        { quoted: message }
      );
      return;
    }

    if (!referralCode) {
      await sock.sendMessage(
        jid,
        {
          text:
            `👑 *KING DEMONS MD — CLAIM*\n\n` +
            `Pou soumèt yon demann, itilize:\n` +
            `\`.claim KÒD_REFERANS\`\n\n` +
            `Egzanp:\n` +
            `\`.claim KD-12345678AB\`\n\n` +
            `⚠️ Reklamasyon yo poko valide otomatikman.`
        },
        { quoted: message }
      );
      return;
    }

    if (!/^KD-[A-F0-9]{8,10}$/.test(referralCode)) {
      await sock.sendMessage(
        jid,
        {
          text:
            '❌ Fòma kòd referans lan pa kòrèk.\n\n' +
            'Egzanp: `.claim KD-12345678AB`'
        },
        { quoted: message }
      );
      return;
    }

    const userNumber = sender.split('@')[0];

    const response =
      `👑 *KING DEMONS MD — CLAIM REQUEST*\n` +
      `━━━━━━━━━━━━━━━━━━\n\n` +
      `👤 *Itilizatè:* ${userNumber}\n` +
      `🎟️ *Kòd soumèt:* ${referralCode}\n` +
      `📋 *Status:* An atant\n\n` +
      `⚠️ Demann ou an resevwa nan sesyon sa a, ` +
      `men li poko anrejistre oswa verifye nan baz done.\n\n` +
      `Pa gen okenn rekonpans ki valide pou kounye a.\n\n` +
      `🔥 Powered by DEMONS-TECH`;

    await sock.sendMessage(
      jid,
      { text: response },
      { quoted: message }
    );

  } catch (error) {
    console.error('[CLAIM ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Yon erè rive pandan demann reklamasyon an.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'claim',
  aliases: ['redeem', 'reclamer'],
  description: 'Soumèt yon demann reklamasyon parennaj.',
  category: 'referral',
  execute: claimCommand
};