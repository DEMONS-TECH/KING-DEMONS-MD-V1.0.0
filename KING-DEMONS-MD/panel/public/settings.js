
/* =========================================
   KING DEMONS MD V1.0.0
   SETTINGS MANAGER
   DEMONS-TECH
========================================= */

"use strict";

/* =========================================
   ELEMENTS
========================================= */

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
    "autoReactionCooldown",

    "alwaysOnline",
    "fakeTyping",
    "fakeRecording",
    "statusSeen",
    "statusReact",
    "statusReply",
    "autoReact",
    "autoRead",
    "autoBlock",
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
    ids.map(id => [
        id,
        document.getElementById(id)
    ])
);

el.saveButton = document.getElementById("saveSettings");
el.message = document.getElementById("settingsMessage");

el.connectionStatus =
    document.getElementById("connectionStatus");

el.connectedNumber =
    document.getElementById("connectedNumber");

el.whatsappLogout =
    document.getElementById("whatsappLogout");


/* =========================================
   HELPERS
========================================= */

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

function showSettingsMessage(
    message,
    success = false
) {
    if (!el.message) return;

    el.message.textContent = message;

    el.message.style.marginTop = "15px";
    el.message.style.fontSize = "13px";

    el.message.style.color = success
        ? "#00d084"
        : "#ff5252";
}


/* =========================================
   GET SETTINGS DATA
========================================= */

function getSettingsData() {

    return {

        botName:
            getValue("botName").trim(),

        location:
            getValue("botLocation").trim(),

        botOld:
            getValue("botOld").trim(),

        botFooter:
            getValue("botFooter").trim(),

        prefix:
            getValue("botPrefix").trim(),

        language:
            getValue("botLanguage"),

        ownerName:
            getValue("ownerName").trim(),

        ownerNumber:
            getValue("ownerNumber").trim(),

        mode:
            getValue("botMode"),

        autoReaction: {

            enabled:
                getChecked("autoReactionEnabled"),

            mode:
                getValue("autoReactionMode", "ai"),

            cooldown:
                Number(
                    getValue("autoReactionCooldown", 3000)
                ) || 3000

        },

        automation: {

            alwaysOnline:
                getChecked("alwaysOnline"),

            fakeTyping:
                getChecked("fakeTyping"),

            fakeRecording:
                getChecked("fakeRecording"),

            statusSeen:
                getChecked("statusSeen"),

            statusReact:
                getChecked("statusReact"),

            statusReply:
                getChecked("statusReply"),

            autoReact:
                getChecked("autoReact"),

            autoRead:
                getChecked("autoRead"),

            autoBlock:
                getChecked("autoBlock"),

            excludedNumbers:
                getValue("excludedNumbers").trim(),

            antiSpam:
                getChecked("antiSpam"),

            antiDelete: {

                enabled:
                    getChecked("antiDeleteEnabled"),

                mode:
                    getValue("antiDeleteMode", "all"),

                action:
                    getValue("antiDeleteAction", "same-chat")

            },

            antiLink:
                getChecked("antiLink"),

            antiBot: {

                enabled:
                    getChecked("antiBotEnabled"),

                action:
                    getValue("antiBotAction", "delete")

            },

            antiBug:
                getChecked("antiBug"),

            antiCall:
                getChecked("antiCall"),

            groupAdmin:
                getValue("groupAdmin").trim(),

            groupOpen:
                getValue("groupOpen"),

            groupClose:
                getValue("groupClose"),

            groupBio:
                getValue("groupBio").trim()

        }

    };

}


/* =========================================
   LOAD SETTINGS FROM SERVER
========================================= */

