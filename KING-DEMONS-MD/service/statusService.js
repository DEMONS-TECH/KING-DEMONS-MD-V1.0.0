
'use strict';

const fs = require('fs');
const path = require('path');
const {
    downloadContentFromMessage
} = require('@whiskeysockets/baileys');

const STORAGE_DIR = path.join(__dirname, '../data/statuses');
const INDEX_FILE = path.join(STORAGE_DIR, 'statuses.json');

if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

function readIndex() {
    try {
        if (!fs.existsSync(INDEX_FILE)) return [];
        return JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
    } catch (error) {
        console.error('[STATUS INDEX]', error);
        return [];
    }
}

function writeIndex(data) {
    fs.writeFileSync(INDEX_FILE, JSON.stringify(data, null, 2));
}

function getMedia(message) {
    const content = message?.message || {};

    if (content.imageMessage) {
        return {
            type: 'image',
            media: content.imageMessage
        };
    }

    if (content.videoMessage) {
        return {
            type: 'video',
            media: content.videoMessage
        };
    }

    return null;
}

async function downloadStatus(media, type) {
    const stream = await downloadContentFromMessage(media, type);
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(chunk);
    }

    return Buffer.concat(chunks);
}

async function captureStatus(message) {
    try {
        if (message?.key?.remoteJid !== 'status@broadcast') {
            return null;
        }

        const id = message.key.id;
        if (!id) return null;

        const statuses = readIndex();

        if (statuses.some(item => item.id === id)) {
            return null;
        }

        const mediaInfo = getMedia(message);

        // Status tèks sèlman pa gen fichye foto/videyo pou konsève.
        if (!mediaInfo) return null;

        const buffer = await downloadStatus(
            mediaInfo.media,
            mediaInfo.type
        );

        const extension =
            mediaInfo.type === 'image' ? 'jpg' : 'mp4';

        const filename = `${Date.now()}-${id}.${extension}`;
        const filepath = path.join(STORAGE_DIR, filename);

        fs.writeFileSync(filepath, buffer);

        const record = {
            id,
            sender: message.key.participant || 'unknown',
            type: mediaInfo.type,
            filename,
            timestamp: Number(message.messageTimestamp || Date.now())
        };

        statuses.push(record);
        writeIndex(statuses);

        console.log('[STATUS SAVED]', record.sender);

        return record;

    } catch (error) {
        console.error('[STATUS CAPTURE ERROR]', error);
        return null;
    }
}

function getLatestStatuses() {
    return readIndex()
        .filter(item =>
            fs.existsSync(path.join(STORAGE_DIR, item.filename))
        )
        .sort((a, b) => b.timestamp - a.timestamp);
}

async function sendLatestStatus(sock, jid) {
    const statuses = getLatestStatuses();

    if (!statuses.length) {
        await sock.sendMessage(jid, {
            text: '❌ Pa gen status foto oswa videyo ki anrejistre ankò.'
        });
        return false;
    }

    const status = statuses[0];
    const filepath = path.join(STORAGE_DIR, status.filename);
    const buffer = fs.readFileSync(filepath);

    const sender = status.sender.split('@')[0];

    if (status.type === 'image') {
        await sock.sendMessage(jid, {
            image: buffer,
            caption: `📸 Status anrejistre\n👤 Pibliye pa: ${sender}`
        });
    } else {
        await sock.sendMessage(jid, {
            video: buffer,
            caption: `🎥 Status anrejistre\n👤 Pibliye pa: ${sender}`
        });
    }

    return true;
}

module.exports = {
    captureStatus,
    getLatestStatuses,
    sendLatestStatus
};
