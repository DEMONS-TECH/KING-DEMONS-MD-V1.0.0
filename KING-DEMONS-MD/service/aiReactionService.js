
"use strict";

/**
 * Service intelligent de réaction automatique aux statuts WhatsApp.
 * Les paramètres sont chargés depuis le store de chaque session.
 */

const settingsStore = require("../src/settingsStore");
const emojisDisponibles = require("../assets/reactionEmojis");

class AIReactionService {
    constructor(options = {}) {
        this.sessionId = options.sessionId || "default";
        this.settings = settingsStore.createSessionStore(
            this.sessionId
        );

        this.socket = options.socket || null;
        this.aiService = options.aiService || null;

        this.derniersStatuts = new Set();

        this.actualiserParametres();
    }

    definirSocket(socket) {
        this.socket = socket;
    }

    definirIA(aiService) {
        this.aiService = aiService;
    }

    definirSession(sessionId) {
        this.sessionId = sessionId;
        this.settings = settingsStore.createSessionStore(
            sessionId
        );

        this.actualiserParametres();
    }

    
lireParametresReaction() {
    try {
        const donnees = this.settings.readSettings();

        return {
            ...(donnees.autoReaction || {}),

            // Le réglage Status React reste indépendant.
            statusReact:
                donnees.automation?.statusReact === true
        };

    } catch (erreur) {
        console.error(
            "[AI REACTION] Erreur de lecture :",
            erreur.message
        );

        return {
            enabled: false,
            statusReact: false,
            mode: "ai",
            statusEmojis: [],
            autoEmojis: []
        };
    }
}

    choisirEmojiAleatoire(liste = emojisDisponibles) {
        if (!Array.isArray(liste) || liste.length === 0) {
            return "❤️";
        }

        const index = Math.floor(
            Math.random() * liste.length
        );

        return liste[index];
    }

    async choisirEmoji(contenu) {
        if (this.mode === "custom") {
            return this.choisirEmojiAleatoire(
                this.statusEmojis.length > 0
                    ? this.statusEmojis
                    : emojisDisponibles
            );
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
        const contenu =
            message?.message?.ephemeralMessage?.message ||
            message?.message?.viewOnceMessage?.message ||
            message?.message?.viewOnceMessageV2?.message ||
            message?.message ||
            {};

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
                this.derniersStatuts.has(identifiant)
            ) {
                return false;
            }

            this.derniersStatuts.add(identifiant);

            if (this.derniersStatuts.size > 2000) {
                const premier =
                    this.derniersStatuts.values().next().value;

                this.derniersStatuts.delete(premier);
            }

            const contenu = this.extraireContenu(message);
            const emoji = await this.choisirEmoji(contenu);

            await this.socket.sendMessage("status@broadcast", {
                react: {
                    text: emoji,
                    key: cle
                }
            });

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

    actualiserParametres() {
        const parametres = this.lireParametresReaction();

        this.enabled =
    parametres.enabled === true ||
    parametres.statusReact === true;

        this.mode = ["ai", "custom"].includes(parametres.mode)
            ? parametres.mode
            : "ai";

        this.statusEmojis = Array.isArray(
            parametres.statusEmojis
        )
            ? parametres.statusEmojis.filter(
                emoji => typeof emoji === "string" && emoji.trim()
            )
            : [];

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
            nombreEmojis: Array.isArray(this.statusEmojis)
                ? this.statusEmojis.length
                : 0,
            intelligenceArtificielle: Boolean(this.aiService)
        };
    }
}

module.exports = AIReactionService;
