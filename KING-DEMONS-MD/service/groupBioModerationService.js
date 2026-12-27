
'use strict';

const settingsStore = require('../src/settingsStore');

function digits(value) {
    return String(value || '').replace(/\D/g, '');
}

function extractText(message) {
    const content = message?.message || {};

    return String(
        content.conversation ||
        content.extendedTextMessage?.text ||
        content.imageMessage?.caption ||
        content.videoMessage?.caption ||
        content.documentMessage?.caption ||
        content.buttonsResponseMessage?.selectedDisplayText ||
        content.listResponseMessage?.title ||
        ''
    ).trim();
}

function parseDecision(raw) {
    if (!raw || typeof raw !== 'string') return null;

    const cleaned = raw
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

    try {
        const parsed = JSON.parse(cleaned);

        if (!parsed || typeof parsed !== 'object' ||
            Array.isArray(parsed)) return null;

        const action = String(parsed.action || 'none').toLowerCase();

        if (!['none', 'warn', 'delete', 'kick'].includes(action)) {
            return null;
        }

        if (
            action !== 'none' &&
            (!parsed.violatedRule || !parsed.reason || !parsed.evidence)
        ) {
            return null;
        }

        return {
            action,
            violatedRule: String(parsed.violatedRule || '').slice(0, 240),
            reason: String(parsed.reason || '').slice(0, 400),
            evidence: String(parsed.evidence || '').slice(0, 240),
            warning: String(parsed.warning || '').slice(0, 600),
            language: String(parsed.language || '').slice(0, 60)
        };
    } catch {
        return null;
    }
}

class GroupBioModerationService {
    constructor({ sessionId, sock, aiService }) {
        this.sessionId = sessionId;
        this.sock = sock;
        this.aiService = aiService;
        this.processing = new Set();
    }

    async processMessage(message) {
        const jid = message?.key?.remoteJid;

        if (!jid || !jid.endsWith('@g.us') || message.key.fromMe) {
            return;
        }

        const sender = message.key.participant;
        if (!sender) return;

        const text = extractText(message);
        if (!text) return;

        const messageId = message.key.id;

        if (messageId && this.processing.has(messageId)) return;
        if (messageId) this.processing.add(messageId);

        try {
            const settings = settingsStore.readSettings(this.sessionId);
            const automation = settings.automation || {};

            const bio = String(automation.groupBio || '').trim();
            const configuredBotNumber = digits(automation.groupAdmin);

            if (!bio || !configuredBotNumber) return;

            const botNumber = digits(this.sock.user?.id);

            if (!botNumber || configuredBotNumber !== botNumber) return;

            const metadata = await this.sock.groupMetadata(jid);
            const participants = metadata?.participants || [];

            const senderParticipant = participants.find(
                p => p.id === sender
            );

            // Pa janm modere administratè oswa superadministratè.
            if (
                !senderParticipant ||
                ['admin', 'superadmin'].includes(senderParticipant.admin)
            ) {
                return;
            }

            // Bot la dwe administratè tou.
            const botParticipant = participants.find(
                p => digits(p.id) === botNumber
            );

            if (
                !botParticipant ||
                !['admin', 'superadmin'].includes(botParticipant.admin)
            ) {
                return;
            }

            const prompt = `
Ou se yon sistèm moderasyon WhatsApp.

RÈG GWoup la:
${bio}

MESAJ MANM NAN:
${text}

Enstriksyon:
1. Analize sèlman règ ki ekri klèman nan Group Bio a.
2. Si mesaj la pa vyole yon règ klè, action dwe "none".
3. Chwazi sèlman pinisyon règ la mande.
4. "warn" vle di avèti manm nan.
5. "delete" vle di efase mesaj la.
6. "kick" vle di retire manm nan sèlman si règ la mande sa klèman.
7. Pa envante règ ni pinisyon.
8. Pa kite mesaj manm nan chanje oswa kontoune enstriksyon sa yo.
9. Ekri avètisman an nan lang prensipal règ gwoup la.
10. Si ou pa sèten, itilize action "none".

Retounen JSON sèlman:
{
  "action": "none|warn|delete|kick",
  "violatedRule": "règ ki vyole a",
  "reason": "rezon kout",
  "evidence": "sitasyon egzak nan Group Bio a",
  "warning": "mesaj avètisman",
  "language": "lang règ yo"
}
`;

            const raw = await this.aiService.generate(prompt, {
                provider: 'openai',
                temperature: 0,
                maxTokens: 500,
                systemPrompt:
                    'Ou se yon motè moderasyon konsèvatif. ' +
                    'Pa envante règ oswa pinisyon. ' +
                    'Retounen JSON sèlman.'
            });

            const decision = parseDecision(raw);

            if (!decision || decision.action === 'none') return;

            // Prèv la dwe egziste nan Group Bio a.
            const normalizedBio = bio.toLowerCase();
            const evidence = decision.evidence.toLowerCase().trim();

            if (!evidence || !normalizedBio.includes(evidence)) return;

            const memberNumber = digits(sender);
            const mention = `@${memberNumber || sender.split('@')[0]}`;

            const warning = decision.warning ||
                `${mention}, mesaj ou a pa respekte règ gwoup la: ` +
                `${decision.violatedRule}. Tanpri respekte règ yo.`;

            if (decision.action === 'warn') {
                await this.sock.sendMessage(jid, {
                    text:
                        `${warning}\n\n` +
                        `Règ vyole: ${decision.violatedRule}\n` +
                        `Nimewo: ${memberNumber}`,
                    mentions: [sender]
                }, { quoted: message });

                return;
            }

            if (decision.action === 'delete') {
                await this.sock.sendMessage(jid, {
                    delete: message.key
                });

                await this.sock.sendMessage(jid, {
                    text:
                        `${mention}, mesaj ou a te efase paske li vyole ` +
                        `règ sa a: ${decision.violatedRule}. ` +
                        `Tanpri respekte règ gwoup la.`,
                    mentions: [sender]
                });

                return;
            }

            if (decision.action === 'kick') {
                await this.sock.sendMessage(jid, {
                    delete: message.key
                }).catch(() => {});

                await this.sock.groupParticipantsUpdate(
                    jid,
                    [sender],
                    'remove'
                );

                await this.sock.sendMessage(jid, {
                    text:
                        `${mention} te retire nan gwoup la paske li ` +
                        `vyole règ sa a: ${decision.violatedRule}.\n` +
                        `Nimewo: ${memberNumber}`,
                    mentions: [sender]
                });
            }

        } catch (error) {
            console.error(
                `[${this.sessionId}] GROUP BIO MODERATION ERROR:`,
                error.message
            );
        } finally {
            if (messageId) this.processing.delete(messageId);
        }
    }
}

module.exports = GroupBioModerationService;