async function loadSettings() {

    try {

        const response = await fetch(
            "/api/settings",
            {
                method: "GET",
                cache: "no-store",
                credentials: "same-origin"
            }
        );

        if (!response.ok) {
            throw new Error(
                "Unable to load settings."
            );
        }

        const result = await response.json();

        if (
            !result.success ||
            !result.settings
        ) {
            throw new Error(
                "Settings data unavailable."
            );
        }

        const data = result.settings;


        /* GENERAL CONFIGURATION */

        setValue(
            "botName",
            data.botName,
            "KING DEMONS MD V1.0.0"
        );

        setValue(
            "botLocation",
            data.location,
            "Haïti"
        );

        setValue(
            "botOld",
            data.botOld,
            "999"
        );

        setValue(
            "botFooter",
            data.botFooter,
            "DEMONS TECH"
        );

        setValue(
            "botPrefix",
            data.prefix,
            "."
        );

        setValue(
            "botLanguage",
            data.language,
            "ht"
        );


        /* OWNER CONFIGURATION */

        setValue(
            "ownerName",
            data.ownerName,
            "DEMONS-TECH"
        );

        setValue(
            "ownerNumber",
            data.ownerNumber
        );


        /* BOT MODE */

        setValue(
            "botMode",
            data.mode,
            "public"
        );


        /* AI AUTO REACTION */

        const reaction =
            data.autoReaction || {};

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
            "autoReactionCooldown",
            reaction.cooldown,
            3000
        );


        /* SYSTEM AUTOMATION */

        const automation =
            data.automation || {};

        const automationToggles = [
            "alwaysOnline",
            "fakeTyping",
            "fakeRecording",
            "statusSeen",
            "statusReact",
            "statusReply",
            "autoReact",
            "autoRead",
            "autoBlock",
            "antiSpam",
            "antiLink",
            "antiBug",
            "antiCall"
        ];

        automationToggles.forEach(key => {
            setChecked(
                key,
                automation[key]
            );
        });


        /* EXCLUDED NUMBERS */

        setValue(
            "excludedNumbers",
            automation.excludedNumbers
        );


        /* ANTI DELETE */

        const antiDelete =
            automation.antiDelete || {};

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


        /* ANTI BOT */

        const antiBot =
            automation.antiBot || {};

        setChecked(
            "antiBotEnabled",
            antiBot.enabled
        );

        setValue(
            "antiBotAction",
            antiBot.action,
            "delete"
        );


        /* GROUP AUTOMATION */

        setValue(
            "groupAdmin",
            automation.groupAdmin
        );

        setValue(
            "groupOpen",
            automation.groupOpen
        );

        setValue(
            "groupClose",
            automation.groupClose
        );

        setValue(
            "groupBio",
            automation.groupBio
        );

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
            "Settings could not be loaded: " +
            error.message
        );

    }

}


/* =========================================
   WHATSAPP CONNECTION STATUS
========================================= */

async function loadConnectionStatus() {

    if (
        !el.connectionStatus ||
        !el.connectedNumber
    ) {
        return;
    }

    try {

        const response = await fetch(
            "/api/bot-status",
            {
                method: "GET",
                cache: "no-store",
                credentials: "same-origin"
            }
        );

        if (!response.ok) {
            throw new Error(
                "Connection status unavailable."
            );
        }

        const result = await response.json();

        const connected =
            result.success === true &&
            result.connected === true;

        if (connected) {

            el.connectionStatus.textContent =
                "🟢 CONNECTED";

            el.connectedNumber.textContent =
                result.number
                    ? "📱 " + result.number
                    : "📱";

        } else {

            el.connectionStatus.textContent =
                "🔴 DEKONEKTE";

            el.connectedNumber.textContent =
                "📱";

        }

        if (el.whatsappLogout) {
            el.whatsappLogout.disabled =
                !connected;
        }

    } catch (error) {

        console.error(
            "[KING DEMONS] Connection status error:",
            error
        );

        el.connectionStatus.textContent =
            "🔴 DEKONEKTE";

        el.connectedNumber.textContent =
            "📱";

        if (el.whatsappLogout) {
            el.whatsappLogout.disabled = true;
        }

    }

}


/* =========================================
   SAVE SETTINGS
========================================= */

