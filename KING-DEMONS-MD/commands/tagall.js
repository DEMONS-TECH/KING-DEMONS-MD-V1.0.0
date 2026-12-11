/**
 * COMMAND: TAGALL
 * FUNCTION:
 * Mansyone tout manm yon gwoup WhatsApp.
 *
 * RESTRICTIONS:
 * - Kòmand lan mache sèlman nan gwoup.
 * - Se administratè gwoup la ki kapab itilize li.
 * - Bot la dwe administratè tou.
 */

async function tagallCommand(context) {
  const {
    sock,
    jid,
    sender,
    message,
    args
  } = context;

  try {
    // Verifye si kòmand lan soti nan yon gwoup.
    if (!jid.endsWith('@g.us')) {
      await sock.sendMessage(
        jid,
        { text: '❌ Kòmand sa a mache sèlman nan gwoup.' },
        { quoted: message }
      );
      return;
    }

    // Jwenn enfòmasyon gwoup la.
    const groupMetadata = await sock.groupMetadata(jid);
    const participants = groupMetadata.participants;

    // Verifye si moun ki voye kòmand lan se admin.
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
        { text: '⛔ Se administratè gwoup la sèlman ki ka itilize kòmand sa a.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si bot la se administratè.
    const botId = sock.user.id.split(':')[0].split('@')[0];

    const botParticipant = participants.find(
      participant =>
        participant.id.split('@')[0] === botId
    );

    const isBotAdmin =
      botParticipant?.admin === 'admin' ||
      botParticipant?.admin === 'superadmin';

    if (!isBotAdmin) {
      await sock.sendMessage(
        jid,
        { text: '⛔ Bot la dwe administratè pou li itilize fonksyon sa a.' },
        { quoted: message }
      );
      return;
    }

    // Prepare mesaj la.
    const announcement = args.join(' ').trim();

    const text =
      `📢 *MESAJ POU TOUT MANM YO*\n\n` +
      `${announcement || 'Administrasyon an ap rele tout manm yo.'}\n\n` +
      `👑 *KING DEMONS MD*`;

    // Prepare lis moun pou mansyone.
    const mentions = participants.map(
      participant => participant.id
    );

    // Voye mesaj la.
    await sock.sendMessage(
      jid,
      {
        text,
        mentions
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[TAGALL ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan bot la t ap mansyone manm yo.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'tagall',
  aliases: ['everyone', 'all'],
  description: 'Mansyone tout manm gwoup la.',
  category: 'group',
  execute: tagallCommand
};
