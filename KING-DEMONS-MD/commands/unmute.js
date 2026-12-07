/**
 * COMMAND: UNMUTE
 * FUNCTION:
 * Relouvri gwoup WhatsApp la pou tout manm
 * kapab voye mesaj ankò.
 *
 * RESTRICTIONS:
 * - Mache sèlman nan gwoup.
 * - Moun ki itilize kòmand lan dwe admin.
 * - Bot la dwe admin tou.
 */

async function unmuteCommand(context) {
  const { sock, jid, sender, message } = context;

  try {
    // Verifye si se yon gwoup.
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
        { text: '⛔ Se administratè yo sèlman ki ka relouvri gwoup la.' },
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
        { text: '⛔ Bot la dwe administratè pou relouvri gwoup la.' },
        { quoted: message }
      );
      return;
    }

    // Pèmèt tout manm voye mesaj ankò.
    await sock.groupSettingUpdate(jid, 'not_announcement');

    await sock.sendMessage(
      jid,
      {
        text:
          `🔓 *GROUP UNMUTED*\n\n` +
          `✅ Gwoup la relouvri avèk siksè!\n` +
          `💬 Tout manm kapab voye mesaj ankò.\n\n` +
          `👑 KING DEMONS MD\n` +
          `🔥 Powered by DEMONS-TECH`
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[UNMUTE ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan m t ap relouvri gwoup la.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'unmute',
  aliases: ['openchat', 'unlockchat'],
  description: 'Relouvri gwoup la pou tout manm pale.',
  category: 'group',
  execute: unmuteCommand
};