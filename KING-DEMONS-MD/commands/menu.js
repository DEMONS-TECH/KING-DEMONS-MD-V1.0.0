const config = require('../src/config');

async function menuCommand(context) {
    const { sock, jid, pushName, prefix } = context;

    const botName = config.BOT_NAME || 'KING DEMONS MD';
    const version = config.BOT_VERSION || '1.0.0';
    const ownerName = config.OWNER_NAME || 'DEMONS-TECH';
    const commandPrefix = prefix || config.PREFIX || '.';

    const menu = `
╭━━━━━━━━━━━━━━━━━━━━╮
       👑 *${botName}*
           *V${version}*
╰━━━━━━━━━━━━━━━━━━━━╯

👋 Bonjou ${pushName || 'Itilizatè'}!

🤖 Mwen se ${botName},
yon WhatsApp Multi-Functional Bot.

👨‍💻 Developer: ${ownerName}
⚙️ Prefix: ${commandPrefix}
📡 Status: ONLINE

━━━━━━━━━━━━━━━━━━━━
          📚 *MAIN MENU*
━━━━━━━━━━━━━━━━━━━━

╭━━━〔 🛠️ GENERAL 〕
┃ ${commandPrefix}help
┃ ${commandPrefix}ping
┃ ${commandPrefix}alive
┃ ${commandPrefix}info
┃ ${commandPrefix}owner
┃ ${commandPrefix}uptime
┃ ${commandPrefix}speed
┃ ${commandPrefix}runtime
┃ ${commandPrefix}report
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 👥 GROUP 〕
┃ ${commandPrefix}tagall
┃ ${commandPrefix}hidetag
┃ ${commandPrefix}kick
┃ ${commandPrefix}add
┃ ${commandPrefix}promote
┃ ${commandPrefix}demote
┃ ${commandPrefix}mute
┃ ${commandPrefix}unmute
┃ ${commandPrefix}ban
┃ ${commandPrefix}unban
┃ ${commandPrefix}warn
┃ ${commandPrefix}warnings
┃ ${commandPrefix}resetwarn
┃ ${commandPrefix}antilink
┃ ${commandPrefix}antispam
┃ ${commandPrefix}antibot
┃ ${commandPrefix}welcome
┃ ${commandPrefix}goodbye
┃ ${commandPrefix}open
┃ ${commandPrefix}close
┃ ${commandPrefix}revoke
┃ ${commandPrefix}groupname
┃ ${commandPrefix}groupbio
┃ ${commandPrefix}grouppic
┃ ${commandPrefix}groupinfo
┃ ${commandPrefix}groupinvite
┃ ${commandPrefix}groupdesc
┃ ${commandPrefix}grouplink
┃ ${commandPrefix}groupowner
┃ ${commandPrefix}groupmembers
┃ ${commandPrefix}join
┃ ${commandPrefix}leave
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🖼️ PROFILE & STATUS 〕
┃ ${commandPrefix}status
┃ ${commandPrefix}setstatus
┃ ${commandPrefix}statusview
┃ ${commandPrefix}setpp
┃ ${commandPrefix}getpp
┃ ${commandPrefix}savepp
┃ ${commandPrefix}delpp
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🤖 ARTIFICIAL INTELLIGENCE 〕
┃ ${commandPrefix}ai
┃ ${commandPrefix}imagine
┃ ${commandPrefix}translate
┃ ${commandPrefix}summarize
┃ ${commandPrefix}ask
┃ ${commandPrefix}clearai
┃ ${commandPrefix}chatbot
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🎨 STICKER & MEDIA 〕
┃ ${commandPrefix}sticker
┃ ${commandPrefix}take
┃ ${commandPrefix}toimg
┃ ${commandPrefix}tovideo
┃ ${commandPrefix}tomp3
┃ ${commandPrefix}togif
┃ ${commandPrefix}resize
┃ ${commandPrefix}crop
┃ ${commandPrefix}blur
┃ ${commandPrefix}viewonce
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🎙️ AUDIO & VOICE 〕
┃ ${commandPrefix}tts
┃ ${commandPrefix}totext
┃ ${commandPrefix}transcribe
┃ ${commandPrefix}voice
┃ ${commandPrefix}bass
┃ ${commandPrefix}nightcore
┃ ${commandPrefix}slow
┃ ${commandPrefix}deep
┃ ${commandPrefix}reverse
┃ ${commandPrefix}audioinfo
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🎵 MUSIC & VIDEO 〕
┃ ${commandPrefix}play
┃ ${commandPrefix}video
┃ ${commandPrefix}lyrics
┃ ${commandPrefix}search
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 ⚽ SPORTS 〕
┃ ${commandPrefix}football
┃ ${commandPrefix}livescore
┃ ${commandPrefix}standings
┃ ${commandPrefix}fixtures
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🌍 TOOLS 〕
┃ ${commandPrefix}weather
┃ ${commandPrefix}calculator
┃ ${commandPrefix}define
┃ ${commandPrefix}qr
┃ ${commandPrefix}shortlink
┃ ${commandPrefix}currency
┃ ${commandPrefix}password
┃ ${commandPrefix}screenshot
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 ⚙️ SETTINGS 〕
┃ ${commandPrefix}language
┃ ${commandPrefix}settings
┃ ${commandPrefix}prefix
┃ ${commandPrefix}autoread
┃ ${commandPrefix}autoreact
┃ ${commandPrefix}autotyping
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 🎁 REFERRAL SYSTEM 〕
┃ ${commandPrefix}parrain
┃ ${commandPrefix}mycode
┃ ${commandPrefix}claim
┃ ${commandPrefix}referralstats
╰━━━━━━━━━━━━━━━━━━

╭━━━〔 👑 OWNER 〕
┃ ${commandPrefix}backup
┃ ${commandPrefix}restore
┃ ${commandPrefix}restart
┃ ${commandPrefix}shutdown
┃ ${commandPrefix}broadcast
┃ ${commandPrefix}block
┃ ${commandPrefix}unblockuser
┃ ${commandPrefix}logs
╰━━━━━━━━━━━━━━━━━━

━━━━━━━━━━━━━━━━━━━━
👑 *${botName} V${version}*
⚡ Developed by ${ownerName}
🚀 Powered by DEMONS-TECH
━━━━━━━━━━━━━━━━━━━━
`;

    try {
        await sock.sendMessage(jid, {
            text: menu
        });

    } catch (error) {
        console.error('[MENU ERROR]', error);

        await sock.sendMessage(jid, {
            text: '❌ Mwen pa kapab montre meni an kounye a.'
        });
    }
}

module.exports = {
    name: 'menu',
    aliases: ['helpall', 'commands'],
    description: 'Montre meni prensipal tout kòmand bot la',
    category: 'General',
    execute: menuCommand
};