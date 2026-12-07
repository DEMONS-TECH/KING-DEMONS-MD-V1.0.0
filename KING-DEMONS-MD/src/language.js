'use strict';

const config = require('../config');

const translations = {
    en: {
        welcome: 'Welcome to KING DEMONS MD!',
        connected: 'WhatsApp connected successfully.',
        disconnected: 'WhatsApp disconnected.',
        error: 'An error occurred. Please try again.',
        commandNotFound: 'Command not found.',
        ownerOnly: 'This command is only for the bot owner.',
        adminOnly: 'Only group administrators can use this command.',
        processing: 'Please wait, processing...',
        success: 'Operation completed successfully.',
        languageChanged: 'Your language has been changed to English.',
        menuTitle: 'KING DEMONS MD COMMAND MENU'
    },

    fr: {
        welcome: 'Bienvenue sur KING DEMONS MD !',
        connected: 'WhatsApp connecté avec succès.',
        disconnected: 'WhatsApp déconnecté.',
        error: 'Une erreur est survenue. Veuillez réessayer.',
        commandNotFound: 'Commande introuvable.',
        ownerOnly: 'Cette commande est réservée au propriétaire du bot.',
        adminOnly: 'Seuls les administrateurs du groupe peuvent utiliser cette commande.',
        processing: 'Veuillez patienter, traitement en cours...',
        success: 'Opération terminée avec succès.',
        languageChanged: 'Votre langue a été changée en français.',
        menuTitle: 'MENU DES COMMANDES KING DEMONS MD'
    },

    es: {
        welcome: '¡Bienvenido a KING DEMONS MD!',
        connected: 'WhatsApp conectado correctamente.',
        disconnected: 'WhatsApp desconectado.',
        error: 'Ha ocurrido un error. Inténtalo de nuevo.',
        commandNotFound: 'Comando no encontrado.',
        ownerOnly: 'Este comando es solo para el propietario del bot.',
        adminOnly: 'Solo los administradores del grupo pueden usar este comando.',
        processing: 'Por favor espera, procesando...',
        success: 'Operación completada correctamente.',
        languageChanged: 'Tu idioma ha cambiado al español.',
        menuTitle: 'MENÚ DE COMANDOS KING DEMONS MD'
    }
};

class LanguageManager {
    constructor() {
        this.defaultLanguage = config.DEFAULT_LANGUAGE || 'en';
        this.languages = translations;
        this.userLanguages = new Map();
    }

    // Verifye si lang lan disponib
    isValidLanguage(language) {
        return Object.prototype.hasOwnProperty.call(
            this.languages,
            language
        );
    }

    // Chwazi lang pou yon itilizatè
    setLanguage(userId, language) {
        if (!userId) {
            throw new Error('User ID is required.');
        }

        if (!this.isValidLanguage(language)) {
            throw new Error('Unsupported language.');
        }

        this.userLanguages.set(userId, language);

        return true;
    }

    // Jwenn lang itilizatè a
    getLanguage(userId) {
        return this.userLanguages.get(userId) ||
            this.defaultLanguage;
    }

    // Jwenn tradiksyon yon mesaj
    getText(userId, key, variables = {}) {
        const language = this.getLanguage(userId);

        let message =
            this.languages[language]?.[key] ||
            this.languages[this.defaultLanguage]?.[key] ||
            key;

        for (const [name, value] of Object.entries(variables)) {
            message = message.replaceAll(
                `{${name}}`,
                String(value)
            );
        }

        return message;
    }

    // Retounen tout lang ki disponib
    getAvailableLanguages() {
        return Object.keys(this.languages);
    }

    // Retounen tout tradiksyon yon lang
    getTranslations(language) {
        if (!this.isValidLanguage(language)) {
            language = this.defaultLanguage;
        }

        return this.languages[language];
    }

    // Retounen lang default la
    getDefaultLanguage() {
        return this.defaultLanguage;
    }
}

module.exports = new LanguageManager();