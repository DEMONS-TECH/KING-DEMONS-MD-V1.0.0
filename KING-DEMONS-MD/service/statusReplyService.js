
"use strict";

/**
 * KING DEMONS MD
 * STATUS REPLY SERVICE
 *
 * - Analyse WhatsApp Status text, image and video.
 * - Selects a relevant emoji using AI.
 * - Replies privately to the Status owner.
 * - Quotes the original Status to display its preview.
 */

const OpenAI = require("openai");
const pino = require("pino");

const {
    downloadMediaMessage
} = require("@whiskeysockets/baileys");

const emojisDisponibles = require("../assets/reactionEmojis");

const { spawn } = require("child_process");
const ffmpegPath = require("ffmpeg-static");

// =====================================
// CONFIGURATION
// =====================================

const LOGGER = pino({ level: "silent" });

class StatusReplyService {

    constructor(options = {}) {
        this.socket = options.socket || null;
        this.aiService = options.aiService || null;

        this.enabled = options.enabled !== false;

        this.cooldown = Math.max(
            1000,
            Number(options.cooldown) || 3000
        );

        this.processedStatuses = new Set();
        this.lastReplies = new Map();

        this.openai = null;
    }

    // =====================================
    // SOCKET
    // =====================================

    setSocket(socket) {
        this.socket = socket;
    }

    setAI(aiService) {
        this.aiService = aiService;
    }

    setEnabled(value) {
        this.enabled = Boolean(value);
        return this.enabled;
    }

    // =====================================
    // UNWRAP STATUS MESSAGE
    // =====================================

    unwrapMessage(message) {
        let content = message?.message || {};

        while (content) {
            if (content.ephemeralMessage?.message) {
                content = content.ephemeralMessage.message;
                continue;
            }

            if (content.viewOnceMessage?.message) {
                content = content.viewOnceMessage.message;
                continue;
            }

            if (content.viewOnceMessageV2?.message) {
                content = content.viewOnceMessageV2.message;
                continue;
            }

            if (content.documentWithCaptionMessage?.message) {
                content = content.documentWithCaptionMessage.message;
                continue;
            }

            break;
        }

        return content || {};
    }

    // =====================================
    // EXTRACT STATUS TEXT
    // =====================================

    extraireTexte(message) {
        const content = this.unwrapMessage(message);

        return (
            content.conversation ||
            content.extendedTextMessage?.text ||
            content.imageMessage?.caption ||
            content.videoMessage?.caption ||
            content.documentMessage?.caption ||
            ""
        );
    }

    // =====================================
    // GET STATUS MEDIA
    // =====================================

    getMediaInfo(message) {
        const content = this.unwrapMessage(message);

        if (content.imageMessage) {
            return {
                type: "image",
                mimetype:
                    content.imageMessage.mimetype || "image/jpeg"
            };
        }

        if (content.videoMessage) {
            return {
                type: "video",
                mimetype:
                    content.videoMessage.mimetype || "video/mp4"
            };
        }

        if (content.stickerMessage) {
            return {
                type: "sticker",
                mimetype:
                    content.stickerMessage.mimetype || "image/webp"
            };
        }

        return null;
    }

    // =====================================
    // DOWNLOAD STATUS MEDIA
    // =====================================

    async telechargerMedia(message) {
        if (!this.socket) {
            throw new Error("WhatsApp socket indisponible.");
        }

        const buffer = await downloadMediaMessage(
            message,
            "buffer",
            {},
            {
                logger: LOGGER,
                reuploadRequest: this.socket.updateMediaMessage
            }
        );

        if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
            throw new Error("Impossible de télécharger le média.");
        }

