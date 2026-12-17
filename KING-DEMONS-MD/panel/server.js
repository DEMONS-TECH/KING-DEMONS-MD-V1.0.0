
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

const settingsStore =
    require("../src/settingsStore");

const app = express();

// HOSTING PORT FIRST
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

// TRUST HOSTING PROXY IN PRODUCTION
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

    secret: SESSION_SECRET || "development-only-secret-change-me",

    resave: false,

    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: IS_PRODUCTION,
        sameSite: "strict",
        maxAge: 1000 * 60 * 60 * 6
    }
}));

// SETTINGS STORE
// Use the same settings file as the WhatsApp bot.

function readSettings() {
    return settingsStore.readSettings();
}

function writeSettings(settings) {
    return settingsStore.writeSettings(settings);
}

// WRITE SETTINGS
function writeSettings(settings) {
    fs.writeFileSync(
        SETTINGS_FILE,
        JSON.stringify(settings, null, 2),
        "utf8"
    );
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
    if (req.session && req.session.isAdmin === true) {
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
// Administrators and valid WhatsApp access-code users
// can open the settings panel.
function requirePanelAccess(req, res, next) {
    if (req.session && req.session.isAdmin === true) {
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
    return req.socket.remoteAddress || "unknown";
}

// SAFE PASSWORD COMPARISON
function verifyPassword(input, stored) {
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

// LOGIN PAGE
app.get("/login", (req, res) => {
    if (req.session.isAdmin === true) {
        return res.redirect("/");
    }

    res.sendFile(
        path.join(PUBLIC_DIR, "login.html")
    );
});

// LOGIN API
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

    if (!PANEL_PASSWORD || !SESSION_SECRET) {
        return res.status(503).json({
            success: false,
            message: "Panel security is not configured."
        });
    }

    const password = req.body?.password;

    if (
        typeof password !== "string" ||
        password.length === 0 ||
        password.length > 200
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid password."
        });
    }

    if (!verifyPassword(password, PANEL_PASSWORD)) {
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
            message: "Incorrect administrator password."
        });
    }

    loginAttempts.delete(key);

    try {
        // CREATE A NEW SESSION AFTER LOGIN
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
            message: "Login successful."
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

    const code = req.body?.code;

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
        // EACH CODE CAN ONLY BE USED ONCE.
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

        accessAttempts.delete(key);

        // PREVENT SESSION FIXATION.
        await new Promise((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        // BIND PANEL SESSION TO WHATSAPP USER.
        req.session.isPanelUser = true;
        req.session.panelJid = access.jid;
        req.session.panelConnectionSessionId = access.sessionId;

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

// DASHBOARD - ADMIN ONLY
app.get("/", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "index.html")
    );
});

// SETTINGS PAGE - ADMIN OR VALID WHATSAPP ACCESS
// SETTINGS PAGE - SUPPORT BOTH URLS
app.get(
    ["/setting", "/settings"],
    requirePanelAccess,
    (req, res) => {
        res.sendFile(
            path.join(PUBLIC_DIR, "settings.html")
        );
    }
);

// HEALTH CHECK - PUBLIC
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        bot: "KING DEMONS MD",
        panel: "ONLINE",
        version: "1.0.0"
    });
});

