
/* =========================================
   KING DEMONS MD V1.0.0
   SECURE CONTROL PANEL SERVER
   DEMONS-TECH
========================================= */

"use strict";

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// LOAD ENVIRONMENT VARIABLES
require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

const express = require("express");
const session = require("express-session");

const panelAccessService =
    require("../service/panelAccessService");

const commandRegistry = require("../commands");

const settingsStore =
    require("../src/settingsStore");

const panelSettingsService =
    require("../service/panelSettingsService");

const connectionManager = require("../src/connection");

const pairingAttempts = new Map();
const PAIRING_COOLDOWN = 60 * 1000;

const app = express();

// HOSTING PORT
const PORT = Number(
    process.env.PORT ||
    process.env.PANEL_PORT ||
    3000
);

const PUBLIC_DIR = path.join(__dirname, "public");
const ASSETS_DIR = path.join(__dirname, "../assets");

// DATA DIRECTORY
const LEGACY_DATA_DIR = path.join(__dirname, "data");

const DATA_DIR = process.env.PANEL_DATA_DIR
    ? path.resolve(process.env.PANEL_DATA_DIR)
    : LEGACY_DATA_DIR;

const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");
const LEGACY_SETTINGS_FILE = path.join(
    LEGACY_DATA_DIR,
    "settings.json"
);

// SECURITY CONFIGURATION
const PANEL_PASSWORD = process.env.PANEL_PASSWORD;

const OWNER_NUMBER = String(
    process.env.OWNER_NUMBER || ""
).replace(/\D/g, "");

const SESSION_SECRET = process.env.PANEL_SESSION_SECRET;

const IS_PRODUCTION =
    process.env.NODE_ENV === "production";

// CREATE DATA DIRECTORY
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// PRESERVE EXISTING SETTINGS
if (
    SETTINGS_FILE !== LEGACY_SETTINGS_FILE &&
    !fs.existsSync(SETTINGS_FILE) &&
    fs.existsSync(LEGACY_SETTINGS_FILE)
) {
    fs.copyFileSync(
        LEGACY_SETTINGS_FILE,
        SETTINGS_FILE
    );

    console.log("[PANEL] Existing settings migrated.");
}

// EXPRESS CONFIGURATION
app.disable("x-powered-by");

if (IS_PRODUCTION) {
    app.set("trust proxy", 1);
}

// MIDDLEWARE
app.use(express.json({
    limit: "20kb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "10kb"
}));

// SESSION CONFIGURATION

app.use(session({
    name: "kingdemons.sid",

    secret: SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    rolling: true,

    cookie: {
        httpOnly: true,
        secure: IS_PRODUCTION,
        sameSite: "strict",
        maxAge: 1000 * 60 * 60 * 24 * 365
    }
}));

// SETTINGS STORE
function readSettings() {
    return panelSettingsService.getSettings();
}

// CHECK WHATSAPP PANEL SESSION
function isPanelSessionActive(req) {
    if (
        !req.session ||
        req.session.isPanelUser !== true ||
        typeof req.session.panelConnectionSessionId !== "string"
    ) {
        return false;
    }

    try {
        return panelAccessService.isSessionActive(
            req.session.panelConnectionSessionId
        ) === true;

    } catch (error) {
        console.error(
            "[PANEL] Access session check error:",
            error.message
        );

        return false;
    }
}

// ADMIN AUTHENTICATION MIDDLEWARE
function requireAdmin(req, res, next) {
    if (req.session?.isAdmin === true) {
        return next();
    }

    if (req.path.startsWith("/api/")) {
        return res.status(401).json({
            success: false,
            message: "Administrator login required."
        });
    }

    return res.redirect("/login");
}

// PANEL ACCESS MIDDLEWARE
function requirePanelAccess(req, res, next) {
    if (req.session?.isAdmin === true) {
        return next();
    }

    if (isPanelSessionActive(req)) {
        return next();
    }

    if (req.path.startsWith("/api/")) {
        return res.status(401).json({
            success: false,
            authenticated: false,
            message: "A valid WhatsApp panel access code is required."
        });
    }

    return res.status(401).send(
        "Panel access expired. Please request a new access code."
    );
}

