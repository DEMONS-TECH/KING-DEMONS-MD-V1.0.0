
/* =========================================
   KING DEMONS MD V1.0.0
   SETTINGS MANAGER
   DEMONS-TECH
========================================= */

const settingsElements = {
    botName: document.getElementById("botName"),
    botPrefix: document.getElementById("botPrefix"),
    botLanguage: document.getElementById("botLanguage"),
    ownerName: document.getElementById("ownerName"),
    ownerNumber: document.getElementById("ownerNumber"),
    botMode: document.getElementById("botMode"),

    // AI AUTO REACTION
    autoReactionEnabled: document.getElementById("autoReactionEnabled"),
    autoReactionMode: document.getElementById("autoReactionMode"),
    autoReactionCooldown: document.getElementById("autoReactionCooldown"),

    saveButton: document.getElementById("saveSettings"),
    message: document.getElementById("settingsMessage")
};

// SHOW MESSAGE
function showSettingsMessage(message, success = false) {
    if (!settingsElements.message) return;

    settingsElements.message.textContent = message;

    settingsElements.message.style.marginTop = "15px";
    settingsElements.message.style.fontSize = "13px";

    settingsElements.message.style.color = success
        ? "#00d084"
        : "#ff5252";
}

// GET FORM DATA
function getSettingsData() {
    return {
        botName: settingsElements.botName.value.trim(),

        prefix: settingsElements.botPrefix.value.trim(),

        language: settingsElements.botLanguage.value,

        ownerName: settingsElements.ownerName.value.trim(),

        ownerNumber: settingsElements.ownerNumber.value.trim(),

        mode: settingsElements.botMode.value,

        // AI AUTO REACTION
        autoReaction: {
            enabled: settingsElements.autoReactionEnabled.checked,

            mode: settingsElements.autoReactionMode.value,

            cooldown: Math.min(
                60000,
                Math.max(
                    1000,
                    Number(settingsElements.autoReactionCooldown.value) || 3000
                )
            )
        }
    };
}

// VALIDATE SETTINGS
function validateSettings(settings) {
    if (!settings.botName) {
        return "Please enter the bot name.";
    }

    if (!settings.prefix) {
        return "Please enter a command prefix.";
    }

    if (!settings.ownerName) {
        return "Please enter the owner name.";
    }

    if (!/^[0-9]{8,15}$/.test(settings.ownerNumber)) {
        return "Enter a valid WhatsApp number with country code.";
    }

    const allowedLanguages = ["en", "fr", "ht", "es"];

    if (!allowedLanguages.includes(settings.language)) {
        return "Invalid language selected.";
    }

    const allowedModes = ["public", "private"];

    if (!allowedModes.includes(settings.mode)) {
        return "Invalid bot mode.";
    }

    const allowedReactionModes = ["ai", "random"];

    if (!allowedReactionModes.includes(settings.autoReaction.mode)) {
        return "Invalid auto reaction mode.";
    }

    if (
        !Number.isFinite(settings.autoReaction.cooldown) ||
        settings.autoReaction.cooldown < 1000 ||
        settings.autoReaction.cooldown > 60000
    ) {
        return "Auto reaction cooldown must be between 1000 and 60000 ms.";
    }

    return null;
}

// LOAD SETTINGS FROM SERVER
async function loadSettings() {
    try {
        const response = await fetch("/api/settings", {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load settings.");
        }

        const result = await response.json();

        if (!result.success || !result.settings) {
            throw new Error("Settings data unavailable.");
        }

        const data = result.settings;

        settingsElements.botName.value =
            data.botName || "KING DEMONS MD";

        settingsElements.botPrefix.value =
            data.prefix || ".";

        settingsElements.botLanguage.value =
            data.language || "ht";

        settingsElements.ownerName.value =
            data.ownerName || "DEMONS-TECH";

        settingsElements.ownerNumber.value =
            data.ownerNumber || "";

        settingsElements.botMode.value =
            data.mode || "public";

        // LOAD AI AUTO REACTION SETTINGS
        const reaction = data.autoReaction || {};

        settingsElements.autoReactionEnabled.checked =
            reaction.enabled === true;

        settingsElements.autoReactionMode.value =
            reaction.mode || "ai";

        settingsElements.autoReactionCooldown.value =
            reaction.cooldown || 3000;

    } catch (error) {
        console.error(
            "[KING DEMONS] Load settings error:",
            error.message
        );

        showSettingsMessage(
            "Settings could not be loaded. Server API is not configured yet."
        );
    }
}

// SAVE SETTINGS TO SERVER
async function saveSettings() {
    const settings = getSettingsData();

    const validationError = validateSettings(settings);

    if (validationError) {
        showSettingsMessage(validationError);
        return;
    }

    settingsElements.saveButton.disabled = true;
    settingsElements.saveButton.textContent = "Saving...";

    try {
        const response = await fetch("/api/settings", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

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
            error.message
        );

        showSettingsMessage(
            error.message || "An error occurred while saving."
        );

    } finally {
        settingsElements.saveButton.disabled = false;
        settingsElements.saveButton.textContent = "💾 Save Settings";
    }
}

// INITIALIZE SETTINGS PAGE
function initializeSettings() {
    if (!settingsElements.saveButton) return;

    settingsElements.saveButton.addEventListener(
        "click",
        saveSettings
    );

    loadSettings();
}

// START
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeSettings
    );
} else {
    initializeSettings();
}
