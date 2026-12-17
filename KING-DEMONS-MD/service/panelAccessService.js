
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

// ID sesyon WhatsApp ki aktif kounye a.
let activeConnectionSessionId = null;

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
 * Kreye yon nouvo ID sesyon epi anile ansyen kòd yo.
 */
function beginConnectionSession() {
    activeConnectionSessionId = crypto
        .randomBytes(32)
        .toString('hex');

    // Tout kòd ansyen sesyon an vin pa valab.
    writeRecords([]);

    console.log('[PANEL ACCESS] New WhatsApp session started.');

    return activeConnectionSessionId;
}

/**
 * Rele lè WhatsApp dekonekte.
 * Anile tout kòd ki te kreye nan sesyon sa a.
 */
function invalidateConnectionSession() {
    activeConnectionSessionId = null;

    writeRecords([]);

    console.log('[PANEL ACCESS] WhatsApp session invalidated.');
}

/**
 * Verifye si yon sesyon panel toujou koresponn
 * ak sesyon WhatsApp ki aktif la.
 */
function isSessionActive(sessionId) {
    return Boolean(
        sessionId &&
        activeConnectionSessionId &&
        sessionId === activeConnectionSessionId
    );
}

/**
 * Kreye yon kòd inik pou yon itilizatè.
 */
function createAccessCode(jid) {
    if (!activeConnectionSessionId) {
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
        sessionId: activeConnectionSessionId,
        createdAt: Date.now()
    });

    writeRecords(records);

    return {
        code,
        jid: userJid,
        sessionId: activeConnectionSessionId
    };
}

/**
 * Verifye kòd la epi itilize li yon sèl fwa.
 */
function redeemAccessCode(inputCode) {
    if (!activeConnectionSessionId) return null;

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
            record.sessionId !== activeConnectionSessionId ||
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