        return buffer;
    }

    // =====================================
    // EXTRACT VIDEO FRAME
    // =====================================

    async extraireImageVideo(videoBuffer) {
        if (!ffmpegPath) {
            throw new Error("FFmpeg indisponible.");
        }

        return new Promise((resolve, reject) => {
            const process = spawn(ffmpegPath, [
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                "pipe:0",
                "-frames:v",
                "1",
                "-f",
                "image2pipe",
                "-vcodec",
                "mjpeg",
                "pipe:1"
            ]);

            const chunks = [];
            let errorOutput = "";

            process.stdout.on("data", chunk => {
                chunks.push(chunk);
            });

            process.stderr.on("data", chunk => {
                errorOutput += chunk.toString();
            });

            process.on("error", reject);

            process.on("close", code => {
                if (code !== 0 || chunks.length === 0) {
                    return reject(
                        new Error(
                            errorOutput || "Extraction vidéo échouée."
                        )
                    );
                }

                resolve(Buffer.concat(chunks));
            });

            process.stdin.on("error", () => {});

            process.stdin.end(videoBuffer);
        });
    }

    // =====================================
    // OPENAI VISION CLIENT
    // =====================================

    getOpenAI() {
        if (this.openai) {
            return this.openai;
        }

        if (!process.env.OPENAI_API_KEY) {
            throw new Error("OPENAI_API_KEY manquante.");
        }

        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY,
            timeout: 60000
        });

        return this.openai;
    }

    // =====================================
    // CHOOSE EMOJI FROM TEXT
    // =====================================

    async choisirEmojiTexte(texte) {
        if (!this.aiService) {
            return "❤️";
        }

        const prompt = `
Analyse ce Status WhatsApp et choisis UN SEUL emoji
qui représente le mieux son contenu.

Liste autorisée :
${emojisDisponibles.join(" ")}

Contenu :
${texte || "Status sans texte"}

Règles :
- Choisis l'emoji le plus adapté.
- Utilise uniquement un emoji de la liste.
- Ne donne aucune explication.
- Retourne uniquement l'emoji.
`;

        const result = await this.aiService.generate(
            prompt,
            {
                temperature: 0.1,
                maxTokens: 20
            }
        );

        return this.extraireEmoji(result);
    }

    // =====================================
    // CHOOSE EMOJI FROM IMAGE
    // =====================================

    async choisirEmojiImage(buffer, mimetype, texte = "") {
        const client = this.getOpenAI();

        const imageBase64 = buffer.toString("base64");

        const imageUrl =
            `data:${mimetype};base64,${imageBase64}`;

        const response = await client.chat.completions.create({
            model: "gpt-4o-mini",
            temperature: 0.1,
            max_tokens: 20,

            messages: [
                {
                    role: "system",
                    content: `
Tu analyses des images de Status WhatsApp.
Choisis un seul emoji qui correspond à ce que montre l'image.
Réponds uniquement avec un emoji de la liste autorisée.
Liste :
${emojisDisponibles.join(" ")}
`
                },
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: `
Choisis l'emoji qui correspond le mieux à cette image.

Texte du Status :
${texte || "Aucun texte"}

Retourne uniquement un emoji.
`
                        },
                        {
                            type: "image_url",
                            image_url: {
                                url: imageUrl,
                                detail: "low"
                            }
                        }
                    ]
                }
            ]
        });

        return this.extraireEmoji(
            response.choices[0]?.message?.content || ""
        );
    }

    // =====================================
    // EXTRACT VALID EMOJI
    // =====================================

    extraireEmoji(resultat) {
        const texte = String(resultat || "");

        const emoji = emojisDisponibles.find(item =>
            texte.includes(item)
        );

        return emoji || "❤️";
    }

    // =====================================
    // ANALYSE STATUS
    // =====================================

    async analyserStatus(message) {
        const texte = this.extraireTexte(message);
        const media = this.getMediaInfo(message);

        // IMAGE OR STICKER
        if (
            media &&
            ["image", "sticker"].includes(media.type)
        ) {
            const buffer = await this.telechargerMedia(message);

            return await this.choisirEmojiImage(
                buffer,
                media.mimetype,
                texte
            );
        }

        // VIDEO
        if (media?.type === "video") {
            const videoBuffer =
                await this.telechargerMedia(message);

            const imageBuffer =
                await this.extraireImageVideo(videoBuffer);

            return await this.choisirEmojiImage(
                imageBuffer,
                "image/jpeg",
                texte
            );
        }

        // TEXT STATUS
        if (texte) {
            return await this.choisirEmojiTexte(texte);
        }

        return "❤️";
    }

    // =====================================
    // REPLY TO STATUS
    // =====================================

    async replyToStatus(message) {
        if (!this.enabled || !this.socket || !message?.key) {
            return false;
        }

        const key = message.key;

        if (
            key.remoteJid !== "status@broadcast" ||
            key.fromMe
        ) {
            return false;
        }

        const statusId = key.id;
        const participant = key.participant;

        if (!statusId || !participant) {
            return false;
        }

        if (this.processedStatuses.has(statusId)) {
            return false;
        }

        const now = Date.now();
        const lastReply =
            this.lastReplies.get(participant) || 0;

        if (now - lastReply < this.cooldown) {
            return false;
        }

        // Prevent duplicate processing
        this.processedStatuses.add(statusId);

        try {
            console.log(
                `[STATUS REPLY] Analysing Status from ${participant}`
            );

            const emoji = await this.analyserStatus(message);

            // Reply privately and quote original Status
            await this.socket.sendMessage(
                participant,
                {
                    text: emoji
                },
                {
                    quoted: message
                }
            );

            this.lastReplies.set(participant, Date.now());

            console.log(
                `[STATUS REPLY] Reply sent: ${emoji}`
            );

            return emoji;

        } catch (error) {
            this.processedStatuses.delete(statusId);

            console.error(
                "[STATUS REPLY] Error:",
                error.message
            );

            return false;
        } finally {
            // Limit memory usage
            if (this.processedStatuses.size > 1000) {
                const first =
                    this.processedStatuses.values().next().value;

                this.processedStatuses.delete(first);
            }
        }
    }

    // =====================================
    // STATUS
    // =====================================

    getStatus() {
        return {
            enabled: this.enabled,
            cooldown: this.cooldown,
            processedStatuses: this.processedStatuses.size,
            aiAvailable: Boolean(this.aiService),
            visionAvailable: Boolean(
                process.env.OPENAI_API_KEY
            )
        };
    }
}

module.exports = StatusReplyService;
