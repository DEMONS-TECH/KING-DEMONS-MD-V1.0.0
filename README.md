
<p align="center">
  <img src="./king-demons.png" alt="KING DEMONS MD Bot Logo"/>
</p>

<h1 align="center">
  <strong>👑 KING DEMONS MD</strong>
</h1>

<p align="center">
  <strong>VERSION 1.0.0</strong>
</p>

<p align="center">
  <strong>By DEMONS-TECH</strong>
</p>

<p align="center">
  <strong>WhatsApp Multi-Functional Automation Bot</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Powerful-E53935?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Intelligent-1565C0?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Secure-2E7D32?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Multi--Language-7B1FA2?style=for-the-badge" />
</p>

---

📌 ABOUT THE PROJECT

KING DEMONS MD is a WhatsApp automation project developed by DEMONS-TECH, focused on intelligent automation, AI assistance, group management, and useful WhatsApp tools.

The project is designed to provide a structured, multilingual, and user-friendly experience.

Version 1.0.0 is the starter release. Additional features are planned for future updates.

✨ FEATURES

Feature| Description
🔗 Pairing Code| Connect WhatsApp using Baileys
🗄️ Database| PostgreSQL integration
👤 User System| Individual user records
🌍 Languages| English, French and Spanish
🎟️ Referral System| Generate and redeem referral codes
🤖 AI Assistant| AI-powered conversations
💬 Chat History| Separate conversation history per user
🛡️ Rate Limiting| Basic usage protection
👥 Group Management| Group administration commands
🔄 Reconnection| Automatic reconnection handling
🚀 Deployment| Railway deployment support

🌍 SUPPORTED LANGUAGES

- 🇺🇸 English
- 🇫🇷 Français
- 🇪🇸 Español

🧰 REQUIREMENTS

Before installing KING DEMONS MD, make sure you have:

- Node.js 20 or newer
- PostgreSQL database
- Git
- WhatsApp account supporting linked devices
- Railway account (for cloud deployment)

⚙️ INSTALLATION

1. Clone the repository

git clone https://github.com/DEMONS-TECH/KING-DEMONS-MD-V1.0.0.git
cd KING-DEMONS-MD-V1.0.0/KING-DEMONS-MD

2. Configure environment variables

Copy ".env.example" to ".env" and configure:

DATABASE_URL=your_postgresql_database_url
PHONE_NUMBER=509XXXXXXXX
OWNER_NUMBER=509XXXXXXXX
BOT_PREFIX=.
OPENAI_API_KEY=your_openai_api_key

Note: Use international phone number format without "+" or spaces.

3. Install dependencies

npm install

4. Start the bot

npm start

Follow the pairing instructions displayed in the terminal.

On WhatsApp, go to:

Settings → Linked Devices → Link a Device

Enter the pairing code when requested.

🚀 RAILWAY DEPLOYMENT

1. Push your repository to GitHub.
2. Create a new project on Railway.
3. Deploy your GitHub repository.
4. Set the Root Directory to:

/KING-DEMONS-MD

5. Add a PostgreSQL database.
6. Configure the required environment variables.
7. Create a persistent Railway Volume mounted at:

/app/sessions

8. Deploy the application.
9. Complete WhatsApp pairing.

Important: Persistent session storage is required to preserve the WhatsApp connection across deployments.

📱 BOT COMMANDS

Command| Description
".menu"| Display the main menu
".help"| Show available commands
".ping"| Check bot response
".lang en"| Set English
".lang fr"| Set French
".lang es"| Set Spanish
".settings"| Open settings
".referral"| Generate referral information
".redeem CODE"| Redeem a referral code
".ai question"| Ask the AI assistant
".clearai"| Clear AI conversation history

👥 GROUP ADMINISTRATION

Command| Description
".close"| Close the group
".open"| Open the group
".promote"| Promote a member
".demote"| Demote an administrator
".kick"| Remove a member

Note: Some commands require administrator permissions.

🛠️ FUTURE DEVELOPMENT

The following features are planned but are not included in the current starter version:

- Video and music downloading integrations
- WhatsApp status downloader
- Deleted-message archive
- View Once media tools
- Sticker creation and conversion
- Audio conversion
- Speech-to-text
- Text-to-speech
- Live football scores
- Advanced anti-link and anti-tag protection
- Welcome and goodbye messages
- Interactive connection and settings interfaces
- Advanced monitoring, backups and automated tests

📂 PROJECT STRUCTURE

KING-DEMONS-MD-V1.0.0/
│
├── README.md
├── demons-tech-logo.png
│
└── KING-DEMONS-MD/
    ├── .gitignore
    ├── package.json
    ├── .env.example
    ├── Dockerfile
    │
    ├── src/
    │   ├── index.js
    │   ├── config/
    │   ├── database/
    │   ├── commands/
    │   ├── handlers/
    │   └── utils/
    │
    └── sessions/

🔐 SECURITY & RESPONSIBLE USE

- Never publish your ".env" file.
- Never expose WhatsApp session files or credentials.
- Never share pairing codes or API keys.
- Keep sensitive configuration private.
- Avoid unsolicited bulk messaging.
- Configure database backups and application monitoring.

WhatsApp Compatibility: Baileys uses an unofficial WhatsApp Web protocol. WhatsApp changes may affect compatibility. For business-critical deployments, consider evaluating the official WhatsApp Business Platform.

👨‍💻 DEVELOPER

<p align="center">
  <strong>DEMONS-TECH</strong>
</p><p align="center">
  <strong>Software Engineering • Artificial Intelligence • Automation • Technology</strong>
</p>⚖️ DISCLAIMER

KING DEMONS MD is an independent project. It is not affiliated with, authorized, maintained, sponsored, or officially endorsed by WhatsApp or Meta.

Use this software responsibly and respect WhatsApp's terms and applicable laws.

---

<p align="center">
  <strong>👑 KING DEMONS MD V1.0.0</strong>
</p><p align="center">
  Developed with dedication by <strong>DEMONS-TECH</strong>
</p><p align="center">
  <strong>INNOVATION • INTELLIGENCE • TECHNOLOGY</strong>
</p>
