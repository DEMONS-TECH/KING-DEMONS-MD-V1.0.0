
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.PANEL_DATA_DIR
    ? path.resolve(process.env.PANEL_DATA_DIR)
    : path.resolve(__dirname, '../panel/data');

const ACCESS_FILE = path.join(DATA_DIR, 'panel-access.json');
const ACTIVE_SESSION_FILE = path.join(DATA_DIR, 'panel-active-session.json');

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

function ensureDataDirectory() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readActiveSessionId() {
    try {
        ensureDataDirectory();

        if (!fs.existsSync(ACTIVE_SESSION_FILE)) {
            return null;
        }

        const data = JSON.parse(
            fs.readFileSync(ACTIVE_SESSION_FILE, 'utf8')
        );

        return typeof data.sessionId === 'string'
            ? data.sessionId
            : null;
    } catch (error) {
        console.error('[PANEL ACCESS] Session read error:', error.message);
        return null;
    }
}

function writeActiveSessionId(sessionId) {
    ensureDataDirectory();

    const temporaryFile = `${ACTIVE_SESSION_FILE}.tmp`;

    fs.writeFileSync(
        temporaryFile,
        JSON.stringify({
            sessionId,
            updatedAt: Date.now()
        }, null, 2),
        'utf8'
    );

    fs.renameSync(temporaryFile, ACTIVE_SESSION_FILE);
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
 * Rele lè WhatsApp konekte avèk siksè.
 * ID sesyon an estoke sou disk pou bot ak panel
 * kapab jwenn menm ID a nan de pwosesis diferan.
 */
function beginConnectionSession() {
    const sessionId = crypto.randomBytes(32).toString('hex');

    // Anile ansyen kòd yo.
    writeRecords([]);

    // Sove nouvo sesyon an pou toude pwosesis yo.
    writeActiveSessionId(sessionId);

    console.log('[PANEL ACCESS] New WhatsApp session started.');

    return sessionId;
}

/**
 * Rele lè WhatsApp dekonekte.
 */
function invalidateConnectionSession() {
    writeActiveSessionId(null);
    writeRecords([]);

    console.log('[PANEL ACCESS] WhatsApp session invalidated.');
}

/**
 * Verifye si yon sesyon panel koresponn
 * ak sesyon WhatsApp ki aktif la.
 */
function isSessionActive(sessionId) {
    const activeSessionId = readActiveSessionId();

    return Boolean(
        sessionId &&
        activeSessionId &&
        sessionId === activeSessionId
    );
}

/**
 * Kreye yon kòd inik pou yon itilizatè.
 */
function createAccessCode(jid) {
    const activeSessionId = readActiveSessionId();

    if (!activeSessionId) {
        throw new Error('Bot la pa konekte ak WhatsApp.');
    }

    const userJid = normalizeJid(jid);

    let records = readRecords();

    // Yon sèl kòd aktif pou chak itilizatè.
    records = records.filter(
        record => record.jid !== userJid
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
        sessionId: activeSessionId,
        createdAt: Date.now()
    });

    writeRecords(records);

    return {
        code,
        jid: userJid,
        sessionId: activeSessionId
    };
}

/**
 * Verifye kòd la epi itilize li yon sèl fwa.
 */
function redeemAccessCode(inputCode) {
    const activeSessionId = readActiveSessionId();

    if (!activeSessionId) return null;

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
            record.sessionId !== activeSessionId ||
            typeof record.codeHash !== 'string'
        ) {
            return false;
        }

        const storedHash = Buffer.from(
            record.codeHash,
            'hex'
        );

        return (
            storedHash.length === suppliedHash.length &&
            crypto.timingSafeEqual(storedHash, suppliedHash)
        );
    });

    if (index === -1) return null;

    const record = records[index];

    // Kòd la pa kapab sèvi yon dezyèm fwa.
    records.splice(index, 1);
    writeRecords(records);

    return {
        jid: record.jid,
        sessionId: record.sessionId
    };
}

function revokeUserCodes(jid) {
    const userJid = normalizeJid(jid);

    const records = readRecords().filter(
        record => record.jid !== userJid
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
