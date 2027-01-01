
/* =========================================
   KING DEMONS MD V1.0.0
   SETTINGS MANAGER
   DEMONS-TECH
========================================= */

"use strict";

/* ELEMENTS */

const ids = [
    "botName",
    "botLocation",
    "botOld",
    "botFooter",
    "botPrefix",
    "botLanguage",
    "ownerName",
    "ownerNumber",
    "botMode",

    "autoReactionEnabled",
    "autoReactionMode",
    "statusReactEmojis",
    "autoReactEmojis",

    "alwaysOnline",
    "fakeTyping",
    "fakeRecording",
    "statusSeen",
    "statusReact",
    "statusReply",
    "autoReact",
    "autoRead",
    "antiSpam",
    "antiLink",
    "antiBug",
    "antiCall",
    "excludedNumbers",

    "antiDeleteEnabled",
    "antiDeleteMode",
    "antiDeleteAction",

    "antiBotEnabled",
    "antiBotAction",

    "groupAdmin",
    "groupOpen",
    "groupClose",
    "groupBio"
];

const el = Object.fromEntries(
    ids.map(id => [id, document.getElementById(id)])
);

el.saveButton = document.getElementById("saveSettings");
el.message = document.getElementById("settingsMessage");
el.connectionStatus = document.getElementById("connectionStatus");
el.connectedNumber = document.getElementById("connectedNumber");
el.userName = document.getElementById("userName");
el.userNumber = document.getElementById("userNumber");
el.connectedState = document.getElementById("connectedState");
el.disconnectedState = document.getElementById("disconnectedState");
el.backButton = document.getElementById("backButton");

/* HELPERS */

function getValue(id, fallback = "") {
    return el[id]?.value ?? fallback;
}

function getChecked(id) {
    return el[id]?.checked === true;
}

function setValue(id, value, fallback = "") {
    if (el[id]) {
        el[id].value = value ?? fallback;
    }
}

function setChecked(id, value) {
    if (el[id]) {
        el[id].checked = value === true;
    }
}

function parseEmojiList(value) {
    if (typeof value !== "string") {
        return [];
    }

    return [
        ...new Set(
            value
                .split(/[,،\n]+/)
                .map(item => item.trim())
                .filter(Boolean)
        )
    ].slice(0, 40);
}

function showSettingsMessage(message, success = false) {
    if (!el.message) return;

    el.message.textContent = message;
    el.message.style.marginTop = "15px";
    el.message.style.fontSize = "13px";
    el.message.style.color = success ? "#00d084" : "#ff5252";
}

/* GET SETTINGS DATA */

function getSettingsData() {
    return {
        botName: getValue("botName").trim(),
        location: getValue("botLocation").trim(),
        botOld: getValue("botOld").trim(),
        botFooter: getValue("botFooter").trim(),
        prefix: getValue("botPrefix").trim(),
        language: getValue("botLanguage"),
        ownerName: getValue("ownerName").trim(),
        ownerNumber: getValue("ownerNumber").trim(),
        mode: getValue("botMode"),

        // AUTO REACTION
        autoReaction: {
            enabled: getChecked("autoReactionEnabled"),

            mode: getValue(
                "autoReactionMode",
                "ai"
            ),

            statusEmojis: parseEmojiList(
                getValue("statusReactEmojis")
            ),

            autoEmojis: parseEmojiList(
                getValue("autoReactEmojis")
            )
        },

        // SYSTEM AUTOMATION
        automation: {
            alwaysOnline: getChecked("alwaysOnline"),
            fakeTyping: getChecked("fakeTyping"),

fakeRecording:
    !getChecked("fakeTyping") &&
    getChecked("fakeRecording"),

            statusSeen: getChecked("statusSeen"),
            statusReact: getChecked("statusReact"),
            statusReply: getChecked("statusReply"),

            autoReact: getChecked("autoReact"),
            autoRead: getChecked("autoRead"),

            excludedNumbers: getValue(
                "excludedNumbers"
            ).trim(),

            antiSpam: getChecked("antiSpam"),

            // ANTI DELETE
            antiDelete: {
                enabled: getChecked("antiDeleteEnabled"),

                mode: getValue(
                    "antiDeleteMode",
                    "all"
                ),

                action: getValue(
                    "antiDeleteAction",
                    "same-chat"
                )
            },

            antiLink: getChecked("antiLink"),

            // ANTI BOT
            antiBot: {
                enabled: getChecked("antiBotEnabled"),

                action: getValue(
                    "antiBotAction",
                    "delete"
                )
            },

            antiBug: getChecked("antiBug"),
            antiCall: getChecked("antiCall"),

            // GROUP MANAGEMENT
            groupAdmin: getValue("groupAdmin").trim(),
            groupOpen: getValue("groupOpen"),
            groupClose: getValue("groupClose"),

            // GROUP BIOGRAPHY
            groupBio: getValue("groupBio").trim()
        }
    };
}

