
/* =========================================
KING DEMONS MD V1.0.0
MULTI-SESSION DASHBOARD
DEMONS-TECH
========================================= */

const PANEL_CONFIG = {
    name: "KING DEMONS MD",
    version: "1.0.0",
    healthEndpoint: "/api/health",
    refreshInterval: 15000
};

const botStatus = document.getElementById("botStatus");
const panelStatus = document.getElementById("panelStatus");
const botVersion = document.getElementById("botVersion");

const musicButton = document.getElementById("musicButton");
const panelMusic = document.getElementById("panelMusic");
const logoutButton = document.getElementById("logoutButton");

const pairingForm = document.getElementById("pairingForm");
const phoneInput = document.getElementById("phoneNumber");
const pairButton = document.getElementById("pairButton");
const pairingMessage = document.getElementById("pairingMessage");
const pairingResult = document.getElementById("pairingResult");
const pairingCodeElement = document.getElementById("pairingCode");
const pairingCountdown = document.getElementById("pairingCountdown");
const connectionStatus = document.getElementById("connectionStatus");
const copyPairingCodeBtn = document.getElementById("copyPairingCodeBtn");

let activePhoneNumber = "";
let pairingPollTimer = null;
let statusPollTimer = null;
let countdownTimer = null;
let pairingSeconds = 0;

function setPanelStatus(status) {
    if (panelStatus) panelStatus.textContent = status;
}

function setBotStatus(status) {
    if (botStatus) botStatus.textContent = status;
}

function setBotVersion(version) {
    if (botVersion) {
        botVersion.textContent = version || PANEL_CONFIG.version;
    }
}

async function checkPanelHealth() {
    try {
        const response = await fetch(
            PANEL_CONFIG.healthEndpoint,
            { method: "GET", cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Panel health check failed.");
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error("Invalid health response.");
        }

        setPanelStatus("ONLINE");
        setBotStatus(data.bot || "ONLINE");
        setBotVersion(data.version);

        return data;
    } catch (error) {
        console.error("[KING DEMONS]", error.message);
        setPanelStatus("OFFLINE");
        setBotStatus("UNKNOWN");
        return null;
    }
}

// MUSIC
function updateMusicButton(isPlaying) {
    if (!musicButton) return;

    musicButton.textContent = isPlaying
        ? "⏸ Pause Music"
        : "▶ Play Music";
}

async function toggleMusic() {
    if (!panelMusic) return;

    if (panelMusic.paused) {
        try {
            await panelMusic.play();
            updateMusicButton(true);
        } catch (error) {
            console.error("[MUSIC]", error.message);
            updateMusicButton(false);
        }
    } else {
        panelMusic.pause();
        updateMusicButton(false);
    }
}

if (musicButton && panelMusic) {
    musicButton.addEventListener("click", toggleMusic);

    panelMusic.addEventListener("play", () => {
        updateMusicButton(true);
    });

    panelMusic.addEventListener("pause", () => {
        updateMusicButton(false);
    });

    updateMusicButton(false);
}

// ADMIN LOGOUT
async function logoutAdmin() {
    if (!confirm("Are you sure you want to logout?")) return;

    if (logoutButton) {
        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";
    }

    try {
        const response = await fetch("/api/logout", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Logout failed.");
        }

        window.location.replace("/login");
    } catch (error) {
        console.error("[LOGOUT]", error.message);
        alert("Unable to logout. Please try again.");

        if (logoutButton) {
            logoutButton.disabled = false;
            logoutButton.textContent = "🚪 Logout";
        }
    }
}

if (logoutButton) {
    logoutButton.addEventListener("click", logoutAdmin);
}

// PAIRING HELPERS
function stopPairingTimers() {
    if (pairingPollTimer) clearInterval(pairingPollTimer);
    if (statusPollTimer) clearInterval(statusPollTimer);
    if (countdownTimer) clearInterval(countdownTimer);

    pairingPollTimer = null;
    statusPollTimer = null;
    countdownTimer = null;
}

function showPairingMessage(message, isError = false) {
    if (!pairingMessage) return;

    pairingMessage.textContent = message;
    pairingMessage.style.color = isError ? "#ff6b6b" : "inherit";
}

function hidePairingCode() {
    if (pairingResult) pairingResult.hidden = true;
    if (pairingCodeElement) pairingCodeElement.textContent = "--------";
    if (pairingCountdown) pairingCountdown.textContent = "";

    if (copyPairingCodeBtn) {
        copyPairingCodeBtn.hidden = true;
        copyPairingCodeBtn.disabled = false;
        copyPairingCodeBtn.textContent = "📋 Copy Code";
    }
}

// COPY PAIRING CODE
async function copyPairingCode() {
    const code = String(
        pairingCodeElement?.textContent || ""
    ).trim();

    if (!code || code === "--------" || code === "EXPIRED") {
        showPairingMessage("No valid pairing code available.", true);
        return;
    }

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(code);
        } else {
            const textarea = document.createElement("textarea");
            textarea.value = code;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();

            const copied = document.execCommand("copy");
            textarea.remove();

            if (!copied) {
                throw new Error("Copy failed.");
            }
        }

        if (copyPairingCodeBtn) {
            copyPairingCodeBtn.textContent = "✅ Copied!";
        }

        showPairingMessage("Pairing code copied successfully!");

        setTimeout(() => {
            if (copyPairingCodeBtn) {
                copyPairingCodeBtn.textContent = "📋 Copy Code";
            }
        }, 2000);

    } catch (error) {
        console.error("[COPY CODE]", error.message);
        showPairingMessage(
            "Copy failed. Please select and copy the code manually.",
            true
        );
    }
}

