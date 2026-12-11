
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
// If a persistent directory is configured,
// copy the old settings only when the new file does not exist.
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

// DEFAULT SETTINGS
const DEFAULT_SETTINGS = {
    botName: "KING DEMONS MD",
    prefix: ".",
    language: "ht",
    ownerName: "DEMONS-TECH",
    ownerNumber: "",
    mode: "public",

    autoReaction: {
        enabled: false,
        mode: "ai",
        cooldown: 3000
    }
};

// READ SETTINGS
function readSettings() {
    try {
        if (!fs.existsSync(SETTINGS_FILE)) {
            fs.writeFileSync(
                SETTINGS_FILE,
                JSON.stringify(DEFAULT_SETTINGS, null, 2),
                "utf8"
            );
        }

        const content = fs.readFileSync(
            SETTINGS_FILE,
            "utf8"
        );

        const savedSettings = JSON.parse(content);

        return {
            ...DEFAULT_SETTINGS,
            ...savedSettings,

            autoReaction: {
                ...DEFAULT_SETTINGS.autoReaction,
                ...(savedSettings.autoReaction || {})
            }
        };

    } catch (error) {
        console.error(
            "[PANEL] Read error:",
            error.message
        );

        return { ...DEFAULT_SETTINGS };
    }
}

// WRITE SETTINGS
function writeSettings(settings) {
    fs.writeFileSync(
        SETTINGS_FILE,
        JSON.stringify(settings, null, 2),
        "utf8"
    );
}

// AUTHENTICATION MIDDLEWARE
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

// LOGOUT API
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

// DASHBOARD - PROTECTED
app.get("/", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "index.html")
    );
});

// SETTINGS PAGE - PROTECTED
app.get("/setting", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "settings.html")
    );
});

// HEALTH CHECK - PUBLIC
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        bot: "KING DEMONS MD",
        panel: "ONLINE",
        version: "1.0.0"
    });
});

// CHECK ADMIN SESSION
app.get("/api/session", (req, res) => {
    if (req.session && req.session.isAdmin === true) {
        return res.json({
            success: true,
            authenticated: true
        });
    }

    return res.status(401).json({
        success: false,
        authenticated: false
    });
});

// GET SETTINGS - PROTECTED
app.get("/api/settings", requireAdmin, (req, res) => {
    res.json({
        success: true,
        settings: readSettings()
    });
});

// SAVE SETTINGS - PROTECTED
app.post("/api/settings", requireAdmin, (req, res) => {
    const {
        botName,
        prefix,
        language,
        ownerName,
        ownerNumber,
        mode
    } = req.body || {};

    if (
        typeof botName !== "string" ||
        typeof prefix !== "string" ||
        typeof language !== "string" ||
        typeof ownerName !== "string" ||
        typeof ownerNumber !== "string" ||
        typeof mode !== "string"
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid settings data."
        });
    }

    const cleanSettings = {
        botName: botName.trim().slice(0, 50),
        prefix: prefix.trim().slice(0, 5),
        language,
        ownerName: ownerName.trim().slice(0, 50),
        ownerNumber: ownerNumber.trim(),
        mode
    };

    // AUTO REACTION SETTINGS
    const currentSettings = readSettings();

    const reaction = req.body?.autoReaction;

    const reactionSettings = reaction &&
        typeof reaction === "object" &&
        !Array.isArray(reaction)
        ? reaction
        : currentSettings.autoReaction ||
          DEFAULT_SETTINGS.autoReaction;

    cleanSettings.autoReaction = {
        enabled: reactionSettings.enabled === true,

        mode: ["ai", "random"].includes(reactionSettings.mode)
            ? reactionSettings.mode
            : "ai",

        cooldown: Math.min(
            60000,
            Math.max(
                1000,
                Number(reactionSettings.cooldown) || 3000
            )
        )
    };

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
    const protectedFiles = [
        "/index.html",
        "/setting.html",
        "/settings.html",
        "/profile.html",
        "/about.html"
    ];

    if (protectedFiles.includes(req.path)) {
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
app.get("/settings.html", requireAdmin, (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "settings.html")
    );
});

// LEGACY SETTINGS ROUTE
app.get("/setting.html", requireAdmin, (req, res) => {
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
        console.log(` PORT: ${PORT}`);
        console.log(` DATA: ${DATA_DIR}`);
        console.log("--------------------------------");
    });
}

module.exports = app;