async function saveSettings() {

    const settings =
        getSettingsData();


    /* REQUIRED FIELDS */

    if (
        !settings.botName ||
        !settings.prefix ||
        !settings.ownerName
    ) {

        showSettingsMessage(
            "Bot name, prefix and owner name are required."
        );

        return;

    }


    /* OWNER NUMBER VALIDATION */

    if (
        !/^[0-9]{8,15}$/.test(
            settings.ownerNumber
        )
    ) {

        showSettingsMessage(
            "Enter a valid owner WhatsApp number with country code."
        );

        return;

    }


    /* REACTION VALIDATION */

    if (
        !["ai", "random"].includes(
            settings.autoReaction.mode
        )
    ) {

        showSettingsMessage(
            "Invalid auto reaction mode."
        );

        return;

    }


    /* ANTI DELETE VALIDATION */

    if (
        !["inbox", "group", "all"].includes(
            settings.automation.antiDelete.mode
        )
    ) {

        showSettingsMessage(
            "Invalid Anti-Delete mode."
        );

        return;

    }

    if (
        !["same-chat", "owner"].includes(
            settings.automation.antiDelete.action
        )
    ) {

        showSettingsMessage(
            "Invalid Anti-Delete action."
        );

        return;

    }


    /* ANTI BOT VALIDATION */

    if (
        !["delete", "delete-kick"].includes(
            settings.automation.antiBot.action
        )
    ) {

        showSettingsMessage(
            "Invalid Anti-Bot action."
        );

        return;

    }


    /* BUTTON LOADING */

    if (el.saveButton) {

        el.saveButton.disabled = true;

        el.saveButton.textContent =
            "Saving...";

    }


    try {

        const response = await fetch(
            "/api/settings",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify(settings)
            }
        );

        const result =
            await response.json();

        if (
            !response.ok ||
            !result.success
        ) {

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

            el.saveButton.textContent =
                "💾 Save Settings";

        }

    }

}


/* =========================================
   WHATSAPP LOGOUT
========================================= */

async function logoutWhatsApp() {

    const confirmed = window.confirm(
        "Ou vle dekonekte sesyon WhatsApp bot la vre?"
    );

    if (!confirmed) {
        return;
    }

    if (el.whatsappLogout) {

        el.whatsappLogout.disabled = true;

        el.whatsappLogout.textContent =
            "Logging out...";

    }


    try {

        const response = await fetch(
            "/api/bot-logout",
            {
                method: "POST",

                credentials: "same-origin"
            }
        );

        const result =
            await response.json();

        if (
            !response.ok ||
            !result.success
        ) {

            throw new Error(
                result.message ||
                "Logout failed."
            );

        }

        showSettingsMessage(
            "WhatsApp session logged out.",
            true
        );

        await loadConnectionStatus();

    } catch (error) {

        console.error(
            "[KING DEMONS] WhatsApp logout error:",
            error
        );

        showSettingsMessage(
            error.message ||
            "WhatsApp logout failed."
        );

    } finally {

        if (el.whatsappLogout) {

            el.whatsappLogout.textContent =
                "🟠 Logout WhatsApp";

            await loadConnectionStatus();

        }

    }

}


/* =========================================
   INITIALIZE SETTINGS PANEL
========================================= */

function initializeSettings() {

    if (!el.saveButton) {

        console.error(
            "[KING DEMONS] Save Settings button not found."
        );

        return;

    }


    /* SAVE BUTTON */

    el.saveButton.addEventListener(
        "click",
        saveSettings
    );


    /* WHATSAPP LOGOUT BUTTON */

    if (el.whatsappLogout) {

        el.whatsappLogout.addEventListener(
            "click",
            logoutWhatsApp
        );

    }


    /* LOAD DATA */

    loadSettings();

    loadConnectionStatus();


    /* REFRESH CONNECTION EVERY 10 SECONDS */

    setInterval(
        loadConnectionStatus,
        10000
    );

}


/* =========================================
   DOM READY
========================================= */

if (
    document.readyState === "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initializeSettings
    );

} else {

    initializeSettings();

}


/* =========================================
   By DEMONS-TECH
========================================= */