// CHECK ADMIN OR PANEL SESSION
app.get("/api/session", (req, res) => {
    if (req.session && req.session.isAdmin === true) {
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

// GET SETTINGS - ADMIN OR VALID WHATSAPP ACCESS
app.get("/api/settings", requirePanelAccess, (req, res) => {
    res.json({
        success: true,
        settings: readSettings()
    });
});

// SAVE SETTINGS - ADMIN OR VALID WHATSAPP ACCESS
app.post("/api/settings", requirePanelAccess, (req, res) => {
    const body = req.body || {};
    const currentSettings = readSettings();

    const automationInput =
        body.automation &&
        typeof body.automation === "object" &&
        !Array.isArray(body.automation)
            ? body.automation
            : {};

    const reactionInput =
        body.autoReaction &&
        typeof body.autoReaction === "object" &&
        !Array.isArray(body.autoReaction)
            ? body.autoReaction
            : {};

    const currentAutomation =
        currentSettings.automation || {};

    const currentReaction =
        currentSettings.autoReaction || {};

    const getString = (value, fallback, maxLength) => {
        if (typeof value !== "string") return fallback;
        return value.trim().slice(0, maxLength);
    };

    const getBoolean = (value, fallback) => {
        return typeof value === "boolean"
            ? value
            : fallback === true;
    };

    const antiDeleteInput =
        automationInput.antiDelete &&
        typeof automationInput.antiDelete === "object"
            ? automationInput.antiDelete
            : {};

    const antiBotInput =
        automationInput.antiBot &&
        typeof automationInput.antiBot === "object"
            ? automationInput.antiBot
            : {};

    const cleanSettings = {
        ...currentSettings,

        botName: getString(
            body.botName,
            currentSettings.botName,
            50
        ),

        location: getString(
            body.location,
            currentSettings.location,
            100
        ),

        botOld: getString(
            body.botOld,
            currentSettings.botOld,
            20
        ),

        botFooter: getString(
            body.botFooter,
            currentSettings.botFooter,
            100
        ),

        prefix: getString(
            body.prefix,
            currentSettings.prefix,
            5
        ),

        language: getString(
            body.language,
            currentSettings.language,
            5
        ),

        ownerName: getString(
            body.ownerName,
            currentSettings.ownerName,
            50
        ),

        ownerNumber: getString(
            body.ownerNumber,
            currentSettings.ownerNumber,
            20
        ),

        mode: getString(
            body.mode,
            currentSettings.mode,
            20
        ),

        autoReaction: {
            enabled: getBoolean(
                reactionInput.enabled,
                currentReaction.enabled
            ),

            mode: ["ai", "random"].includes(reactionInput.mode)
                ? reactionInput.mode
                : currentReaction.mode || "ai",

            cooldown: Math.min(
                60000,
                Math.max(
                    1000,
                    Number(reactionInput.cooldown) ||
                    currentReaction.cooldown ||
                    3000
                )
            )
        },

        automation: {
            ...currentAutomation,

            alwaysOnline: getBoolean(
                automationInput.alwaysOnline,
                currentAutomation.alwaysOnline
            ),

            fakeTyping: getBoolean(
                automationInput.fakeTyping,
                currentAutomation.fakeTyping
            ),

            fakeRecording: getBoolean(
                automationInput.fakeRecording,
                currentAutomation.fakeRecording
            ),

            statusSeen: getBoolean(
                automationInput.statusSeen,
                currentAutomation.statusSeen
            ),

            statusReact: getBoolean(
                automationInput.statusReact,
                currentAutomation.statusReact
            ),

            statusReply: getBoolean(
                automationInput.statusReply,
                currentAutomation.statusReply
            ),

            autoReact: getBoolean(
                automationInput.autoReact,
                currentAutomation.autoReact
            ),

            autoRead: getBoolean(
                automationInput.autoRead,
                currentAutomation.autoRead
            ),

            autoBlock: getBoolean(
                automationInput.autoBlock,
                currentAutomation.autoBlock
            ),

            antiSpam: getBoolean(
                automationInput.antiSpam,
                currentAutomation.antiSpam
            ),

            antiLink: getBoolean(
                automationInput.antiLink,
                currentAutomation.antiLink
            ),

            antiBug: getBoolean(
                automationInput.antiBug,
                currentAutomation.antiBug
            ),

            antiCall: getBoolean(
                automationInput.antiCall,
                currentAutomation.antiCall
            ),

            excludedNumbers: getString(
                automationInput.excludedNumbers,
                currentAutomation.excludedNumbers || "",
                2000
            ),

            antiDelete: {
                ...currentAutomation.antiDelete,

                enabled: getBoolean(
                    antiDeleteInput.enabled,
                    currentAutomation.antiDelete?.enabled
                ),

                mode: ["inbox", "group", "all"].includes(
                    antiDeleteInput.mode
                )
                    ? antiDeleteInput.mode
                    : currentAutomation.antiDelete?.mode || "all",

                action: ["same-chat", "owner"].includes(
                    antiDeleteInput.action
                )
                    ? antiDeleteInput.action
                    : currentAutomation.antiDelete?.action || "same-chat"
            },

            antiBot: {
                ...currentAutomation.antiBot,

                enabled: getBoolean(
                    antiBotInput.enabled,
                    currentAutomation.antiBot?.enabled
                ),

                action: ["delete", "delete-kick"].includes(
                    antiBotInput.action
                )
                    ? antiBotInput.action
                    : currentAutomation.antiBot?.action || "delete"
            },

            groupAdmin: getString(
                automationInput.groupAdmin,
                currentAutomation.groupAdmin || "",
                100
            ),

            groupOpen: getString(
                automationInput.groupOpen,
                currentAutomation.groupOpen || "",
                100
            ),

            groupClose: getString(
                automationInput.groupClose,
                currentAutomation.groupClose || "",
                100
            ),

            groupBio: getString(
                automationInput.groupBio,
                currentAutomation.groupBio || "",
                500
            )
        }
    };

    if (
        !cleanSettings.botName ||
        !cleanSettings.prefix ||
        !cleanSettings.ownerName ||
        !/^[0-9]{8,15}$/.test(cleanSettings.ownerNumber) ||
        !["en", "fr", "ht", "es"].includes(cleanSettings.language) ||
        !["public", "private", "admin-group"].includes(cleanSettings.mode)
        return res.status(400).json({
            success: false,
            message: "Settings validation failed."
        });
    }

    try {
        writeSettings(cleanSettings);

        return res.json({
            success: true,
            message: "Settings saved successfully.",
            settings: readSettings()
        });

    } catch (error) {
        console.error(
            "[PANEL] Save error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to save settings."
        });
    }
});

    if (
        !cleanSettings.botName ||
        !cleanSettings.prefix ||
        !cleanSettings.ownerName ||
        !/^[0-9]{8,15}$/.test(cleanSettings.ownerNumber) ||
        !["en", "fr", "ht", "es"].includes(language) ||
        !["public", "private"].includes(mode)
    ) {
        return res.status(400).json({
            success: false,
            message: "Settings validation failed."
        });
    }

    try {
        writeSettings(cleanSettings);

        return res.json({
            success: true,
            message: "Settings saved successfully."
        });

    } catch (error) {
        console.error(
            "[PANEL] Save error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to save settings."
        });
    }
});

