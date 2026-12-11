"use strict";

const OpenAI = require("openai");
const EventEmitter = require("events");

class AIEngine extends EventEmitter {
    constructor(options = {}) {
        super();

        this.config = {
            provider: options.provider || process.env.AI_PROVIDER || "openai",
            model: options.model || process.env.AI_MODEL || "gpt-4o-mini",
            temperature: options.temperature ?? 0.7,
            maxTokens: options.maxTokens || 3000,
            timeout: options.timeout || 60000
        };

        this.providers = new Map();
        this.plugins = new Map();
        this.functions = new Map();
        this.conversations = new Map();
        this.memory = new Map();
        this.clients = new Map();

        this.registerDefaultProviders();
    }

    // =====================================
    // ENREGISTREMENT DES FOURNISSEURS IA
    // =====================================

    registerDefaultProviders() {
        this.registerProvider("openai", {
            initialize: () => {
                if (!process.env.OPENAI_API_KEY) {
                    throw new Error("La clé OPENAI_API_KEY est manquante.");
                }

                return new OpenAI({
                    apiKey: process.env.OPENAI_API_KEY,
                    timeout: this.config.timeout
                });
            },

            generate: async (client, messages, options) => {
                const response = await client.chat.completions.create({
                    model: options.model,
                    messages,
                    temperature: options.temperature,
                    max_tokens: options.maxTokens
                });

                return response.choices[0]?.message?.content || "";
            }
        });
    }

    registerProvider(name, provider) {
        if (
            !name ||
            typeof provider?.initialize !== "function" ||
            typeof provider?.generate !== "function"
        ) {
            throw new Error("Configuration du fournisseur IA invalide.");
        }

        this.providers.set(name, provider);
        this.emit("provider:registered", name);

        return this;
    }

    async useProvider(name) {
        const provider = this.providers.get(name);

        if (!provider) {
            throw new Error(`Fournisseur IA introuvable : ${name}`);
        }

        if (!this.clients.has(name)) {
            this.clients.set(name, await provider.initialize());
        }

        this.config.provider = name;

        return this.clients.get(name);
    }

    // =====================================
    // MOTEUR PRINCIPAL DE GENERATION
    // =====================================

