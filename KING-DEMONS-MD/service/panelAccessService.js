
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.PANEL_DATA_DIR
    ? path.resolve(process.env.PANEL_DATA_DIR)
    : path.resolve(__dirname, '../panel/data');

const ACCESS_FILE = path.join(DATA_DIR, 'panel-access.json');

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const NUMBERS = '23456789';
const CODE_LENGTH = 6;

const activeSessions = new Map();

function ensureDataDirectory() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readRecords() {
    ensureDataDirectory();

    if (!fs.existsSync(ACCESS_FILE)) return [];

    try {
        const data = JSON.parse(
            fs.readFileSync(ACCESS_FILE, 'utf8')
        );

        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error('[PANEL ACCESS] Read error:', error.message);
        return [];
    }
}

function writeRecords(records) {
    ensureDataDirectory();

    const temporaryFile = `${ACCESS_FILE}.tmp`;

    fs.writeFileSync(
        temporaryFile,
        JSON.stringify(records, null, 2),
        'utf8'
    );

    fs.renameSync(temporaryFile, ACCESS_FILE);
}

function hashCode(code) {
    return crypto
        .createHash('sha256')
        .update(String(code).toUpperCase())
        .digest('hex');
}

function normalizeJid(jid) {
    if (typeof jid !== 'string') {
        throw new Error('JID itilizatè a pa valab.');
    }

    const value = jid.trim();

    if (
        !value ||
        value.length > 150 ||
        !value.includes('@') ||
        value.endsWith('@g.us') ||
        value === 'status@broadcast'
    ) {
        throw new Error('JID itilizatè a pa valab.');
    }

    return value;
}

function normalizeSessionId(sessionId) {
    const id = String(sessionId || '').trim();

    if (!id || id.length > 150) {
        throw new Error('ID sesyon WhatsApp la pa valab.');
    }

    return id;
}

// 6 karaktè: omwen yon lèt ak yon chif.
function generateCode() {
    const code = [
        LETTERS[crypto.randomInt(0, LETTERS.length)],
        NUMBERS[crypto.randomInt(0, NUMBERS.length)]
    ];

    const allChars = LETTERS + NUMBERS;

    while (code.length < CODE_LENGTH) {
        code.push(
            allChars[crypto.randomInt(0, allChars.length)]
        );
    }

    // Melanje karaktè yo.
    for (let i = code.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [code[i], code[j]] = [code[j], code[i]];
    }

    return code.join('');
}

function beginConnectionSession(connectionId) {
    const id = normalizeSessionId(connectionId);
    const token = crypto.randomBytes(32).toString('hex');

    activeSessions.set(id, token);

    const records = readRecords().filter(
        record => record.connectionId !== id
    );

    writeRecords(records);

    console.log(`[PANEL ACCESS] Session started: ${id}`);

    return token;
}

function invalidateConnectionSession(connectionId) {
    const id = normalizeSessionId(connectionId);

    activeSessions.delete(id);

    const records = readRecords().filter(
        record => record.connectionId !== id
    );

    writeRecords(records);

    console.log(`[PANEL ACCESS] Session invalidated: ${id}`);

    return true;
}

function isSessionActive(sessionToken) {
    if (!sessionToken) return false;

    return Array.from(activeSessions.values()).some(
        token => token === sessionToken
    );
}

function createAccessCode(jid, connectionId) {
    const id = normalizeSessionId(connectionId);
    const userJid = normalizeJid(jid);

    const sessionToken = activeSessions.get(id);

    if (!sessionToken) {
        throw new Error(
            'Sesyon WhatsApp sa a poko aktive pou Settings.'
        );
    }

    let records = readRecords().filter(record =>
        !(
            record.connectionId === id &&
            record.jid === userJid
        )
    );

    let code;
    let codeHash;
    let attempts = 0;

    do {
        code = generateCode();
        codeHash = hashCode(code);
        attempts++;

        if (attempts > 100) {
            throw new Error('Pa kapab kreye kòd aksè a.');
        }
    } while (
        records.some(record => record.codeHash === codeHash)
    );

    records.push({
        codeHash,
        jid: userJid,
        connectionId: id,
        sessionId: sessionToken,
        createdAt: Date.now()
    });

    writeRecords(records);

    return {
        code,
        jid: userJid,
        connectionId: id,
        sessionId: sessionToken
    };
}

// Kòd la rete valab epi li kapab verifye plizyè fwa.

function redeemAccessCode(inputCode) {
    if (
        typeof inputCode !== 'string' ||
        !/^[A-HJ-NP-Z2-9]{6}$/i.test(inputCode.trim())
    ) {
        return null;
    }

    const suppliedHash = Buffer.from(
        hashCode(inputCode.trim()),
        'hex'
    );

    const records = readRecords();

    const record = records.find(item => {
        if (
            typeof item.codeHash !== 'string' ||
            !item.sessionId ||
            !isSessionActive(item.sessionId)
        ) {
            return false;
        }

        const storedHash = Buffer.from(
            item.codeHash,
            'hex'
        );

        return (
            storedHash.length === suppliedHash.length &&
            crypto.timingSafeEqual(
                storedHash,
                suppliedHash
            )
        );
    });

    if (!record) return null;

    // Pa efase kòd la: li rete valab pandan sesyon WhatsApp la aktif.
    return {
        jid: record.jid,
        connectionId: record.connectionId,
        sessionId: record.sessionId
    };
}

function revokeUserCodes(jid, connectionId) {
    const userJid = normalizeJid(jid);
    const id = normalizeSessionId(connectionId);

    const records = readRecords().filter(record =>
        !(
            record.jid === userJid &&
            record.connectionId === id
        )
    );

    writeRecords(records);

    return true;
}

module.exports = {
    beginConnectionSession,
    invalidateConnectionSession,
    isSessionActive,
    createAccessCode,
    redeemAccessCode,
    revokeUserCodes
};
