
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

/* PUBLIC SYSTEM MONITORING */

async function loadPublicSystemStatus() {
    const availabilityEl = document.getElementById("systemAvailability");
    if (!availabilityEl) return;

    const fill = document.getElementById("systemAvailabilityFill");
    const bar = document.getElementById("systemAvailabilityBar");
    const caption = document.getElementById("systemMonitorCaption");

    const setStatus = (id, ok) => {
        const node = document.getElementById(id);
        if (!node) return;
        node.textContent = ok ? "Operational" : "Unavailable";
        node.classList.toggle("failed", !ok);
    };

    try {
        const response = await fetch("/api/system/status", {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error("System status unavailable");
        }

        const percentage = Math.max(
            0,
            Math.min(100, Number(result.availability) || 0)
        );

        availabilityEl.textContent =
            percentage.toFixed(percentage % 1 ? 1 : 0) + "%";

        if (fill) fill.style.width = percentage + "%";
        if (bar) bar.setAttribute("aria-valuenow", String(percentage));

        if (caption) {
            caption.textContent =
                "Automated system monitoring · Live check";
        }

        setStatus("runtimeStatus", result.runtime === true);
        setStatus("integrityStatus", result.integrity === true);
        setStatus("coreEngineStatus", result.coreEngine === true);
        setStatus("featureEngineStatus", result.featureEngine === true);

    } catch (error) {
        console.error(
            "[KING DEMONS] Public system status error:",
            error
        );

        availabilityEl.textContent = "--";

        if (fill) fill.style.width = "0%";
        if (bar) bar.setAttribute("aria-valuenow", "0");

        if (caption) {
            caption.textContent = "System monitoring unavailable";
        }

        setStatus("runtimeStatus", false);
        setStatus("integrityStatus", false);
        setStatus("coreEngineStatus", false);
        setStatus("featureEngineStatus", false);
    }
}

/* SETTINGS MESSAGE */

function showSettingsMessage(message, success = false) {
    if (!el.message) return;

    el.message.textContent = message;
    el.message.classList.toggle("success", success);
    el.message.classList.toggle("error", !success);
}

/* VALUE HELPERS */

function setValue(id, value, fallback = "") {
    const node = document.getElementById(id);
    if (!node) return;

    if (node.type === "checkbox") {
        node.checked = Boolean(value);
        return;
    }

    node.value = value ?? fallback;
}

function setChecked(id, value) {
    const node = document.getElementById(id);
    if (node) node.checked = Boolean(value);
}

function getValue(id) {
    const node = document.getElementById(id);
    if (!node) return "";

    if (node.type === "checkbox") {
        return node.checked;
    }

    return node.value;
}

/* GET SETTINGS DATA */

function getSettingsData() {
    const data = {};

    ids.forEach(id => {
        const node = document.getElementById(id);

        if (!node) return;

        data[id] = node.type === "checkbox"
            ? node.checked
            : node.value;
    });

    return data;
}

/* LOAD SETTINGS */

async function loadSettings() {
    try {
        const response = await fetch("/api/settings", {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Unable to load settings."
            );
        }

        const settings = result.settings || result.data || {};

        ids.forEach(id => {
            if (settings[id] === undefined) return;

            const node = document.getElementById(id);
            if (!node) return;

            if (node.type === "checkbox") {
                node.checked = Boolean(settings[id]);
            } else {
                node.value = settings[id] ?? "";
            }
        });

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

        await loadConnectionStatus();

        showSettingsMessage(
            paused
                ? "Bot activity paused."
                : "Bot activity resumed.",
            true
        );

    } catch (error) {
        console.error(
            "[KING DEMONS] Bot activity error:",
            error
        );

        showSettingsMessage(error.message);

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
    if (!el.saveButton) return;

    el.saveButton.disabled = true;

    const originalText = el.saveButton.textContent;

    el.saveButton.textContent = "Saving...";

    try {
        const response = await fetch("/api/settings", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(getSettingsData())
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Unable to save settings."
            );
        }

        showSettingsMessage(
            "Settings saved successfully.",
            true
        );

    } catch (error) {
        console.error(
            "[KING DEMONS] Save settings error:",
            error
        );

        showSettingsMessage(
            "Save failed: " + error.message
        );

    } finally {
        el.saveButton.disabled = false;
        el.saveButton.textContent = originalText;
    }
}

/* PANEL LOGOUT */

async function logoutPanel() {
    if (!confirm("Are you sure you want to logout?")) {
        return;
    }

    try {
        const response = await fetch("/api/access/logout", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({})
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Logout failed."
            );
        }

        window.location.href = "/";

    } catch (error) {
        console.error(
            "[KING DEMONS] Logout error:",
            error
        );

        showSettingsMessage(error.message);
    }
}

/* EVENT LISTENERS */

if (el.saveButton) {
    el.saveButton.addEventListener("click", saveSettings);
}

if (el.connectedState) {
    el.connectedState.addEventListener("click", () => {
        setBotActivity(false);
    });
}

if (el.disconnectedState) {
    el.disconnectedState.addEventListener("click", () => {
        setBotActivity(true);
    });
}

if (el.panelLogoutButton) {
    el.panelLogoutButton.addEventListener("click", logoutPanel);
}

/* INITIALIZE SETTINGS */

async function initializeSettings() {
    await loadSettings();
    await loadConnectionStatus();
}

window.initializeSettings = initializeSettings;

document.addEventListener("DOMContentLoaded", () => {
    loadPublicSystemStatus();

    if (
        document.body.classList.contains("access-granted") ||
        window.KING_DEMONS_SETTINGS_AUTHORIZED === true
    ) {
        initializeSettings();
    }
});
