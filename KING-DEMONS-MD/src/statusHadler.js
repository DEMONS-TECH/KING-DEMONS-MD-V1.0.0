'use strict';

const config = require('../config');

class StatusHandler {
    constructor() {
        this.enabled = true;
        this.seenStatuses = new Set();
    }

    // Verifye si mesaj la se yon Status WhatsApp
    isStatus(message) {
        return message?.key?.remoteJid === 'status@broadcast';
    }

    // Jwenn enfòmasyon Status la
    getStatusInfo(message) {
        if (!this.isStatus(message)) return null;

        return {
            id: message.key.id || null,
            sender: message.key.participant || null,
            timestamp: message.messageTimestamp || null,
            message: message.message || null
        };
    }

    // Verifye si Status la deja trete
    isAlreadyProcessed(statusId) {
        return this.seenStatuses.has(statusId);
    }

    // Anrejistre Status ki deja trete
    markAsProcessed(statusId) {
        if (!statusId) return false;

        this.seenStatuses.add(statusId);

        // Limite kantite ID ki rete nan memwa
        if (this.seenStatuses.size > 1000) {
            const firstId = this.seenStatuses.values().next().value;
            this.seenStatuses.delete(firstId);
        }

        return true;
    }

    // Aktive oswa dezaktive sistèm Status la
    setEnabled(value) {
        this.enabled = Boolean(value);
        return this.enabled;
    }

    // Verifye si sistèm nan aktive
    isEnabled() {
        return this.enabled;
    }

    // Jere nouvo evènman Status
    async handleStatus(sock, message) {
        try {
            if (!this.enabled) return;

            if (!this.isStatus(message)) return;

            const info = this.getStatusInfo(message);

            if (!info || !info.id) return;

            if (this.isAlreadyProcessed(info.id)) return;

            this.markAsProcessed(info.id);

            console.log(
                `📸 New WhatsApp Status received from: ${info.sender || 'Unknown'}`
            );

            // Fonksyon Status yo ka ajoute nan service/
            // San kontoune vi prive itilizatè yo.

            return info;

        } catch (error) {
            console.error(
                '❌ Status Handler Error:',
                error.message
            );
        }
    }
}

module.exports = new StatusHandler();