// LOGIN ATTEMPT LIMITER
const loginAttempts = new Map();

const MAX_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000;

function getClientKey(req) {
    return req.ip ||
        req.socket.remoteAddress ||
        "unknown";
}

// SAFE PASSWORD COMPARISON
function verifyPassword(input, stored) {
    if (
        typeof input !== "string" ||
        typeof stored !== "string"
    ) {
        return false;
    }

    const inputHash = crypto
        .createHash("sha256")
        .update(input)
        .digest();

    const storedHash = crypto
        .createHash("sha256")
        .update(stored)
        .digest();

    return crypto.timingSafeEqual(
        inputHash,
        storedHash
    );
}

// PANEL ACCESS CODE ATTEMPT LIMITER
const accessAttempts = new Map();

const MAX_ACCESS_ATTEMPTS = 10;
const ACCESS_LOCK_TIME = 15 * 60 * 1000;

function checkAccessAttempt(key) {
    const now = Date.now();
    const attempts = accessAttempts.get(key);

    if (attempts && attempts.blockedUntil > now) {
        return false;
    }

    if (attempts && attempts.blockedUntil <= now) {
        accessAttempts.delete(key);
    }

    return true;
}

function registerFailedAccessAttempt(key) {
    const now = Date.now();

    const current = accessAttempts.get(key) || {
        count: 0,
        blockedUntil: 0
    };

    current.count += 1;

    if (current.count >= MAX_ACCESS_ATTEMPTS) {
        current.count = 0;
        current.blockedUntil = now + ACCESS_LOCK_TIME;
    }

    accessAttempts.set(key, current);
}

// =========================================
// OWNER LOGIN PAGE
// =========================================

app.get("/login", (req, res) => {
    if (req.session?.isAdmin === true) {
        return res.redirect("/control");
    }

    return res.sendFile(
        path.join(PUBLIC_DIR, "login.html")
    );
});

// =========================================
// OWNER LOGIN API
// OWNER NUMBER + PANEL PASSWORD
// =========================================

