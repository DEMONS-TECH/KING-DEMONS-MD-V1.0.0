const config = require('../src/config');

async function broadcastCommand(context) {
    const { sock, jid, sender, args } = context;

    const ownerNumber = String(config.OWNER_NUMBER || '')
        .replace(/\D/g, '');

    const senderNumber = String(sender || '')
        .split('@')[0]
        .replace(/\D/g, '');

    const isOwner =
        ownerNumber &&
        senderNumber.endsWith(ownerNumber);

    if (!isOwner) {
        return sock.sendMessage(jid, {
            text: '⛔ Se pwopriyetè bot la ki ka itilize Broadcast.'
        });
    }

    const announcement = args.join(' ').trim();

    if (!announcement) {
        return sock.sendMessage(jid, {
            text:
                '📢 *BROADCAST SETTINGS*\n\n' +
                'Itilizasyon:\n' +
                '.broadcast mesaj ou vle voye a\n\n' +
                'Egzanp:\n' +
                '.broadcast KING DEMONS MD gen yon nouvo mizajou!'
        });
    }

    try {
        await sock.sendMessage(jid, {
            text:
                '⏳ *BROADCAST AP KÒMANSE...*\n\n' +
                'Bot la ap chèche gwoup li ladan yo.'
        });

        const groups = await sock.groupFetchAllParticipating();
        const groupJids = Object.keys(groups);

        if (groupJids.length === 0) {
            return sock.sendMessage(jid, {
                text: '⚠️ Bot la pa manm okenn gwoup.'
            });
        }

        let successful = 0;
        let failed = 0;

        for (const groupJid of groupJids) {
            try {
                await sock.sendMessage(groupJid, {
                    text:
                        '📢 *KING DEMONS MD — ANONS OFISYÈL*\n\n' +
                        announcement +
                        '\n\n👑 DEMONS-TECH'
                });

                successful++;

                // Avoid sending messages too quickly.
                await new Promise(resolve =>
                    setTimeout(resolve, 1500)
                );

            } catch (error) {
                failed++;
                console.error(
                    `[BROADCAST ERROR] ${groupJid}:`,
                    error.message
                );
            }
        }

        return sock.sendMessage(jid, {
            text:
                '✅ *BROADCAST FINI!*\n\n' +
                `📨 Gwoup ki resevwa mesaj la: ${successful}\n` +
                `❌ Gwoup ki echwe: ${failed}\n` +
                `📊 Total gwoup: ${groupJids.length}\n\n` +
                '👑 KING DEMONS MD'
        });

    } catch (error) {
        console.error('[BROADCAST ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan operasyon Broadcast la.'
        });
    }
}

module.exports = {
    name: 'broadcast',
    aliases: ['bc', 'annonce'],
    description: 'Voye yon anons nan tout gwoup bot la',
    category: 'Owner',
    execute: broadcastCommand
};