if (copyPairingCodeBtn) {
    copyPairingCodeBtn.addEventListener("click", copyPairingCode);
}

function startCountdown(seconds) {
    pairingSeconds = seconds;

    if (pairingResult) pairingResult.hidden = false;

    if (copyPairingCodeBtn) {
        copyPairingCodeBtn.hidden = false;
        copyPairingCodeBtn.disabled = false;
        copyPairingCodeBtn.textContent = "📋 Copy Code";
    }

    if (countdownTimer) clearInterval(countdownTimer);

    function update() {
        if (pairingCountdown) {
            pairingCountdown.textContent =
                `Code display expires in ${pairingSeconds}s`;
        }

        if (pairingSeconds <= 0) {
            if (pairingCodeElement) {
                pairingCodeElement.textContent = "EXPIRED";
            }

            if (copyPairingCodeBtn) {
                copyPairingCodeBtn.hidden = true;
            }

            clearInterval(countdownTimer);
            countdownTimer = null;
            return;
        }

        pairingSeconds--;
    }

    update();
    countdownTimer = setInterval(update, 1000);
}

async function pollPairingCode() {
    if (!activePhoneNumber) return;

    try {
        const response = await fetch(
            `/api/whatsapp/pair/${encodeURIComponent(activePhoneNumber)}`,
            {
                method: "GET",
                cache: "no-store"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Pairing request failed.");
        }

        if (result.status === "ready" && result.code) {
            stopPairingTimers();

            if (pairingCodeElement) {
                pairingCodeElement.textContent = result.code;
            }

            startCountdown(Number(result.expiresIn) || 20);

            showPairingMessage(
                "Pairing code ready. Enter it in WhatsApp Linked Devices."
            );

            startConnectionStatusPolling();
            return;
        }

        showPairingMessage("Waiting for WhatsApp pairing code...");

    } catch (error) {
        console.error("[PAIRING POLL]", error.message);
        showPairingMessage(error.message, true);
        stopPairingTimers();

        if (pairButton) pairButton.disabled = false;
    }
}

async function checkWhatsAppStatus() {
    if (!activePhoneNumber) return false;

    try {
        const response = await fetch(
            `/api/whatsapp/status/${encodeURIComponent(activePhoneNumber)}`,
            { cache: "no-store" }
        );

        const result = await response.json();

        if (response.ok && result.connected) {
            stopPairingTimers();
            hidePairingCode();

            if (connectionStatus) {
                connectionStatus.textContent = "Status: CONNECTED";
                connectionStatus.style.color = "#22c55e";
            }

            showPairingMessage("WhatsApp connected successfully!");

            if (pairButton) {
                pairButton.disabled = false;
                pairButton.textContent = "Generate Pairing Code";
            }

            return true;
        }
    } catch (error) {
        console.error("[STATUS CHECK]", error.message);
    }

    return false;
}

function startConnectionStatusPolling() {
    if (statusPollTimer) clearInterval(statusPollTimer);

    statusPollTimer = setInterval(async () => {
        const connected = await checkWhatsAppStatus();

        if (connected) {
            stopPairingTimers();
        }
    }, 3000);
}

// GENERATE PAIRING CODE
if (pairingForm) {
    pairingForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        stopPairingTimers();
        hidePairingCode();

        const phoneNumber = String(phoneInput?.value || "")
            .replace(/\D/g, "");

        if (phoneNumber.length < 8 || phoneNumber.length > 15) {
            showPairingMessage("Enter a valid phone number.", true);
            return;
        }

        activePhoneNumber = phoneNumber;

        if (pairButton) {
            pairButton.disabled = true;
            pairButton.textContent = "Connecting...";
        }

        if (connectionStatus) {
            connectionStatus.textContent = "Status: CONNECTING";
            connectionStatus.style.color = "inherit";
        }

        showPairingMessage("Preparing your WhatsApp session...");

        try {
            const response = await fetch("/api/whatsapp/pair", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ phoneNumber })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to start WhatsApp session."
                );
            }

            showPairingMessage(
                "Session started. Waiting for pairing code..."
            );

            pairingPollTimer = setInterval(pollPairingCode, 1000);
            await pollPairingCode();

        } catch (error) {
            console.error("[PAIRING]", error.message);
            showPairingMessage(error.message, true);

            if (pairButton) {
                pairButton.disabled = false;
                pairButton.textContent = "Generate Pairing Code";
            }
        }
    });
}

// DASHBOARD
async function refreshDashboard() {
    await checkPanelHealth();
}

async function startDashboard() {
    console.log("KING DEMONS MD - Multi-Session Dashboard Started");

    await refreshDashboard();

    setInterval(
        refreshDashboard,
        PANEL_CONFIG.refreshInterval
    );
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startDashboard);
} else {
    startDashboard();
}