app.post("/api/login", async (req, res) => {
    const key = getClientKey(req);
    const now = Date.now();

    const attempts = loginAttempts.get(key);

    if (attempts && attempts.blockedUntil > now) {
        return res.status(429).json({
            success: false,
            message: "Too many attempts. Try again later."
        });
    }

    if (
        !OWNER_NUMBER ||
        !PANEL_PASSWORD ||
        !SESSION_SECRET
    ) {
        return res.status(503).json({
            success: false,
            message: "Owner security is not configured."
        });
    }

    const ownerNumber = String(
        req.body?.ownerNumber || ""
    ).replace(/\D/g, "");

    const password = req.body?.password;

    if (
        ownerNumber.length < 8 ||
        ownerNumber.length > 15 ||
        typeof password !== "string" ||
        password.length === 0 ||
        password.length > 200
    ) {
        return res.status(400).json({
            success: false,
            message: "OWNER Number and Panel Password are required."
        });
    }

    const numberIsValid =
        ownerNumber.length === OWNER_NUMBER.length &&
        crypto.timingSafeEqual(
            Buffer.from(ownerNumber),
            Buffer.from(OWNER_NUMBER)
        );

    const passwordIsValid = verifyPassword(
        password,
        PANEL_PASSWORD
    );

    if (!numberIsValid || !passwordIsValid) {
        const current = attempts || {
            count: 0,
            blockedUntil: 0
        };

        current.count += 1;

        if (current.count >= MAX_ATTEMPTS) {
            current.count = 0;
            current.blockedUntil = now + LOCK_TIME;
        }

        loginAttempts.set(key, current);

        return res.status(401).json({
            success: false,
            message: "Incorrect OWNER Number or Panel Password."
        });
    }

    // LOGIN SUCCESS
    loginAttempts.delete(key);

    try {
        // PREVENT SESSION FIXATION
        await new Promise((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        req.session.isAdmin = true;

        await new Promise((resolve, reject) => {
            req.session.save(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        return res.json({
            success: true,
            message: "Login successful.",
            redirect: "/control"
        });

    } catch (error) {
        console.error(
            "[PANEL] Session error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to create administrator session."
        });
    }
});


// =========================================
// WHATSAPP ACCESS CODE REDEMPTION
// =========================================

app.post("/api/access/redeem", async (req, res) => {
    const key = getClientKey(req);

    if (!checkAccessAttempt(key)) {
        return res.status(429).json({
            success: false,
            message: "Too many attempts. Try again later."
        });
    }

    // Retrieve and normalize the WhatsApp number.
    const number = String(
        req.body?.number || ""
    ).replace(/\D/g, "");

    const code = req.body?.code;

    if (
        number.length < 8 ||
        number.length > 15
    ) {
        registerFailedAccessAttempt(key);

        return res.status(400).json({
            success: false,
            message: "Invalid WhatsApp number."
        });
    }

    if (
        typeof code !== "string" ||
        !/^[A-HJ-NP-Z2-9]{6}$/i.test(code.trim())
    ) {
        registerFailedAccessAttempt(key);

        return res.status(400).json({
            success: false,
            message: "Invalid access code."
        });
    }

    try {
        const access = await panelAccessService.redeemAccessCode(
            code.trim().toUpperCase()
        );

        if (
            !access ||
            typeof access.jid !== "string" ||
            typeof access.sessionId !== "string" ||
            !panelAccessService.isSessionActive(access.sessionId)
        ) {
            registerFailedAccessAttempt(key);

            return res.status(401).json({
                success: false,
                message: "Invalid or expired access code."
            });
        }

        // Compare the submitted number with the number
        // associated with the access code.
                const storedNumber = access.jid
            .split("@")[0]
            .split(":")[0]
            .replace(/\D/g, "");

        if (
            !storedNumber ||
            storedNumber !== number
        ) {
            registerFailedAccessAttempt(key);

            return res.status(401).json({
                success: false,
                message: "WhatsApp number and access code do not match."
            });
        }

        accessAttempts.delete(key);

        // PREVENT SESSION FIXATION
        await new Promise((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        req.session.isPanelUser = true;
        req.session.panelJid = access.jid;

        // Security token for panel access.
        req.session.panelConnectionSessionId = access.sessionId;

        // WhatsApp connection ID.
        req.session.panelConnectionId = access.connectionId;

        await new Promise((resolve, reject) => {
            req.session.save(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        return res.json({
            success: true,
            authenticated: true,
            message: "Panel access granted."
        });

    } catch (error) {
        console.error(
            "[PANEL] Access redemption error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to verify access code."
        });
    }
});

// CHECK WHATSAPP PANEL SESSION
app.get("/api/access/session", (req, res) => {
    if (req.session?.isAdmin === true) {
        return res.json({
            success: true,
            authenticated: true,
            role: "admin"
        });
    }

    if (!isPanelSessionActive(req)) {
        return res.status(401).json({
            success: false,
            authenticated: false,
            message: "Panel access expired."
        });
    }

    return res.json({
        success: true,
        authenticated: true,
        role: "whatsapp-user"
    });
});

// WHATSAPP PANEL USER LOGOUT
app.post("/api/access/logout", (req, res) => {
    if (
        !req.session ||
        req.session.isPanelUser !== true
    ) {
        return res.status(401).json({
            success: false,
            message: "No WhatsApp panel session found."
        });
    }

    req.session.destroy(error => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("kingdemons.sid");

        return res.json({
            success: true,
            message: "Panel access closed."
        });
    });
});

// ADMIN LOGOUT API
app.post("/api/logout", requireAdmin, (req, res) => {
    req.session.destroy(error => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("kingdemons.sid");

        return res.json({
            success: true,
            message: "Logged out successfully."
        });
    });
});

// =========================================
// PUBLIC CONNECTION LANDING PAGE
// =========================================

app.get("/", (req, res) => {
    if (req.session?.isAdmin === true) {
        return res.redirect("/control");
    }

    return res.sendFile(
        path.join(PUBLIC_DIR, "landing.html")
    );
});

// USER CONNECTION PAGE
app.get("/connection", (req, res) => {
    return res.redirect("/");
});

// OWNER PANEL CONTROL
app.get("/control", requireAdmin, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "index.html")
    );
});

// =========================================
// PUBLIC SETTINGS VERIFICATION PAGE
// =========================================

app.get(
    ["/setting", "/settings"],
    (req, res) => {
        return res.sendFile(
            path.join(PUBLIC_DIR, "settings.html")
        );
    }
);

// =========================================
// MULTI-SESSION WHATSAPP PAIRING
// =========================================

app.post("/api/whatsapp/pair", async (req, res) => {
    const phoneNumber = String(
        req.body?.phoneNumber || ""
    ).replace(/\D/g, "");

    if (
        phoneNumber.length < 8 ||
        phoneNumber.length > 15
    ) {
        return res.status(400).json({
            success: false,
            message: "Nimewo WhatsApp la pa valab."
        });
    }

    const clientKey = `${getClientKey(req)}:${phoneNumber}`;
    const lastAttempt = pairingAttempts.get(clientKey);

    if (
        lastAttempt &&
        Date.now() - lastAttempt < PAIRING_COOLDOWN
    ) {
        return res.status(429).json({
            success: false,
            message: "Tanpri tann anvan ou mande yon lòt kòd."
        });
    }

    try {
        pairingAttempts.set(clientKey, Date.now());

        await connectionManager.startConnection(
            phoneNumber,
            phoneNumber
        );

        req.session.pairingPhone = phoneNumber;

        await new Promise((resolve, reject) => {
            req.session.save(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        return res.json({
            success: true,
            status: "waiting",
            message: "Nou ap prepare kòd koneksyon an."
        });

    } catch (error) {
        console.error("[PAIRING START ERROR]", error);

        pairingAttempts.delete(clientKey);

        return res.status(500).json({
            success: false,
            message: "Nou pa kapab kreye sesyon an."
        });
    }
});

// GET PAIRING CODE
app.get("/api/whatsapp/pair/:phoneNumber", (req, res) => {
    const phoneNumber = String(
        req.params.phoneNumber || ""
    ).replace(/\D/g, "");

    if (
        !req.session ||
        req.session.pairingPhone !== phoneNumber
    ) {
        return res.status(403).json({
            success: false,
            message: "Aksè refize."
        });
    }

    const code = connectionManager.getPairingCode(
        phoneNumber
    );

    if (!code) {
        return res.json({
            success: true,
            status: "waiting",
            code: null
        });
    }

    return res.json({
        success: true,
        status: "ready",
        code,
        expiresIn: 20
    });
});

// CHECK CONNECTION STATUS
app.get("/api/whatsapp/status/:phoneNumber", (req, res) => {
    const phoneNumber = String(
        req.params.phoneNumber || ""
    ).replace(/\D/g, "");

    if (
        !req.session ||
        req.session.pairingPhone !== phoneNumber
    ) {
        return res.status(403).json({
            success: false,
            message: "Aksè refize."
        });
    }

    const sock = connectionManager.getSocket(phoneNumber);

    return res.json({
        success: true,
        connected: Boolean(sock?.user)
    });
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    return res.json({
        success: true,
        bot: "KING DEMONS MD",
        panel: "ONLINE",
        version: "1.0.0"
    });
});

// CHECK ADMIN OR PANEL SESSION
app.get("/api/session", (req, res) => {
    if (req.session?.isAdmin === true) {
        return res.json({
            success: true,
            authenticated: true,
            role: "admin"
        });
    }

    if (isPanelSessionActive(req)) {
        return res.json({
            success: true,
            authenticated: true,
            role: "whatsapp-user"
        });
    }

    return res.status(401).json({
        success: false,
        authenticated: false
    });
});

// WHATSAPP CONNECTION STATUS FOR THE AUTHENTICATED PANEL SESSION
app.get("/api/bot-status", requirePanelAccess, (req, res) => {
    try {
        const sessionId = req.session?.isAdmin === true
            ? "default"
            : req.session.panelConnectionId;

        const sock = connectionManager.getSocket(sessionId);

        const user = sock?.user || null;

        const sessionInfo = connectionManager.getAllSessions()
            .find(item => String(item.id) === String(sessionId));

        const jid = String(
            user?.id || req.session?.panelJid || ""
        );

        const number = String(
            sessionInfo?.phoneNumber ||
            jid.split("@")[0].split(":")[0]
        ).replace(/\D/g, "");

        // Vrè koneksyon WhatsApp la
        const connected =
            sessionInfo?.connected === true &&
            Boolean(user?.id);

        // Aktivite bot la ka kanpe san WhatsApp dekonekte
        const paused = sessionInfo?.paused === true;

        return res.json({
            success: true,
            connected,
            paused,
            userName: connected
                ? (user.name || user.notify || "WHATSAPP USER")
                : "",
            number: connected ? number : ""
        });

    } catch (error) {
        console.error(
            "[PANEL] WhatsApp status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to read WhatsApp status."
        });
    }
});

// =========================================
// PAUSE BOT ACTIVITY
// KEEP WHATSAPP SESSION CONNECTED
// =========================================

app.post("/api/bot/pause", requirePanelAccess, (req, res) => {
    try {
        const sessionId = req.session?.isAdmin === true
            ? "default"
            : req.session.panelConnectionId;

        connectionManager.pauseBotActivity(sessionId);

        return res.json({
            success: true,
            paused: true,
            message: "Bot activity paused successfully."
        });

    } catch (error) {
        console.error("[PANEL] Pause bot error:", error.message);

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// =========================================
// RESUME BOT ACTIVITY
// REUSE EXISTING WHATSAPP SESSION
// =========================================

app.post("/api/bot/resume", requirePanelAccess, (req, res) => {
    try {
        const sessionId = req.session?.isAdmin === true
            ? "default"
            : req.session.panelConnectionId;

        connectionManager.resumeBotActivity(sessionId);

        return res.json({
            success: true,
            paused: false,
            message: "Bot activity resumed successfully."
        });

    } catch (error) {
        console.error("[PANEL] Resume bot error:", error.message);

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// =========================================
// REAL SYSTEM MONITORING
// =========================================

app.get("/api/system/status", (req, res) => {
    try {
        const sessions = connectionManager.getAllSessions();

        const runtimeOK = process.uptime() > 0;

        const coreEngineOK =
            typeof connectionManager.startConnection === "function" &&
            typeof connectionManager.getSocket === "function" &&
            typeof connectionManager.getAllSessions === "function";

        const featureEngineOK =
            typeof settingsStore.readSettings === "function" &&
            typeof panelSettingsService.getSettings === "function" &&
            typeof panelSettingsService.saveSettings === "function";

        const integrityOK =
            fs.existsSync(PUBLIC_DIR) &&
            fs.existsSync(ASSETS_DIR) &&
            fs.existsSync(DATA_DIR);

        const connectedSessions = sessions.filter(
            item => item.connected === true
        ).length;

        // Count available command files.
        const commandsDirectory = path.join(
            __dirname,
            "../commands"
        );

        const commandFiles = fs.readdirSync(commandsDirectory)
            .filter(file =>
                file.endsWith(".js") &&
                file !== "index.js"
            );

        // Count commands successfully loaded by the real loader.
        const loadedCommands = commandRegistry.getCommands();

        const totalCommands = commandFiles.length;
        const activeCommands = loadedCommands.length;

        const availability = totalCommands > 0
            ? Math.round(
                (activeCommands / totalCommands) * 100
            )
            : 0;

        return res.json({
            success: true,
            availability,
            activeCommands,
            totalCommands,
            runtime: runtimeOK,
            integrity: integrityOK,
            coreEngine: coreEngineOK,
            featureEngine: featureEngineOK,
            connectedSessions,
            checkedAt: new Date().toISOString()
        });

    } catch (error) {
        console.error(
            "[SYSTEM MONITORING ERROR]",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to read system status."
        });
    }
});

// GET SETTINGS
app.get("/api/settings", requirePanelAccess, (req, res) => {
    try {
        const sessionId = req.session?.isAdmin === true
            ? "default"
            : req.session.panelConnectionId;

        return res.json({
            success: true,
            settings: panelSettingsService.getSettings(sessionId)
        });

    } catch (error) {
        console.error("[PANEL] Read settings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to read settings."
        });
    }
});

// SAVE SETTINGS
app.post("/api/settings", requirePanelAccess, (req, res) => {
    try {
        const sessionId = req.session?.isAdmin === true
            ? "default"
            : req.session.panelConnectionId;

        const result = panelSettingsService.saveSettings(
            req.body || {},
            sessionId
        );

        if (!result.success) {
            return res.status(result.status || 400).json({
                success: false,
                message: result.message
            });
        }

        return res.json({
            success: true,
            message: result.message,
            settings: result.settings
        });

    } catch (error) {
        console.error("[PANEL] Save settings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save settings."
        });
    }
});

// =========================================
// PROTECT DIRECT ACCESS TO PRIVATE HTML
// =========================================

app.use((req, res, next) => {
    const panelFiles = [
        "/setting.html",
        "/settings.html"
    ];

    const adminFiles = [
        "/index.html",
        "/profile.html",
        "/about.html"
    ];

    if (panelFiles.includes(req.path)) {
        return requirePanelAccess(req, res, next);
    }

    if (adminFiles.includes(req.path)) {
        return requireAdmin(req, res, next);
    }

    return next();
});

// ADMIN PROFILE ROUTE
app.get("/profile", requireAdmin, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "profile.html")
    );
});

app.get("/profile.html", requireAdmin, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "profile.html")
    );
});

// PROTECT DASHBOARD HTML
app.get("/index.html", requireAdmin, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "index.html")
    );
});

