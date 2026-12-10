/* =========================================
   KING DEMONS MD V1.0.0
   WEB CONTROL PANEL - APP.JS
   DEMONS-TECH
========================================= */

// PANEL CONFIGURATION
const PANEL_CONFIG = {
    name: "KING DEMONS MD",
    version: "1.0.0",
    healthEndpoint: "/api/health",
    refreshInterval: 15000
};

// SELECT HTML ELEMENTS
const botStatus = document.getElementById("botStatus");
const panelStatus = document.getElementById("panelStatus");
const botVersion = document.getElementById("botVersion");

const musicButton = document.getElementById("musicButton");
const panelMusic = document.getElementById("panelMusic");

// CHECK PANEL STATUS
function setPanelStatus(status) {
    if (!panelStatus) return;

    panelStatus.textContent = status;
}

// CHECK BOT STATUS
function setBotStatus(status) {
    if (!botStatus) return;

    botStatus.textContent = status;
}

// UPDATE BOT VERSION
function setBotVersion(version) {
    if (!botVersion) return;

    botVersion.textContent = version || PANEL_CONFIG.version;
}

// FETCH PANEL HEALTH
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
            throw new Error("Panel API response error");
        }

        const data = await response.json();

        if (data.success) {
            setPanelStatus("ONLINE");
            setBotStatus(data.bot || "ONLINE");
            setBotVersion(data.version);

            return data;
        }

        throw new Error("Panel health check failed");

    } catch (error) {
        console.error(
            "[KING DEMONS] Health error:",
            error.message
        );

        setPanelStatus("OFFLINE");
        setBotStatus("UNKNOWN");

        return null;
    }
}

// MUSIC PLAYER
function updateMusicButton(isPlaying) {
    if (!musicButton) return;

    musicButton.textContent = isPlaying
        ? "⏸ Pause Music"
        : "▶ Play Music";
}

async function toggleMusic() {
    if (!panelMusic) {
        console.error("Panel music element not found.");
        return;
    }

    if (panelMusic.paused) {
        try {
            await panelMusic.play();
            updateMusicButton(true);

        } catch (error) {
            console.error(
                "[KING DEMONS] Music error:",
                error.message
            );

            updateMusicButton(false);
        }

    } else {
        panelMusic.pause();
        updateMusicButton(false);
    }
}

// MUSIC BUTTON EVENT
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

// REFRESH PANEL INFORMATION
async function refreshDashboard() {
    await checkPanelHealth();
}

// START DASHBOARD
async function startDashboard() {
    console.log(
        "KING DEMONS MD V1.0.0 - Dashboard Started"
    );

    await refreshDashboard();

    setInterval(
        refreshDashboard,
        PANEL_CONFIG.refreshInterval
    );
}

// RUN WHEN PAGE LOADS
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startDashboard
    );
} else {
    startDashboard();
}