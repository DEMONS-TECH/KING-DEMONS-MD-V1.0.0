async function clearaiCommand(context) {
    const {
        sock,
        message,
        jid,
        sender
    } = context;

    try {
        // Prepare ID itilizatè a pou sistèm memwa AI a.
        const userId = sender;

        // TODO:
        // Konekte fonksyon sa a ak bazdone AI a
        // pou efase istwa konvèsasyon itilizatè a.

        return sock.sendMessage(jid, {
            text:
                '🧠 *KING DEMONS AI — CLEAR MEMORY*\n\n' +
                '⚠️ Sistèm memwa AI a poko konekte ak bazdone a.\n\n' +
                `👤 *Itilizatè:* @${userId.split('@')[0]}\n\n` +
                'Fonksyon efasman istwa a ap aktive lè sistèm memwa a fin entegre.\n\n' +
                '👑 Powered by DEMONS-TECH',
            mentions: [userId]
        }, { quoted: message });

    } catch (error) {
        console.error('[CLEARAI COMMAND ERROR]', error);

        return sock.sendMessage(jid, {
            text: '❌ Erè pandan preparasyon efasman memwa AI a.'
        }, { quoted: message });
    }
}

module.exports = {
    name: 'clearai',
    aliases: ['resetai', 'clearmemory'],
    description: 'Prepare efasman istwa konvèsasyon AI itilizatè a.',
    category: 'AI',
    execute: clearaiCommand
};