/* LOAD SETTINGS */

async function loadSettings() {
    try {
        const response = await fetch("/api/settings", {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to load settings.");
        }

        const result = await response.json();

        if (!result.success || !result.settings) {
            throw new Error("Settings data unavailable.");
        }

        const data = result.settings;

        // GENERAL CONFIGURATION
        setValue(
            "botName",
            data.botName,
            "KING DEMONS MD V1.0.0"
        );

        setValue("botLocation", data.location, "Haïti");
        setValue("botOld", data.botOld, "999");
        setValue("botFooter", data.botFooter, "KING DEMONS");
        setValue("botPrefix", data.prefix, ".");
        setValue("botLanguage", data.language, "en");

        // OWNER CONFIGURATION
        setValue("ownerName", data.ownerName, "DEMONS-TECH");
        setValue("ownerNumber", data.ownerNumber);

        // BOT MODE
        setValue("botMode", data.mode, "public");

        // AUTO REACTION
        const reaction = data.autoReaction || {};

        setChecked(
            "autoReactionEnabled",
            reaction.enabled
        );

        setValue(
            "autoReactionMode",
            reaction.mode,
            "ai"
        );

        setValue(
            "statusReactEmojis",
            Array.isArray(reaction.statusEmojis)
                ? reaction.statusEmojis.join(", ")
                : ""
        );

        setValue(
            "autoReactEmojis",
            Array.isArray(reaction.autoEmojis)
                ? reaction.autoEmojis.join(", ")
                : ""
        );

        // SYSTEM AUTOMATION
        const automation = data.automation || {};

        const automationToggles = [
            "alwaysOnline",
            "fakeTyping",
            "fakeRecording",
            "statusSeen",
            "statusReact",
            "statusReply",
            "autoReact",
            "autoRead",
            "antiSpam",
            "antiLink",
            "antiBug",
            "antiCall"
        ];

        automationToggles.forEach(key => {
            setChecked(key, automation[key]);
        });

        // EXCLUDED NUMBERS
        setValue(
            "excludedNumbers",
            automation.excludedNumbers
        );

        // ANTI DELETE
        const antiDelete = automation.antiDelete || {};

        setChecked(
            "antiDeleteEnabled",
            antiDelete.enabled
        );

        setValue(
            "antiDeleteMode",
            antiDelete.mode,
            "all"
        );

        setValue(
            "antiDeleteAction",
            antiDelete.action,
            "same-chat"
        );

        // ANTI BOT
        const antiBot = automation.antiBot || {};

        setChecked(
            "antiBotEnabled",
            antiBot.enabled
        );

        setValue(
            "antiBotAction",
            antiBot.action,
            "delete"
        );

        // GROUP MANAGEMENT
        setValue("groupAdmin", automation.groupAdmin);
        setValue("groupOpen", automation.groupOpen);
        setValue("groupClose", automation.groupClose);

        // GROUP BIOGRAPHY
        setValue("groupBio", automation.groupBio);

        showSettingsMessage(
            "Settings loaded successfully.",
            true
        );

    } catch (error) {
        console.error(
            "[KING DEMONS] Load settings error:",
            error
        );

        showSettingsMessage(
            "Settings could not be loaded: " + error.message
        );
    }
}

/* WHATSAPP CONNECTION STATUS */

async function loadConnectionStatus() {
    if (!el.connectionStatus) return;

    try {
        const response = await fetch("/api/bot-status", {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Connection status unavailable."
            );
        }

        const connected = result.connected === true;

        el.connectionStatus.textContent = connected
            ? "🟢 CONNECTED"
            : "🔴 DISCONNECTED";

        if (el.connectedNumber) {
            el.connectedNumber.textContent = result.number
                ? "📱 " + result.number
                : "📱";
        }

        if (el.userName) {
            el.userName.textContent =
                result.userName || "NOT AVAILABLE";
        }

        if (el.userNumber) {
            el.userNumber.textContent =
                result.number || "NOT AVAILABLE";
        }

        if (el.connectedState) {
            el.connectedState.classList.toggle(
                "active",
                connected
            );

            el.connectedState.classList.toggle(
                "connected",
                connected
            );
        }

        if (el.disconnectedState) {
            el.disconnectedState.classList.toggle(
                "active",
                !connected
            );

            el.disconnectedState.classList.toggle(
                "disconnected",
                !connected
            );
        }

    } catch (error) {
        console.error(
            "[KING DEMONS] Connection status error:",
            error
        );

        el.connectionStatus.textContent =
            "⚠️ STATUS UNAVAILABLE";

        if (el.connectedNumber) {
            el.connectedNumber.textContent = "📱";
        }

        if (el.userName) {
            el.userName.textContent = "NOT AVAILABLE";
        }

        if (el.userNumber) {
            el.userNumber.textContent = "NOT AVAILABLE";
        }

        el.connectedState?.classList.remove(
            "active",
            "connected"
        );

        el.disconnectedState?.classList.remove(
            "active",
            "disconnected"
        );
    }
}

/* SAVE SETTINGS */

async function saveSettings() {
    const settings = getSettingsData();

    // REQUIRED FIELDS
    if (!settings.botName || !settings.prefix) {
        showSettingsMessage(
            "Bot name and prefix are required."
        );
        return;
    }

    // REACTION VALIDATION
    if (!["ai", "custom"].includes(settings.autoReaction.mode)) {
        showSettingsMessage(
            "Invalid auto reaction mode."
        );
        return;
    }

    // ANTI DELETE VALIDATION
    if (!["private", "group", "all"].includes(
        settings.automation.antiDelete.mode
    )) {
        showSettingsMessage(
            "Invalid Anti-Delete mode."
        );
        return;
    }

    if (!["same-chat", "same-dm"].includes(
        settings.automation.antiDelete.action
    )) {
        showSettingsMessage(
            "Invalid Anti-Delete action."
        );
        return;
    }

    // ANTI BOT VALIDATION
    if (!["delete", "delete-copy"].includes(
        settings.automation.antiBot.action
    )) {
        showSettingsMessage(
            "Invalid Anti-Bot action."
        );
        return;
    }

    // SAVE BUTTON LOADING
    if (el.saveButton) {
        el.saveButton.disabled = true;
        el.saveButton.textContent = "Saving...";
    }

    try {
        const response = await fetch("/api/settings", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            credentials: "same-origin",

            body: JSON.stringify(settings)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to save settings."
            );
        }

        showSettingsMessage(
            "Settings saved successfully!",
            true
        );

    } catch (error) {
        console.error(
            "[KING DEMONS] Save settings error:",
            error
        );

        showSettingsMessage(
            error.message || "An error occurred while saving."
        );

    } finally {
        if (el.saveButton) {
            el.saveButton.disabled = false;
            el.saveButton.textContent = "💾 Save Settings";
        }
    }
}


