
'use strict';

class ViewOnceService {
    unwrapMessage(message) {
        let current = message;
        let attempts = 0;
        let wrapped = false;

        while (current && attempts < 8) {
            if (
                current.viewOnceMessage ||
                current.viewOnceMessageV2 ||
                current.viewOnceMessageV2Extension
            ) {
                wrapped = true;
                current =
                    current.viewOnceMessage?.message ||
                    current.viewOnceMessageV2?.message ||
                    current.viewOnceMessageV2Extension?.message;
                attempts++;
                continue;
            }

            if (current.ephemeralMessage?.message) {
                current = current.ephemeralMessage.message;
                attempts++;
                continue;
            }

            break;
        }

        if (!current) return { isViewOnce: false };

        if (current.imageMessage && (
            wrapped || current.imageMessage.viewOnce === true
        )) {
            return { isViewOnce: true, type: 'Foto' };
        }

        if (current.videoMessage && (
            wrapped || current.videoMessage.viewOnce === true
        )) {
            return { isViewOnce: true, type: 'Videyo' };
        }

        return { isViewOnce: false };
    }

    getQuotedMessage(message) {
        let current = message?.message;
        let attempts = 0;

        while (current && attempts < 8) {
            const context =
                current.extendedTextMessage?.contextInfo ||
                current.imageMessage?.contextInfo ||
                current.videoMessage?.contextInfo;

            if (context?.quotedMessage) {
                return context.quotedMessage;
            }

            current =
                current.ephemeralMessage?.message ||
                current.viewOnceMessage?.message ||
                current.viewOnceMessageV2?.message;

            attempts++;
        }

        return null;
    }

    async handleCommand({ sock, message, jid, commandName }) {
        if (!sock || !message || !jid) return;

        const command = String(commandName || '').toLowerCase();

        if (command !== 'vo' && command !== 'vo2') return;

        if (command === 'vo' && jid.endsWith('@g.us')) {
            return sock.sendMessage(jid, {
                text: '❌ Kòmand .vo fèt pou DM sèlman. Itilize .vo2 pou menm chat la.'
            }, { quoted: message });
        }

        const quoted = this.getQuotedMessage(message);

        if (!quoted) {
            return sock.sendMessage(jid, {
                text: '❌ Reponn sou mesaj View Once la avan ou itilize kòmand lan.'
            }, { quoted: message });
        }

        const result = this.unwrapMessage(quoted);

        if (!result.isViewOnce) {
            return sock.sendMessage(jid, {
                text: '⚠️ Mesaj ou reponn lan pa idantifye kòm View Once.'
            }, { quoted: message });
        }

        const destination = command === 'vo'
            ? message.key.participant || message.key.remoteJid
            : jid;

        const notice =
            '🔒 *KING DEMONS MD — VIEW ONCE*\n\n' +
            '✅ Yon mesaj View Once te idantifye.\n' +
            `📁 Kalite: ${result.type}\n\n` +
            'Bot la pa kontoune pwoteksyon View Once la. ' +
            'Tanpri mande moun ki voye medya a pou voye li ankò kòm yon mesaj nòmal.';

        return sock.sendMessage(destination, { text: notice });
    }
}

module.exports = new ViewOnceService();
