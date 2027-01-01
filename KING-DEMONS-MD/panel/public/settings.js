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
el.panelLogoutButton = document.getElementById("panelLogoutButton");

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
    el.message.style.color = success
        ? "#00d084"
        : "#ff5252";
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

        autoReaction: {
            enabled: getChecked("autoReactionEnabled"),
            mode: getValue("autoReactionMode", "ai"),

            statusEmojis: parseEmojiList(
                getValue("statusReactEmojis")
            ),

            autoEmojis: parseEmojiList(
                getValue("autoReactEmojis")
            )
        },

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

            antiDelete: {
                enabled: getChecked("antiDeleteEnabled"),
                mode: getValue("antiDeleteMode", "all"),
                action: getValue(
                    "antiDeleteAction",
                    "same-chat"
                )
            },

            antiLink: getChecked("antiLink"),

            antiBot: {
                enabled: getChecked("antiBotEnabled"),
                action: getValue(
                    "antiBotAction",
                    "delete"
                )
            },

            antiBug: getChecked("antiBug"),
            antiCall: getChecked("antiCall"),

            groupAdmin: getValue("groupAdmin").trim(),
            groupOpen: getValue("groupOpen"),
            groupClose: getValue("groupClose"),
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

        setValue("botName", data.botName, "KING DEMONS MD V1.0.0");
        setValue("botLocation", data.location, "Haïti");
        setValue("botOld", data.botOld, "999");
        setValue("botFooter", data.botFooter, "KING DEMONS");
        setValue("botPrefix", data.prefix, ".");
        setValue("botLanguage", data.language, "en");

        setValue("ownerName", data.ownerName, "DEMONS-TECH");
        setValue("ownerNumber", data.ownerNumber);
        setValue("botMode", data.mode, "public");

        const reaction = data.autoReaction || {};

        setChecked("autoReactionEnabled", reaction.enabled);
        setValue("autoReactionMode", reaction.mode, "ai");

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

        const automation = data.automation || {};

        [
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
        ].forEach(key => {
            setChecked(key, automation[key]);
        });

        setValue(
            "excludedNumbers",
            automation.excludedNumbers
        );

        const antiDelete = automation.antiDelete || {};

        setChecked("antiDeleteEnabled", antiDelete.enabled);
        setValue("antiDeleteMode", antiDelete.mode, "all");

        setValue(
            "antiDeleteAction",
            antiDelete.action,
            "same-chat"
        );

        const antiBot = automation.antiBot || {};

        setChecked("antiBotEnabled", antiBot.enabled);

        setValue(
            "antiBotAction",
            antiBot.action,
            "delete"
        );

        setValue("groupAdmin", automation.groupAdmin);
        setValue("groupOpen", automation.groupOpen);
        setValue("groupClose", automation.groupClose);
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

let currentBotPaused = false;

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

        currentBotPaused = result.paused === true;

        el.connectionStatus.textContent = !connected
            ? "🔴 WHATSAPP DISCONNECTED"
            : currentBotPaused
                ? "⏸️ BOT PAUSED"
                : "🟢 CONNECTED";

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

        updateBotActivityButtons(
            connected && !currentBotPaused
        );

    } catch (error) {
        console.error(
            "[KING DEMONS] Connection status error:",
            error
        );

        el.connectionStatus.textContent =
            "⚠️ STATUS UNAVAILABLE";

        el.connectedNumber &&
            (el.connectedNumber.textContent = "📱");

        el.userName &&
            (el.userName.textContent = "NOT AVAILABLE");

        el.userNumber &&
            (el.userNumber.textContent = "NOT AVAILABLE");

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

/* UPDATE CONNECTED / DISCONNECTED BUTTONS */

function updateBotActivityButtons(active) {
    if (el.connectedState) {
        el.connectedState.classList.toggle(
            "active",
            active
        );

        el.connectedState.classList.toggle(
            "connected",
            active
        );
    }

    if (el.disconnectedState) {
        el.disconnectedState.classList.toggle(
            "active",
            !active
        );

        el.disconnectedState.classList.toggle(
            "disconnected",
            !active
        );
    }
}

/* PAUSE / RESUME BOT ACTIVITY */

let botActivityBusy = false;

async function setBotActivity(paused) {
    if (botActivityBusy) return;

    botActivityBusy = true;

    const buttons = [
        el.connectedState,
        el.disconnectedState
    ].filter(Boolean);

    buttons.forEach(button => {
        button.style.pointerEvents = "none";
        button.style.opacity = "0.6";
    });

    try {
        const response = await fetch(
            paused
                ? "/api/bot/pause"
                : "/api/bot/resume",
            {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({})
            }
        );

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message ||
                "Unable to update bot activity."
            );
        }

        currentBotPaused = paused;

        showSettingsMessage(
            paused
                ? "Bot activity paused. WhatsApp session preserved."
                : "Bot activity resumed successfully.",
            true
        );

        await loadConnectionStatus();

    } catch (error) {
        console.error(
            "[KING DEMONS] Bot activity error:",
            error
        );

        showSettingsMessage(
            error.message ||
            "Unable to update bot activity."
        );

    } finally {
        botActivityBusy = false;

        buttons.forEach(button => {
            button.style.pointerEvents = "";
            button.style.opacity = "";
        });
    }
}

