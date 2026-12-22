'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.PANEL_DATA_DIR
    ? path.resolve(process.env.PANEL_DATA_DIR)
    : path.resolve(__dirname, '../panel/data');

const ACCESS_FILE = path.join(DATA_DIR, 'panel-access.json');

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

// Chak nimewo WhatsApp ap gen pwòp token sesyon pa li.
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

function generateCode() {
    let code = '';

    for (let i = 0; i < CODE_LENGTH; i++) {
        code += CODE_CHARS[
            crypto.randomInt(0, CODE_CHARS.length)
        ];
    }

    return code;
}

/**
 * Kòmanse oswa renouvle sesyon aksè yon nimewo WhatsApp.
 * Sa pa efase kòd lòt nimewo yo.
 */
function beginConnectionSession(connectionId) {
    const id = normalizeSessionId(connectionId);

    const token = crypto.randomBytes(32).toString('hex');

    activeSessions.set(id, token);

    // Retire sèlman ansyen kòd nimewo sa a.
    const records = readRecords().filter(
        record => record.connectionId !== id
    );

    writeRecords(records);

    console.log(`[PANEL ACCESS] Session started: ${id}`);

    return token;
}

/**
 * Anile sesyon yon sèl nimewo WhatsApp.
 */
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

/**
 * Verifye si token sesyon an toujou aktif.
 */
function isSessionActive(sessionToken) {
    if (!sessionToken) return false;

    return Array.from(activeSessions.values()).some(
        token => token === sessionToken
    );
}

/**
 * Kreye yon kòd aksè pou nimewo WhatsApp ki mande a.
 */
function createAccessCode(jid, connectionId) {
    const id = normalizeSessionId(connectionId);
    const userJid = normalizeJid(jid);

    const sessionToken = activeSessions.get(id);

    if (!sessionToken) {
        throw new Error(
            'Sesyon WhatsApp sa a poko aktive pou Settings.'
        );
    }

    let records = readRecords();

    // Yon sèl kòd aktif pou menm itilizatè a nan menm bot la.
    records = records.filter(record =>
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

/**
 * Verifye kòd la epi itilize li yon sèl fwa.
 */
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

    const index = records.findIndex(record => {
        if (
            typeof record.codeHash !== 'string' ||
            !record.sessionId ||
            !isSessionActive(record.sessionId)
        ) {
            return false;
        }

        const storedHash = Buffer.from(
            record.codeHash,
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

    if (index === -1) return null;

    const record = records[index];

    // Kòd la pa kapab itilize de fwa.
    records.splice(index, 1);
    writeRecords(records);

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