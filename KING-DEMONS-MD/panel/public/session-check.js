/* =========================================
   KING DEMONS MD V1.0.0
   ADMIN SESSION CHECK
   DEMONS-TECH
========================================= */

const SESSION_CONFIG = {
    endpoint: "/api/session",
    loginPage: "/login",
    interval: 30000
};

let sessionChecking = false;

// CHECK ADMIN SESSION
async function checkAdminSession() {
    if (sessionChecking) return;

    sessionChecking = true;

    try {
        const response = await fetch(
            SESSION_CONFIG.endpoint,
            {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store"
            }
        );

        if (response.status === 401) {
            window.location.replace(
                SESSION_CONFIG.loginPage
            );

            return;
        }

        if (!response.ok) {
            throw new Error("Session verification failed.");
        }

        const result = await response.json();

        if (!result.authenticated) {
            window.location.replace(
                SESSION_CONFIG.loginPage
            );
        }

    } catch (error) {
        console.error(
            "[KING DEMONS SESSION]",
            error.message
        );

    } finally {
        sessionChecking = false;
    }
}

// START SESSION MONITOR
function startSessionMonitor() {
    checkAdminSession();

    setInterval(
        checkAdminSession,
        SESSION_CONFIG.interval
    );
}

// INITIALIZE
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startSessionMonitor
    );
} else {
    startSessionMonitor();
}