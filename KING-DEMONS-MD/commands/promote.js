/**
 * COMMAND: PROMOTE
 * FUNCTION:
 * Bay yon manm dwa administratè nan yon gwoup WhatsApp.
 *
 * RESTRICTIONS:
 * - Mache sèlman nan gwoup.
 * - Moun ki bay kòmand lan dwe admin.
 * - Bot la dwe admin tou.
 * - Pa kapab ankouraje yon moun ki deja admin.
 */

async function promoteCommand(context) {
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

    // Jwenn moun ki mansyone a oswa moun mesaj la reponn lan.
    const contextInfo = message.message?.extendedTextMessage
      ?.contextInfo;

    const mentioned = contextInfo?.mentionedJid || [];
    const quotedParticipant = contextInfo?.participant;

    const target = mentioned[0] || quotedParticipant;

    if (!target) {
      await sock.sendMessage(
        jid,
        {
          text:
            '❌ Mansyone moun ou vle fè admin nan.\n\n' +
            'Egzanp: `.promote @509XXXXXXXX`'
        },
        { quoted: message }
      );
      return;
    }

    // Rekipere enfòmasyon gwoup la.
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

    // Verifye moun ki bay kòmand lan.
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

    // Verifye dwa administratè bot la.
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
        { text: '⛔ Bot la dwe administratè pou fè pwomosyon sa a.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si sib la nan gwoup la.
    const targetNumber = target.split('@')[0];

    const targetParticipant = participants.find(
      participant =>
        participant.id.split('@')[0] === targetNumber
    );

    if (!targetParticipant) {
      await sock.sendMessage(
        jid,
        { text: '❌ Moun sa a pa nan gwoup la.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si moun nan deja admin.
    if (targetParticipant.admin) {
      await sock.sendMessage(
        jid,
        { text: '⚠️ Moun sa a deja administratè.' },
        { quoted: message }
      );
      return;
    }

    // Bay dwa administratè.
    await sock.groupParticipantsUpdate(
      jid,
      [targetParticipant.id],
      'promote'
    );

    await sock.sendMessage(
      jid,
      {
        text:
          `✅ @${targetNumber} vin administratè gwoup la!\n\n` +
          `👑 KING DEMONS MD`,
        mentions: [targetParticipant.id]
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[PROMOTE ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan pwomosyon administratè a.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'promote',
  aliases: ['makeadmin', 'admin'],
  description: 'Bay yon manm dwa administratè.',
  category: 'group',
  execute: promoteCommand
};