    async generate(prompt, options = {}) {
        if (!prompt || typeof prompt !== "string") {
            throw new Error("Une instruction valide est obligatoire.");
        }

        const providerName = options.provider || this.config.provider;
        const provider = this.providers.get(providerName);

        if (!provider) {
            throw new Error("Fournisseur IA non enregistré.");
        }

        const client = await this.useProvider(providerName);

        this.emit("generation:start", { provider: providerName });

        try {
            const result = await provider.generate(
                client,
                [
                    {
                        role: "system",
                        content: options.systemPrompt ||
                            "Tu es KING DEMONS MD AI, un assistant multilingue intelligent. Tu comprends et communiques dans toutes les langues humaines. Réponds toujours dans la langue utilisée par l'utilisateur, sauf demande contraire."
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                {
                    model: options.model || this.config.model,
                    temperature: options.temperature ?? this.config.temperature,
                    maxTokens: options.maxTokens || this.config.maxTokens
                }
            );

            this.emit("generation:success", result);

            return String(result || "").trim();

        } catch (error) {
            this.emit("generation:error", error);
            throw error;
        }
    }

    // =====================================
    // DETECTION AUTOMATIQUE DE LA LANGUE
    // =====================================

    async detectLanguage(text) {
        if (!text || typeof text !== "string") {
            throw new Error("Le texte à analyser est obligatoire.");
        }

        const result = await this.generate(
            `Identifie la langue de ce texte.
Retourne uniquement le nom de la langue et son code ISO 639-1.

Texte :
${text}`,
            {
                temperature: 0,
                maxTokens: 50,
                systemPrompt: "Tu es un détecteur de langues multilingue précis. Réponds uniquement avec le nom de la langue et son code ISO."
            }
        );

        return result;
    }

    // =====================================
    // TRADUCTION UNIVERSELLE
    // =====================================

    async translate(text, targetLanguage, options = {}) {
        if (!text || typeof text !== "string") {
            throw new Error("Le texte à traduire est obligatoire.");
        }

        if (!targetLanguage || typeof targetLanguage !== "string") {
            throw new Error("La langue cible est obligatoire.");
        }

        return await this.generate(
            `Traduis fidèlement le texte suivant vers cette langue : ${targetLanguage}.

Règles :
- Conserve exactement le sens original.
- Respecte les expressions et les nuances culturelles.
- Conserve les noms propres, les liens, les chiffres et les emojis.
- Ne traduis pas les commandes techniques, les variables ou le code.
- N'ajoute aucune explication.
- Retourne uniquement la traduction.

Texte :
${text}`,
            {
                ...options,
                temperature: 0.2
            }
        );
    }

    // =====================================
    // REPONSE DANS LA LANGUE DE L'UTILISATEUR
    // =====================================

    async respond(prompt, options = {}) {
        return await this.generate(prompt, {
            ...options,
            systemPrompt: `Tu es KING DEMONS MD AI.
Comprends la langue de l'utilisateur et réponds naturellement dans cette même langue.
Tu peux communiquer dans toutes les langues humaines.
Si l'utilisateur demande une autre langue, utilise cette langue.
Ne change jamais la langue sans raison.`
        });
    }

    // =====================================
    // CHAT MULTILINGUE AVEC HISTORIQUE
    // =====================================

    async chat(userId, prompt, options = {}) {
        if (!userId || !prompt) {
            throw new Error("L'identifiant et le message sont obligatoires.");
        }

        const providerName = options.provider || this.config.provider;
        const provider = this.providers.get(providerName);

        if (!provider) {
            throw new Error("Fournisseur IA non disponible.");
        }

        const client = await this.useProvider(providerName);
        const conversationId = options.conversationId || String(userId);

        if (!this.conversations.has(conversationId)) {
            this.conversations.set(conversationId, []);
        }

        const history = this.conversations.get(conversationId);

        const messages = [
            {
                role: "system",
                content: `Tu es KING DEMONS MD AI.
Réponds dans la langue utilisée par l'utilisateur.
Tu comprends les langues du monde.
Respecte la langue préférée de l'utilisateur si elle est précisée.`
            },
            ...history,
            { role: "user", content: prompt }
        ];

        const result = await provider.generate(client, messages, {
            model: options.model || this.config.model,
            temperature: options.temperature ?? this.config.temperature,
            maxTokens: options.maxTokens || this.config.maxTokens
        });

        history.push(
            { role: "user", content: prompt },
            { role: "assistant", content: result }
        );

        const maxHistory = options.maxHistory || 20;

        if (history.length > maxHistory) {
            history.splice(0, history.length - maxHistory);
        }

        return result.trim();
    }

    // =====================================
    // TRADUCTION DES COMMANDES DU BOT
    // =====================================

    async translateCommand(command, targetLanguage) {
        if (!command || typeof command !== "object") {
            throw new Error("Les informations de la commande sont obligatoires.");
        }

        const result = await this.generate(
            `Traduis les informations de cette commande vers ${targetLanguage}.

Conserve impérativement :
- Le nom technique de la commande.
- Les préfixes et les paramètres.
- Les variables et les syntaxes exécutables.
- Les exemples de code.

Traduis uniquement les descriptions destinées aux utilisateurs.

Retourne un objet JSON valide contenant :
description, usage, example, category.

Informations :
${JSON.stringify({
    description: command.description || "",
    usage: command.usage || "",
    example: command.example || "",
    category: command.category || ""
})}`,
            {
                temperature: 0.1,
                maxTokens: 1500
            }
        );

        try {
            const clean = result.replace(/```json|```/g, "").trim();

            return {
                name: command.name || "",
                ...JSON.parse(clean)
            };
        } catch {
            throw new Error("La traduction de la commande est invalide.");
        }
    }

    // =====================================
    // MEMOIRE UTILISATEUR
    // =====================================

    saveMemory(userId, key, value) {
        if (!this.memory.has(userId)) {
            this.memory.set(userId, new Map());
        }

        this.memory.get(userId).set(key, value);

        return true;
    }

    getMemory(userId, key) {
        return this.memory.get(userId)?.get(key) ?? null;
    }

    getAllMemory(userId) {
        return Object.fromEntries(
            this.memory.get(userId) || new Map()
        );
    }

    deleteMemory(userId, key) {
        return this.memory.get(userId)?.delete(key) || false;
    }

    clearMemory(userId) {
        return this.memory.delete(userId);
    }

    // =====================================
    // SYSTEME DE FONCTIONS PERSONNALISEES
    // =====================================

    registerFunction(name, handler) {
        if (typeof handler !== "function") {
            throw new Error("La fonction doit être valide.");
        }

        this.functions.set(name, handler);

        return this;
    }

    async executeFunction(name, ...args) {
        const handler = this.functions.get(name);

        if (!handler) {
            throw new Error(`Fonction introuvable : ${name}`);
        }

        return await handler(...args);
    }

    // =====================================
    // SYSTEME DE PLUGINS
    // =====================================

    registerPlugin(name, plugin) {
        if (!plugin || typeof plugin !== "object") {
            throw new Error("Plugin invalide.");
        }

        this.plugins.set(name, plugin);

        return this;
    }

    getPlugin(name) {
        return this.plugins.get(name) || null;
    }

    async runPlugin(name, method, ...args) {
        const plugin = this.plugins.get(name);

        if (!plugin || typeof plugin[method] !== "function") {
            throw new Error("Plugin ou méthode introuvable.");
        }

        return await plugin[method](...args);
    }

    removePlugin(name) {
        return this.plugins.delete(name);
    }

    // =====================================
    // CONFIGURATION DYNAMIQUE
    // =====================================

    updateConfig(options = {}) {
        const allowed = [
            "model",
            "temperature",
            "maxTokens",
            "timeout"
        ];

        for (const key of allowed) {
            if (options[key] !== undefined) {
                this.config[key] = options[key];
            }
        }

        return this.getConfig();
    }

    getConfig() {
        return { ...this.config };
    }

    // =====================================
    // SUPPRESSION DES CONVERSATIONS
    // =====================================

    clearConversation(conversationId) {
        return this.conversations.delete(conversationId);
    }

    getConversation(conversationId) {
        return this.conversations.get(conversationId) || [];
    }

    // =====================================
    // ETAT DU MOTEUR IA
    // =====================================

    getStatus() {
        return {
            name: "KING DEMONS AI ENGINE",
            version: "1.0.0",
            provider: this.config.provider,
            model: this.config.model,
            providers: [...this.providers.keys()],
            plugins: [...this.plugins.keys()],
            functions: [...this.functions.keys()],
            conversations: this.conversations.size,
            memoryUsers: this.memory.size,
            multilingual: true
        };
    }
}

// =====================================
// EXPORTATION DU MOTEUR IA
// =====================================

const ai = new AIEngine();

module.exports = ai;
module.exports.AIEngine = AIEngine;