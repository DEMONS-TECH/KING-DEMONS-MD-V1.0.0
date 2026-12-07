/**
 * COMMAND: DEMOTE
 * FUNCTION:
 * Retire dwa administratè yon manm nan gwoup la.
 *
 * RESTRICTIONS:
 * - Mache sèlman nan gwoup.
 * - Moun ki itilize kòmand lan dwe admin.
 * - Bot la dwe admin tou.
 * - Sib la dwe yon administratè.
 */

async function demoteCommand(context) {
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
            '❌ Mansyone administratè ou vle retire dwa li a.\n\n' +
            'Egzanp: `.demote @509XXXXXXXX`'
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
        { text: '⛔ Bot la dwe administratè pou retire dwa admin.' },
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

    // Verifye si sib la se admin.
    if (!targetParticipant.admin) {
      await sock.sendMessage(
        jid,
        { text: '⚠️ Moun sa a pa administratè.' },
        { quoted: message }
      );
      return;
    }

    // Retire dwa administratè a.
    await sock.groupParticipantsUpdate(
      jid,
      [targetParticipant.id],
      'demote'
    );

    await sock.sendMessage(
      jid,
      {
        text:
          `✅ @${targetNumber} pa administratè ankò.\n\n` +
          `👑 KING DEMONS MD`,
        mentions: [targetParticipant.id]
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[DEMOTE ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Erè pandan retire dwa administratè a.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'demote',
  aliases: ['removeadmin', 'unadmin'],
  description: 'Retire dwa administratè yon manm.',
  category: 'group',
  execute: demoteCommand
};