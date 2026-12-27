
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
                // Status React rete endepandan.
                statusReact:
                    donnees.automation?.statusReact === true,

                mode: donnees.autoReaction?.mode || "ai",

                statusEmojis:
                    donnees.autoReaction?.statusEmojis || []
            };

        } catch (erreur) {
            console.error(
                "[STATUS REACTION] Erreur de lecture :",
                erreur.message
            );

            return {
                statusReact: false,
                mode: "ai",
                statusEmojis: []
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
                "[STATUS REACTION] Erreur IA :",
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

        // Idantifye moun ki pibliye status la.
        const destinataire =
            cle.participant ||
            message.participant;

        if (!destinataire) {
            console.error(
                "[STATUS REACTION] Impossible d'identifier l'auteur du statut."
            );
            return false;
        }

        this.derniersStatuts.add(identifiant);

        try {
            const contenu = this.extraireContenu(message);

            const emoji = await this.choisirEmoji(contenu);

            await this.socket.sendMessage(
                "status@broadcast",
                {
                    react: {
                        text: emoji,
                        key: cle
                    }
                },
                {
                    statusJidList: [destinataire]
                }
            );

            console.log(
                `[STATUS REACTION] Réaction envoyée : ${emoji} | Auteur : ${destinataire}`
            );

            if (this.derniersStatuts.size > 2000) {
                const premier =
                    this.derniersStatuts.values().next().value;

                this.derniersStatuts.delete(premier);
            }

            return emoji;

        } catch (erreur) {
            // Pèmèt yon lòt tantativ si premye a echwe.
            this.derniersStatuts.delete(identifiant);

            console.error(
                "[STATUS REACTION] Échec de la réaction :",
                erreur.message
            );

            return false;
        }
    }

    actualiserParametres() {
        const parametres = this.lireParametresReaction();

        // Status React depann sèlman de switch statusReact la.
        this.enabled = parametres.statusReact === true;

        this.mode = ["ai", "custom"].includes(parametres.mode)
            ? parametres.mode
            : "ai";

        this.statusEmojis = Array.isArray(
            parametres.statusEmojis
        )
            ? parametres.statusEmojis.filter(
                emoji =>
                    typeof emoji === "string" &&
                    emoji.trim()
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
            nombreEmojis: this.statusEmojis.length,
            intelligenceArtificielle: Boolean(this.aiService)
        };
    }
}

module.exports = AIReactionService;
