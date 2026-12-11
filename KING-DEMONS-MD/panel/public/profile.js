async function loadProfile() {
    const message = document.getElementById("profileMessage");

    try {
        const response = await fetch("/api/settings", {
            method: "GET",
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load profile");
        }

        const result = await response.json();
        const settings = result.settings || result;

        document.getElementById("profileBotName").textContent =
            settings.botName || "Not configured";

        document.getElementById("profilePrefix").textContent =
            settings.prefix || "!";

        document.getElementById("profileLanguage").textContent =
            settings.language || "ht";

        document.getElementById("profileMode").textContent =
            settings.mode || "private";

        document.getElementById("profileOwnerName").textContent =
            settings.ownerName || "Not configured";

        document.getElementById("profileOwnerNumber").textContent =
            settings.ownerNumber || "Not configured";

    } catch (error) {
        if (message) {
            message.textContent =
                "Error loading profile. Please try again.";
        }
    }
}

document.addEventListener("DOMContentLoaded", loadProfile);
