
/**
 * COMMAND: OWNER
 * KING DEMONS MD V1.0.0
 * DEMONS-TECH
 */

"use strict";

const config = require("../src/config");

module.exports = {
    name: "owner",
    aliases: ["creator", "dev", "developer"],
    description: "Montre enfòmasyon sou pwopriyetè bot la.",
    category: "general",

    execute: async (context) => {
        const { sock, jid, message } = context;

        try {
            const ownerName = config.OWNER_NAME || "KING DEMONS";

            // Jwenn tout nimewo OWNER yo.
            const ownerNumbers = [
                ...(Array.isArray(config.OWNER_NUMBERS)
                    ? config.OWNER_NUMBERS
                    : []),
                config.OWNER_NUMBER || ""
            ];

            // Netwaye epi retire nimewo ki repete yo.
            const uniqueNumbers = [
                ...new Set(
                    ownerNumbers
                        .flatMap(number => String(number).split(/[;,\n]/))
                        .map(number => number.replace(/\D/g, ""))
                        .filter(Boolean)
                )
            ];

            let ownerText =
                `👑 *KING DEMONS MD — OWNER*\n` +
                `━━━━━━━━━━━━━━━━━━\n` +
                `👨‍💻 *Developer:* ${ownerName}\n` +
                `🤖 *Bot:* ${config.BOT_NAME || "KING DEMONS MD"}\n` +
                `🏷️ *Version:* ${config.BOT_VERSION || "1.0.0"}\n`;

            if (uniqueNumbers.length > 0) {
                ownerText +=
                    `📱 *WhatsApp:* ${uniqueNumbers
                        .map(number => `+${number}`)
                        .join(" / ")}\n`;

                ownerText += uniqueNumbers
                    .map((number, index) =>
                        `${index + 1}️⃣ 🔗 *Contact:* https://wa.me/${number}`
                    )
                    .join("\n") + "\n";
            } else {
                ownerText +=
                    `📱 *WhatsApp:* No OWNER number configured.\n`;
            }

            ownerText +=
                `━━━━━━━━━━━━━━━━━━\n` +
                `© DEMONS-TECH`;

            await sock.sendMessage(
                jid,
                { text: ownerText },
                { quoted: message }
            );

        } catch (error) {
            console.error("[OWNER ERROR]:", error);

            await sock.sendMessage(
                jid,
                {
                    text: "❌ Unable to retrieve OWNER information."
                },
                { quoted: message }
            );
        }
    }
};
