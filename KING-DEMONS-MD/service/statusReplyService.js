"use strict";

/**
 * KING DEMONS MD
 * STATUS REPLY SERVICE
 *
 * - Analyse WhatsApp Status text, image and video.
 * - Selects a relevant emoji using AI.
 * - Replies privately to the Status owner.
 * - Quotes the original Status to display its preview.
 * - Limits replies to one per person every 24 hours.
 */

const OpenAI = require("openai");
const pino = require("pino");

const {
    downloadMediaMessage
} = require("@whiskeysockets/baileys");

const emojisDisponibles = require("../assets/reactionEmojis");

const { spawn } = require("child_process");
const ffmpegPath = require("ffmpeg-static");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const STICKER_DIR = path.join(
    __dirname,
    "../assets/status-stickers"
);

// =====================================
// CONFIGURATION
// =====================================

const LOGGER = pino({ level: "silent" });

// Yon sèl repons pou chak moun chak 24 èdtan.
const REPLY_INTERVAL = 24 * 60 * 60 * 1000;

class StatusReplyService {

    constructor(options = {}) {
        this.socket = options.socket || null;
        this.aiService = options.aiService || null;

        this.enabled = options.enabled !== false;

        this.cooldown = Math.max(
            1000,
            Number(options.cooldown) || REPLY_INTERVAL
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
    // GET AVAILABLE STATUS STICKERS
    // =====================================

    getStickerFiles() {
        if (!fs.existsSync(STICKER_DIR)) {
            return [];
        }

        return fs.readdirSync(STICKER_DIR)
            .filter(file => /\.webp$/i.test(file))
            .map(file => path.join(STICKER_DIR, file));
    }

    // =====================================
    // RANDOM STICKER FALLBACK
    // =====================================

    choisirStickerAleatoire(files) {
        if (!files.length) {
            throw new Error("Aucun sticker disponible.");
        }

        const index = Math.floor(Math.random() * files.length);

        return files[index];
    }

    // =====================================
    // CREATE STICKER CONTACT SHEET
    // =====================================

    async creerContactSheet(files) {
        const columns = 10;
        const cellWidth = 100;
        const cellHeight = 110;
        const rows = Math.ceil(files.length / columns);

        const overlays = [];

        for (let i = 0; i < files.length; i++) {
            const x = (i % columns) * cellWidth;
            const y = Math.floor(i / columns) * cellHeight;

            const sticker = await sharp(files[i])
                .resize(88, 88, {
                    fit: "contain",
                    background: {
                        r: 255,
                        g: 255,
                        b: 255,
                        alpha: 0
                    }
                })
                .png()
                .toBuffer();

            overlays.push({
                input: sticker,
                left: x + 6,
                top: y
            });

            const label = Buffer.from(`
                <svg width="100" height="22">
                    <rect width="100" height="22" fill="#222"/>
                    <text x="50" y="16"
                        font-size="14"
                        text-anchor="middle"
                        fill="white">${i + 1}</text>
                </svg>
            `);

            overlays.push({
                input: label,
                left: x,
                top: y + 88
            });
        }

        return sharp({
            create: {
                width: columns * cellWidth,
                height: rows * cellHeight,
                channels: 4,
                background: {
                    r: 255,
                    g: 255,
                    b: 255,
                    alpha: 1
                }
            }
        })
            .composite(overlays)
            .jpeg({ quality: 75 })
            .toBuffer();
    }

    // =====================================
    // AI STICKER SELECTION
    // =====================================

    async choisirStickerAvecAI(message, files) {
        const client = this.getOpenAI();

        const contactSheet = await this.creerContactSheet(files);

        const texte = this.extraireTexte(message);
        const media = this.getMediaInfo(message);

        const userContent = [
            {
                type: "text",
                text: `
Tu dois choisir UN SEUL sticker dans cette collection.

Le Status WhatsApp contient :
${texte || "Aucun texte"}

Voici la collection des stickers numérotés.
Analyse le Status et choisis le sticker qui correspond
le mieux à son contenu, son émotion et son contexte.

Règles :
- Choisis uniquement un numéro visible dans la collection.
- Ne choisis pas plusieurs stickers.
- Retourne uniquement le numéro.
`
            }
        ];

        if (media) {
            let statusBuffer = await this.telechargerMedia(message);

            if (media.type === "video") {
                statusBuffer = await this.extraireImageVideo(statusBuffer);
            }

            const statusMime = media.type === "video"
                ? "image/jpeg"
                : media.mimetype;

            userContent.push({
                type: "image_url",
                image_url: {
                    url: `data:${statusMime};base64,${statusBuffer.toString("base64")}`,
                    detail: "low"
                }
            });
        }

        userContent.push({
            type: "image_url",
            image_url: {
                url: `data:image/jpeg;base64,${contactSheet.toString("base64")}`,
                detail: "high"
            }
        });

        const response = await client.chat.completions.create({
            model: "gpt-4o-mini",
            temperature: 0,
            max_tokens: 20,
            messages: [
                {
                    role: "user",
                    content: userContent
                }
            ]
        });

        const result =
            response.choices[0]?.message?.content || "";

        const match = result.match(/\b\d+\b/);

        if (!match) {
            throw new Error("L'IA n'a pas retourné de numéro valide.");
        }

        const index = Number(match[0]) - 1;

        if (index < 0 || index >= files.length) {
            throw new Error("Numéro de sticker invalide.");
        }

        return files[index];
    }

    // =====================================
    // REPLY TO STATUS WITH ONE STICKER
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

        const uniqueId = `${participant}:${statusId}`;

        // Pa trete menm Status la de fwa.
        if (this.processedStatuses.has(uniqueId)) {
            return false;
        }

        const now = Date.now();

        const lastReply =
            this.lastReplies.get(participant) || 0;

        // Pa voye yon lòt repons bay menm moun nan
        // anvan 24 èdtan fin pase.
        if (now - lastReply < this.cooldown) {
            console.log(
                `[STATUS REPLY] Limit 24h atteint : ${participant}`
            );

            return false;
        }

        // Bloke imedyatman doublon Status la.
        this.processedStatuses.add(uniqueId);

        try {
            console.log(
                `[STATUS REPLY] Analyse du Status : ${participant}`
            );

            const files = this.getStickerFiles();

            if (!files.length) {
                throw new Error("Le dossier status-stickers est vide.");
            }

            let stickerPath;

            // AI : sélection du sticker correspondant.
            try {
                stickerPath = await this.choisirStickerAvecAI(
                    message,
                    files
                );

                console.log(
                    "[STATUS REPLY] Sticker sélectionné par IA."
                );

            } catch (aiError) {
                console.log(
                    "[STATUS REPLY] IA indisponible, sélection aléatoire :",
                    aiError.message
                );

                stickerPath = this.choisirStickerAleatoire(files);
            }

            const stickerBuffer = await fs.promises.readFile(
                stickerPath
            );

            if (!stickerBuffer.length) {
                throw new Error("Le sticker sélectionné est vide.");
            }

            // Yon sèl sticker ak Status orijinal la an aperçu.
            await this.socket.sendMessage(
                participant,
                {
                    sticker: stickerBuffer,
                    mimetype: "image/webp"
                },
                {
                    quoted: message
                }
            );

            // Anrejistre lè repons lan reyisi.
            this.lastReplies.set(participant, Date.now());

            console.log(
                `[STATUS REPLY] Sticker envoyé : ${path.basename(stickerPath)}`
            );

            return true;

        } catch (error) {
            this.processedStatuses.delete(uniqueId);

            console.error(
                "[STATUS REPLY] Erreur :",
                error.message
            );

            return false;

        } finally {
            // Limite memwa pou evite Set la grandi san rete.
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