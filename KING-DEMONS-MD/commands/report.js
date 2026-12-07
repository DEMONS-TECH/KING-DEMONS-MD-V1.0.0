const config = require('../src/config');

async function reportCommand(context) {
    const { sock, jid, sender, args, pushName } = context;

    const reportText = args.join(' ').trim();

    if (!reportText) {
        return sock.sendMessage(jid, {
            text:
                '📩 *RAPÒTE YON PWOBLÈM*\n\n' +
                'Itilizasyon:\n' +
                '.report deskripsyon pwoblèm nan\n\n' +
                'Egzanp:\n' +
                '.report Kòmand .play la pa mache.'
        });
    }

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    if (!ownerNumber) {
        return sock.sendMessage(jid, {
            text: '❌ Nimewo pwopriyetè a pa konfigire.'
        });
    }

    const ownerJid = `${ownerNumber}@s.whatsapp.net`;

    const reportId = `RPT-${Date.now()}`;

    const reportMessage =
        '📩 *NOUVO RAPÒ — KING DEMONS MD*\n\n' +
        `🆔 ID: ${reportId}\n` +
        `👤 Itilizatè: ${pushName || 'San non'}\n` +
        `📱 Nimewo: ${sender || 'Enkoni'}\n` +
        `💬 Chat: ${jid}\n\n` +
        '📝 *PWOBLÈM RAPÒTE:*\n' +
        reportText +
        '\n\n' +
        '👑 DEMONS-TECH';

    try {
        await sock.sendMessage(ownerJid, {
            text: reportMessage
        });

        await sock.sendMessage(jid, {
            text:
                '✅ *RAPÒ OU A VOYE!*\n\n' +
                `🆔 Nimewo rapò: ${reportId}\n\n` +
                'Pwopriyetè KING DEMONS MD ap resevwa enfòmasyon an.\n\n' +
                'Mèsi paske ou ede nou amelyore bot la! ❤️'
        });

    } catch (error) {
        console.error('[REPORT ERROR]', error);

        return sock.sendMessage(jid, {
            text:
                '❌ Mwen pa kapab voye rapò a kounye a.\n' +
                'Eseye ankò pita.'
        });
    }
}

module.exports = {
    name: 'report',
    aliases: ['bug', 'feedback'],
    description: 'Voye yon rapò bay pwopriyetè bot la',
    category: 'General',
    execute: reportCommand
};