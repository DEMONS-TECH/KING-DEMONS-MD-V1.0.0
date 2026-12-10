/* =========================================
   KING DEMONS MD V1.0.0
   ADMIN LOGOUT MANAGER
   DEMONS-TECH
========================================= */

const LOGOUT_CONFIG = {
    endpoint: "/api/logout",
    loginPage: "/login"
};

// LOGOUT MESSAGE
function showLogoutMessage(message) {
    alert(message);
}

// ADMIN LOGOUT
async function logoutAdmin() {
    const confirmation = confirm(
        "Are you sure you want to logout?"
    );

    if (!confirmation) return;

    const button = document.getElementById("logoutButton");

    if (button) {
        button.disabled = true;
        button.textContent = "Logging out...";
    }

    try {
        const response = await fetch(
            LOGOUT_CONFIG.endpoint,
            {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Logout failed."
            );
        }

        window.location.replace(
            LOGOUT_CONFIG.loginPage
        );

    } catch (error) {
        console.error(
            "[KING DEMONS LOGOUT]",
            error.message
        );

        showLogoutMessage(
            "Logout failed. Please try again."
        );

        if (button) {
            button.disabled = false;
            button.textContent = "🚪 Logout";
        }
    }
}

// INITIALIZE LOGOUT BUTTON
function initializeLogout() {
    const button = document.getElementById("logoutButton");

    if (!button) return;

    button.addEventListener("click", logoutAdmin);
}

// START
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeLogout
    );
} else {
    initializeLogout();
}