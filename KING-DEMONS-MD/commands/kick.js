/**
 * COMMAND: KICK
 * FUNCTION:
 * Retire yon manm nan yon gwoup WhatsApp.
 *
 * RESTRICTIONS:
 * - Kòmand lan mache sèlman nan gwoup.
 * - Moun ki itilize li dwe administratè.
 * - Bot la dwe administratè tou.
 * - Bot la pa dwe eseye retire tèt li.
 */

async function kickCommand(context) {
  const {
    sock,
    jid,
    sender,
    message,
    args
  } = context;

  try {
    if (!jid.endsWith('@g.us')) {
      await sock.sendMessage(
        jid,
        { text: '❌ Kòmand sa a mache sèlman nan gwoup.' },
        { quoted: message }
      );
      return;
    }

    // Idantifye moun pou retire.
    const mentioned = message.message?.extendedTextMessage
      ?.contextInfo?.mentionedJid || [];

    const quotedParticipant = message.message?.extendedTextMessage
      ?.contextInfo?.participant;

    let target = mentioned[0] || quotedParticipant;

    if (!target && args[0]) {
      const number = args[0].replace(/\D/g, '');

      if (number.length >= 7) {
        target = `${number}@s.whatsapp.net`;
      }
    }

    if (!target) {
      await sock.sendMessage(
        jid,
        {
          text:
            '❌ Ou dwe mansyone moun nan oswa reponn mesaj li.\n\n' +
            'Egzanp: `.kick @509XXXXXXXX`'
        },
        { quoted: message }
      );
      return;
    }

    // Jwenn enfòmasyon gwoup la.
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

    // Verifye dwa administratè moun ki bay kòmand lan.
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
        { text: '⛔ Bot la dwe administratè pou retire yon manm.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si moun nan egziste nan gwoup la.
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

    // Pa retire administratè san yon chanjman wòl anvan.
    if (targetParticipant.admin) {
      await sock.sendMessage(
        jid,
        { text: '⛔ Ou pa kapab retire yon administratè dirèkteman.' },
        { quoted: message }
      );
      return;
    }

    // Egzekite retire manm nan.
    await sock.groupParticipantsUpdate(
      jid,
      [targetParticipant.id],
      'remove'
    );

    await sock.sendMessage(
      jid,
      {
        text:
          `✅ @${targetNumber} retire nan gwoup la.\n\n` +
          `👑 KING DEMONS MD`,
        mentions: [targetParticipant.id]
      },
      { quoted: message }
    );

  } catch (error) {
    console.error('[KICK ERROR]:', error);

    await sock.sendMessage(
      jid,
      { text: '❌ Yon erè rive pandan m t ap retire manm nan.' },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'kick',
  aliases: ['remove', 'retire'],
  description: 'Retire yon manm nan gwoup la.',
  category: 'group',
  execute: kickCommand
};