/* INITIALIZE SETTINGS PANEL */

let settingsInitialized = false;

function initializeSettings() {
    if (settingsInitialized) return;

    if (!el.saveButton) {
        console.error(
            "[KING DEMONS] Save Settings button not found."
        );
        return;
    }

    settingsInitialized = true;

    // SAVE BUTTON
    el.saveButton.addEventListener(
        "click",
        saveSettings
    );

    // BACK BUTTON
    if (el.backButton) {
        el.backButton.addEventListener("click", () => {
            if (window.history.length > 1) {
                window.history.back();
            } else {
                window.location.href = "/";
            }
        });
    }

    // FAKE TYPING / FAKE RECORDING
    if (el.fakeTyping && el.fakeRecording) {

        el.fakeTyping.addEventListener("change", () => {
            if (el.fakeTyping.checked) {
                el.fakeRecording.checked = false;
            }
        });

        el.fakeRecording.addEventListener("change", () => {
            if (el.fakeRecording.checked) {
                el.fakeTyping.checked = false;
            }
        });
    }

    // LOAD DATA
    loadSettings();
    loadConnectionStatus();

    // REFRESH CONNECTION EVERY 10 SECONDS
    setInterval(
        loadConnectionStatus,
        10000
    );
}

/* DOM READY */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        () => {
            if (
                document.body.classList.contains("access-granted")
            ) {
                initializeSettings();
            }
        }
    );
} else if (
    document.body.classList.contains("access-granted")
) {
    initializeSettings();
}

/* By DEMONS-TECH */
