/* =========================================
   KING DEMONS MD V1.0.0
   DASHBOARD APP
   DEMONS-TECH
========================================= */

const PANEL_CONFIG = {
    name: "KING DEMONS MD",
    version: "1.0.0",
    healthEndpoint: "/api/health",
    refreshInterval: 15000
};

// HTML ELEMENTS
const botStatus = document.getElementById("botStatus");
const panelStatus = document.getElementById("panelStatus");
const botVersion = document.getElementById("botVersion");

const musicButton = document.getElementById("musicButton");
const panelMusic = document.getElementById("panelMusic");
const logoutButton = document.getElementById("logoutButton");

// UPDATE PANEL STATUS
function setPanelStatus(status) {
    if (panelStatus) {
        panelStatus.textContent = status;
    }
}

// UPDATE BOT STATUS
function setBotStatus(status) {
    if (botStatus) {
        botStatus.textContent = status;
    }
}

// UPDATE VERSION
function setBotVersion(version) {
    if (botVersion) {
        botVersion.textContent = version || PANEL_CONFIG.version;
    }
}

// CHECK PANEL HEALTH
async function checkPanelHealth() {
    try {
        const response = await fetch(
            PANEL_CONFIG.healthEndpoint,
            {
                method: "GET",
                cache: "no-store"
            }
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

// MUSIC BUTTON
function updateMusicButton(isPlaying) {
    if (!musicButton) return;

    musicButton.textContent = isPlaying
        ? "⏸ Pause Music"
        : "▶ Play Music";
}

// TOGGLE MUSIC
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

// MUSIC EVENTS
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
    if (!confirm("Are you sure you want to logout?")) {
        return;
    }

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
            throw new Error(
                result.message || "Logout failed."
            );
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

// LOGOUT BUTTON EVENT
if (logoutButton) {
    logoutButton.addEventListener("click", logoutAdmin);
}

// REFRESH DASHBOARD
async function refreshDashboard() {
    await checkPanelHealth();
}

// START DASHBOARD
async function startDashboard() {
    console.log(
        "KING DEMONS MD - Dashboard Started"
    );

    await refreshDashboard();

    setInterval(
        refreshDashboard,
        PANEL_CONFIG.refreshInterval
    );
}

// INITIALIZE
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startDashboard
    );
} else {
    startDashboard();
}