// PROTECT SETTINGS HTML
app.get("/settings.html", requirePanelAccess, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "settings.html")
    );
});

// LEGACY SETTINGS ROUTE
app.get("/setting.html", requirePanelAccess, (req, res) => {
    return res.redirect("/setting");
});

// ABOUT PAGE
app.get("/about", requireAdmin, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "about.html")
    );
});

app.get("/about.html", requireAdmin, (req, res) => {
    return res.sendFile(
        path.join(PUBLIC_DIR, "about.html")
    );
});

// PUBLIC CSS AND JAVASCRIPT
app.use(express.static(PUBLIC_DIR, {
    index: false,
    dotfiles: "deny"
}));

// APPROVED MEDIA FILES
app.get("/media/:filename", (req, res, next) => {
    const allowedFiles = [
        "panel-background.mp4",
        "panel-music.mp3"
    ];

    if (!allowedFiles.includes(req.params.filename)) {
        return res.sendStatus(404);
    }

    res.sendFile(
        path.join(__dirname, req.params.filename),
        error => {
            if (error && !res.headersSent) {
                next(error);
            }
        }
    );
});

// LOGO AND ASSETS
app.use("/assets", express.static(ASSETS_DIR, {
    dotfiles: "deny",
    index: false
}));

// 404 HANDLER
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Page not found."
    });
});

