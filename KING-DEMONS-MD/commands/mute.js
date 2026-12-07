/**
 * COMMAND: MUTE
 * FUNCTION:
 * Fèmen gwoup WhatsApp la pou se administratè
 * sèlman ki ka voye mesaj.
 *
 * RESTRICTIONS:
 * - Mache sèlman nan gwoup.
 * - Moun ki itilize kòmand lan dwe admin.
 * - Bot la dwe admin tou.
 */

async function muteCommand(context) {
  const { sock, jid, sender, message } = context;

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
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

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
        { text: '⛔ Se administratè gwoup la sèlman ki ka fèmen gwoup la.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si bot la se admin.
    const botNumber = sock.user.id.split(':')[0].split('@')[0];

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
        { text: '⛔ Bot la dwe administratè pou fèmen gwoup la.' },
        { quoted: message }
      );
      return;
    }

    // Mete gwoup la nan mòd admin sèlman.
    await sock.groupSettingUpdate(jid, 'announcement');

    await sock.sendMessage(
      jid,
      {
        text:
          `🔒 *GROUP MUTED*\n\n` +
          `✅ Gwoup la fèmen avèk siksè.\n` +
          `👑 Se administratè sèlman ki ka voye mesaj kounye a.\n\n` +
          `Pou relouvri li: .unmute\n` +
          `🔥 KING DEMONS MD`
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[MUTE ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan m t ap fèmen gwoup la.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'mute',
  aliases: ['closechat', 'lockchat'],
  description: 'Fèmen gwoup la pou se admin sèlman ki pale.',
  category: 'group',
  execute: muteCommand
};