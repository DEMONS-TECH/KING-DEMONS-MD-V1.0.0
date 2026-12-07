/**
 * COMMAND: ADD
 * FUNCTION:
 * Ajoute yon nouvo patisipan nan yon gwoup WhatsApp.
 *
 * RESTRICTIONS:
 * - Mache sèlman nan gwoup.
 * - Moun ki itilize kòmand lan dwe admin.
 * - Bot la dwe admin tou.
 * - WhatsApp ka mande moun nan aksepte yon envitasyon
 *   olye li ajoute li dirèkteman.
 */

async function addCommand(context) {
  const {
    sock,
    jid,
    sender,
    message,
    args
  } = context;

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

    // Rekipere nimewo a.
    const number = (args[0] || '').replace(/\D/g, '');

    if (number.length < 7 || number.length > 15) {
      await sock.sendMessage(
        jid,
        {
          text:
            '❌ Mete yon nimewo WhatsApp ki valab.\n\n' +
            'Egzanp: `.add 509XXXXXXXX`'
        },
        { quoted: message }
      );
      return;
    }

    const target = `${number}@s.whatsapp.net`;

    // Jwenn enfòmasyon gwoup la.
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

    // Verifye admin ki voye kòmand lan.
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
        { text: '⛔ Se administratè gwoup la sèlman ki ka ajoute manm.' },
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
        { text: '⛔ Bot la dwe administratè pou ajoute yon manm.' },
        { quoted: message }
      );
      return;
    }

    // Verifye si nimewo a deja nan gwoup la.
    const alreadyMember = participants.some(
      participant =>
        participant.id.split('@')[0] === number
    );

    if (alreadyMember) {
      await sock.sendMessage(
        jid,
        { text: '⚠️ Nimewo sa a deja nan gwoup la.' },
        { quoted: message }
      );
      return;
    }

    // Eseye ajoute patisipan an.
    const result = await sock.groupParticipantsUpdate(
      jid,
      [target],
      'add'
    );

    const addResult = result?.[0];

    if (addResult?.status === '200') {
      await sock.sendMessage(
        jid,
        {
          text:
            `✅ Demann pou ajoute +${number} la trete.\n\n` +
            `👑 KING DEMONS MD`
        },
        { quoted: message }
      );
    } else {
      await sock.sendMessage(
        jid,
        {
          text:
            `⚠️ WhatsApp pa konfime adisyon dirèk +${number} la.\n` +
            `Rezilta: ${addResult?.status || 'Enkoni'}\n\n` +
            `Moun nan ka bezwen resevwa yon lyen envitasyon.`
        },
        { quoted: message }
      );
    }

  } catch (error) {
    console.error('[ADD ERROR]:', error);

    await sock.sendMessage(
      jid,
      {
        text:
          '❌ Pa kapab ajoute nimewo sa a.\n' +
          'Verifye nimewo a, dwa administratè bot la ak restriksyon WhatsApp yo.'
      },
      { quoted: message }
    );
  }
}

module.exports = {
  name: 'add',
  aliases: ['ajoute', 'invite'],
  description: 'Ajoute yon nouvo manm nan gwoup la.',
  category: 'group',
  execute: addCommand
};