/* =========================================
   KING DEMONS MD V1.0.0
   PANEL SERVER
   DEMONS-TECH
========================================= */

const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();

const PORT = process.env.PANEL_PORT || 3000;

const PUBLIC_DIR = path.join(__dirname, "public");
const ASSETS_DIR = path.join(__dirname, "../assets");

const DATA_DIR = path.join(__dirname, "data");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");

// MIDDLEWARE
app.use(express.json({ limit: "20kb" }));

app.use(express.static(PUBLIC_DIR));

app.use("/media", express.static(__dirname));

app.use("/assets", express.static(ASSETS_DIR));

// CREATE DATA DIRECTORY
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// DEFAULT SETTINGS
const DEFAULT_SETTINGS = {
    botName: "KING DEMONS MD",
    prefix: ".",
    language: "ht",
    ownerName: "DEMONS-TECH",
    ownerNumber: "",
    mode: "public"
};

// READ SETTINGS
function readSettings() {
    try {
        if (!fs.existsSync(SETTINGS_FILE)) {
            fs.writeFileSync(
                SETTINGS_FILE,
                JSON.stringify(DEFAULT_SETTINGS, null, 2)
            );
        }

        const data = fs.readFileSync(
            SETTINGS_FILE,
            "utf8"
        );

        return {
            ...DEFAULT_SETTINGS,
            ...JSON.parse(data)
        };

    } catch (error) {
        console.error("[PANEL] Read error:", error.message);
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

// DASHBOARD
app.get("/", (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

// SETTINGS PAGE
app.get("/setting", (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "setting.html"));
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        bot: "KING DEMONS MD",
        panel: "ONLINE",
        version: "1.0.0"
    });
});

// GET SETTINGS
app.get("/api/settings", (req, res) => {
    res.json({
        success: true,
        settings: readSettings()
    });
});

// SAVE SETTINGS
app.post("/api/settings", (req, res) => {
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
        console.error("[PANEL] Save error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to save settings."
        });
    }
});

// SERVER ERROR HANDLER
app.use((error, req, res, next) => {
    console.error("[PANEL] Server error:", error.message);

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// START SERVER
if (require.main === module) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log("--------------------------------");
        console.log(" KING DEMONS MD CONTROL PANEL");
        console.log(" DEMONS-TECH");
        console.log(` PORT: ${PORT}`);
        console.log("--------------------------------");
    });
}

module.exports = app;