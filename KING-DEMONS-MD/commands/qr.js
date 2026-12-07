const QRCode = require('qrcode');

async function qrCommand(context) {
    const { sock, jid, args } = context;
    const content = args.join(' ').trim();

    if (!content) {
        return sock.sendMessage(jid, {
            text:
                '❌ Ekri tèks oswa lyen ou vle mete nan QR Code la.\n\n' +
                'Egzanp:\n' +
                '.qr https://google.com\n' +
                '.qr KING DEMONS MD'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text: '⏳ M ap kreye QR Code ou a...'
        });

        const qrBuffer = await QRCode.toBuffer(content, {
            type: 'png',
            width: 600,
            margin: 3,
            errorCorrectionLevel: 'H',
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });

        await sock.sendMessage(jid, {
            image: qrBuffer,
            mimetype: 'image/png',
            caption:
                `✅ *QR CODE KREYE AK SIKSÈ!*\n\n` +
                `📝 Kontni: ${content.length > 200
                    ? content.slice(0, 200) + '...'
                    : content}\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        console.error('[QR COMMAND]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab jenere QR Code la.'
        });
    }
}

module.exports = {
    name: 'qr',
    aliases: ['qrcode'],
    description: 'Jenere yon QR Code',
    category: 'Tools',
    execute: qrCommand
};