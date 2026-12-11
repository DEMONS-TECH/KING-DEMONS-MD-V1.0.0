
/**
 * Service intelligent de réaction automatique aux statuts WhatsApp.
 * Les emojis sont chargés depuis le dossier assets.
 */

"use strict";

const emojisDisponibles = require("../assets/reactionEmojis");

const fs = require("fs");
const path = require("path");

const FICHIER_PARAMETRES = path.join(
    __dirname,
    "../panel/data/settings.json"
);

// READ PANEL SETTINGS
function lireParametresReaction() {
    try {
        const donnees = JSON.parse(
            fs.readFileSync(FICHIER_PARAMETRES, "utf8")
        );

        return donnees.autoReaction || {
            enabled: false,
            mode: "ai",
            cooldown: 3000
        };
    } catch (erreur) {
        return {
            enabled: false,
            mode: "ai",
            cooldown: 3000
        };
    }
}

class AIReactionService {
    constructor(options = {}) {
        const parametres = lireParametresReaction();

        this.socket = options.socket || null;
        this.aiService = options.aiService || null;

        this.enabled = parametres.enabled === true;

        this.mode = ["ai", "random"].includes(parametres.mode)
            ? parametres.mode
            : "ai";

        this.cooldown = Math.min(
            60000,
            Math.max(1000, Number(parametres.cooldown) || 3000)
        );

        this.derniereReaction = new Map();
    }

    definirSocket(socket) {
        this.socket = socket;
    }

    definirIA(aiService) {
        this.aiService = aiService;
    }

    choisirEmojiAleatoire() {
        if (
            !Array.isArray(emojisDisponibles) ||
            emojisDisponibles.length === 0
        ) {
            return "❤️";
        }

        const index = Math.floor(
            Math.random() * emojisDisponibles.length
        );

        return emojisDisponibles[index];
    }

        async choisirEmoji(contenu) {
        if (this.mode === "random") {
            return this.choisirEmojiAleatoire();
        }

        if (
            !this.aiService ||
            typeof this.aiService.generate !== "function"
        ) {
            return this.choisirEmojiAleatoire();
        }

        try {
            const prompt = `
Tu es un système intelligent de réaction aux statuts WhatsApp.

Analyse le contenu suivant et choisis UN SEUL emoji dans cette liste :
${emojisDisponibles.join(" ")}

Contenu du statut :
${contenu || "Statut sans texte"}

Règles :
- Choisis un emoji adapté au contexte.
- Utilise uniquement un emoji de la liste.
- Ne donne aucune explication.
- Ne retourne aucun texte supplémentaire.
`;

            const resultat = await this.aiService.generate(
                prompt,
                {
                    temperature: 0.2,
                    maxTokens: 20
                }
            );

            const reponse = typeof resultat === "string"
                ? resultat
                : resultat?.text || resultat?.content || "";

            const emojiChoisi = emojisDisponibles.find(
                emoji => reponse.includes(emoji)
            );

            return emojiChoisi || this.choisirEmojiAleatoire();

        } catch (erreur) {
            console.error(
                "[AI REACTION] Erreur de sélection :",
                erreur.message
            );

            return this.choisirEmojiAleatoire();
        }
    }

    extraireContenu(message) {
        const contenu = message?.message || {};

        return (
            contenu.conversation ||
            contenu.extendedTextMessage?.text ||
            contenu.imageMessage?.caption ||
            contenu.videoMessage?.caption ||
            contenu.documentMessage?.caption ||
            ""
        );
    }

    async reagirAuStatut(message) {
        if (!this.enabled || !this.socket || !message?.key) {
            return false;
        }

        try {
            const cle = message.key;

            if (
                cle.remoteJid !== "status@broadcast" ||
                cle.fromMe
            ) {
                return false;
            }

            const identifiant = cle.id;

            if (
                !identifiant ||
                this.derniereReaction.has(identifiant)
            ) {
                return false;
            }

            const participant = cle.participant || identifiant;
            const maintenant = Date.now();
            const derniere = this.derniereReaction.get(participant) || 0;

            if (maintenant - derniere < this.cooldown) {
                return false;
            }

            const contenu = this.extraireContenu(message);
            const emoji = await this.choisirEmoji(contenu);

            await this.socket.sendMessage("status@broadcast", {
                react: {
                    text: emoji,
                    key: cle
                }
            });

            this.derniereReaction.set(identifiant, maintenant);
            this.derniereReaction.set(participant, maintenant);

            console.log(
                `[AI REACTION] Réaction envoyée : ${emoji}`
            );

            return emoji;

        } catch (erreur) {
            console.error(
                "[AI REACTION] Échec de la réaction :",
                erreur.message
            );

            return false;
        }
    }

    // REFRESH SETTINGS FROM PANEL
    actualiserParametres() {
        const parametres = lireParametresReaction();

        this.enabled = parametres.enabled === true;

        this.mode = ["ai", "random"].includes(parametres.mode)
            ? parametres.mode
            : "ai";

        this.cooldown = Math.min(
            60000,
            Math.max(1000, Number(parametres.cooldown) || 3000)
        );

        return this.statut();
    }

    activer() {
        this.enabled = true;
    }

    desactiver() {
        this.enabled = false;
    }

    statut() {
        return {
            active: this.enabled,
            mode: this.mode,
            cooldown: this.cooldown,
            nombreEmojis: Array.isArray(emojisDisponibles)
                ? emojisDisponibles.length
                : 0,
            intelligenceArtificielle: Boolean(this.aiService)
        };
    }
}

module.exports = AIReactionService;