// ERROR HANDLER
app.use((error, req, res, next) => {
    console.error(
        "[PANEL] Error:",
        error.message
    );

    if (res.headersSent) {
        return next(error);
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// =========================================
// START SERVER
// =========================================

if (require.main === module) {
    if (
        !OWNER_NUMBER ||
        !PANEL_PASSWORD ||
        !SESSION_SECRET
    ) {
        console.error(
            "[PANEL] Missing OWNER_NUMBER, PANEL_PASSWORD or PANEL_SESSION_SECRET."
        );

        process.exit(1);
    }

    if (
        OWNER_NUMBER.length < 8 ||
        OWNER_NUMBER.length > 15 ||
        PANEL_PASSWORD.length < 12 ||
        SESSION_SECRET.length < 32
    ) {
        console.error(
            "[PANEL] Invalid security configuration. Check OWNER_NUMBER, PANEL_PASSWORD and PANEL_SESSION_SECRET."
        );

        process.exit(1);
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log("--------------------------------");
        console.log(" KING DEMONS MD CONTROL PANEL");
        console.log(" OWNER NUMBER LOGIN ENABLED");
        console.log(" SECURE ADMIN LOGIN ENABLED");
        console.log(" WHATSAPP CODE ACCESS ENABLED");
        console.log(" WHATSAPP PAIRING ENABLED");
        console.log(` PORT: ${PORT}`);
        console.log(` DATA: ${DATA_DIR}`);
        console.log("--------------------------------");
    });
}

module.exports = app;
