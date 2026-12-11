/**
 * COMMAND: HIDETAG
 * FUNCTION:
 * Voye yon mesaj ak mansyon tout manm gwoup la.
 *
 * RESTRICTIONS:
 * - Mache sèlman nan gwoup.
 * - Moun ki itilize kòmand lan dwe admin.
 * - Bot la dwe admin tou.
 */

async function hidetagCommand(context) {
  const {
    sock,
    jid,
    sender,
    message,
    args
  } = context;

  try {
    // Verifye si mesaj la soti nan yon gwoup.
    if (!jid.endsWith('@g.us')) {
      await sock.sendMessage(
        jid,
        { text: '❌ Kòmand sa a mache sèlman nan gwoup.' },
        { quoted: message }
      );
      return;
    }

    // Jwenn enfòmasyon gwoup la.
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

    // Verifye administratè ki voye kòmand lan.
    const senderNumber = sender.split('@')[0];

    const senderParticipant = participants.find(
      participant =>
        participant.id.split('@')[0] === senderNumber
    );

    const isSenderAdmin =
      senderParticipant?.admin === 'admin' ||
      senderParticipant?.admin === 'superadmin';

    if (!isSenderAdmin) {
      await sock.sendMessage(
        jid,
        { text: '⛔ Se administratè yo sèlman ki ka itilize kòmand sa a.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si bot la se admin.
    const botNumber = sock.user.id
      .split(':')[0]
      .split('@')[0];

    const botParticipant = participants.find(
      participant =>
        participant.id.split('@')[0] === botNumber
    );

    const isBotAdmin =
      botParticipant?.admin === 'admin' ||
      botParticipant?.admin === 'superadmin';

    if (!isBotAdmin) {
      await sock.sendMessage(
        jid,
        { text: '⛔ Bot la dwe administratè pou itilize fonksyon sa a.' },
        { quoted: message }
      );
      return;
    }

    // Prepare mesaj la.
    const customMessage = args.join(' ').trim();

    const text = customMessage ||
      '📢 Administrasyon an ap mande atansyon tout manm yo.';

    // Kreye lis mansyon yo.
    const mentions = participants.map(
      participant => participant.id
    );

    // Voye mesaj hidetag la.
    await sock.sendMessage(
      jid,
      {
        text,
        mentions
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[HIDETAG ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan hidetag la t ap egzekite.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'hidetag',
  aliases: ['htag', 'notifyall'],
  description: 'Voye yon mesaj ak mansyon tout manm yo.',
  category: 'group',
  execute: hidetagCommand
};