// PROTECT DIRECT ACCESS TO PRIVATE HTML FILES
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

    next();
});

/* =================================
   ADMIN PROFILE ROUTE
================================= */

app.get("/profile", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "profile.html")
    );
});

// PROTECT PROFILE HTML
app.get("/profile.html", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "profile.html")
    );
});

/* =================================
   PROTECT PRIVATE HTML FILES
================================= */

// PROTECT DASHBOARD HTML
app.get("/index.html", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "index.html")
    );
});

// PROTECT SETTINGS HTML
app.get("/settings.html", requirePanelAccess, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "settings.html")
    );
});

// LEGACY SETTINGS ROUTE
app.get("/setting.html", requirePanelAccess, (req, res) => {
    res.redirect("/setting");
});

/* =================================
   ABOUT PAGE ROUTE
================================= */

app.get("/about", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "about.html")
    );
});

app.get("/about.html", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "about.html")
    );
});

// PUBLIC CSS AND JAVASCRIPT
app.use(express.static(PUBLIC_DIR, {
    index: false,
    dotfiles: "deny"
}));

// SERVE ONLY APPROVED MEDIA FILES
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

// LOGO
app.use("/assets", express.static(ASSETS_DIR, {
    dotfiles: "deny",
    index: false
}));

// 404 HANDLER
app.use((req, res) => {
    res.status(404).json({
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

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// START SERVER
if (require.main === module) {
    if (!PANEL_PASSWORD || !SESSION_SECRET) {
        console.error(
            "[PANEL] Missing PANEL_PASSWORD or PANEL_SESSION_SECRET."
        );

        process.exit(1);
    }

    if (
        PANEL_PASSWORD.length < 12 ||
        SESSION_SECRET.length < 32
    ) {
        console.error(
            "[PANEL] Password must be at least 12 characters and session secret at least 32 characters."
        );

        process.exit(1);
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log("--------------------------------");
        console.log(" KING DEMONS MD CONTROL PANEL");
        console.log(" SECURE ADMIN LOGIN ENABLED");
        console.log(" WHATSAPP CODE ACCESS ENABLED");
        console.log(` PORT: ${PORT}`);
        console.log(` DATA: ${DATA_DIR}`);
        console.log("--------------------------------");
    });
}

module.exports = app;