/* SAVE SETTINGS */

async function saveSettings() {
    const settings = getSettingsData();

    if (!settings.botName || !settings.prefix) {
        showSettingsMessage(
            "Bot name and prefix are required."
        );
        return;
    }

    if (!["ai", "custom"].includes(
        settings.autoReaction.mode
    )) {
        showSettingsMessage(
            "Invalid auto reaction mode."
        );
        return;
    }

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

    if (!["delete", "delete-copy"].includes(
        settings.automation.antiBot.action
    )) {
        showSettingsMessage(
            "Invalid Anti-Bot action."
        );
        return;
    }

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
                result.message ||
                "Unable to save settings."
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
            error.message ||
            "An error occurred while saving."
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
let connectionRefreshTimer = null;

function initializeSettings() {
    if (settingsInitialized) return;

    if (!el.saveButton) {
        console.error(
            "[KING DEMONS] Save Settings button not found."
        );
        return;
    }

    settingsInitialized = true;

    /* SAVE BUTTON */

    el.saveButton.addEventListener(
        "click",
        saveSettings
    );

    /* BACK BUTTON */

    if (el.backButton) {
        el.backButton.addEventListener("click", () => {
            if (
                document.referrer &&
                new URL(document.referrer).origin === window.location.origin
            ) {
                window.history.back();
            } else {
                window.location.href = "/";
            }
        });
    }

    /* PANEL ACCESS LOGOUT — separate from bot pause/disconnect */

    if (el.panelLogoutButton) {
        el.panelLogoutButton.addEventListener("click", async () => {
            if (el.panelLogoutButton.disabled) return;

            const confirmed = window.confirm(
                "Are you sure you want to log out of the panel access session?"
            );

            if (!confirmed) return;

            el.panelLogoutButton.disabled = true;

            const oldText = el.panelLogoutButton.textContent;
            el.panelLogoutButton.textContent = "Logging out...";

            try {
                const response = await fetch("/api/access/logout", {
                    method: "POST",
                    credentials: "same-origin",
                    cache: "no-store",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({})
                });

                const result = await response.json();

                if (!response.ok || result.success !== true) {
                    throw new Error(
                        result.message || "Panel logout failed."
                    );
                }

                window.KING_DEMONS_SETTINGS_AUTHORIZED = false;
                document.body.classList.remove("access-granted");

                window.location.reload();

            } catch (error) {
                console.error(
                    "[KING DEMONS] Panel logout error:",
                    error
                );

                showSettingsMessage(
                    error.message || "Panel logout failed."
                );

                el.panelLogoutButton.disabled = false;
                el.panelLogoutButton.textContent = oldText;
            }
        });
    }

    /* CONNECTED: RESUME BOT */

    el.connectedState?.addEventListener("click", () => {
        setBotActivity(false);
    });

    /* DISCONNECTED: PAUSE BOT */

    el.disconnectedState?.addEventListener("click", () => {
        setBotActivity(true);
    });

    /* FAKE TYPING / FAKE RECORDING */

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

    /* LOAD DATA */

    loadSettings();
    loadConnectionStatus();

    /* REFRESH STATUS */

    if (connectionRefreshTimer) {
        clearInterval(connectionRefreshTimer);
    }

    connectionRefreshTimer = setInterval(
        loadConnectionStatus,
        10000
    );
}

window.initializeSettings = initializeSettings;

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