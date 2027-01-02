
async function sendSettings(context) {
    const {
        sock,
        jid,
        sender,
        pushName,
        isGroup,
        sessionId
    } = context;

    // =========================================
    // SECURITY: OWNER DM ONLY
    // =========================================

    if (isGroup) {
        console.log('[SETTINGS BLOCKED] Group access denied');
        return false;
    }

    const settings = settingsStore.readSettings(sessionId);

    const ownerNumber = String(
        settings.ownerNumber ||
        config.OWNER_NUMBER ||
        ''
    ).replace(/\D/g, '');

    const senderNumber = String(
        sender || ''
    ).split('@')[0].split(':')[0].replace(/\D/g, '');

    if (!ownerNumber || senderNumber !== ownerNumber) {
        console.log('[SETTINGS BLOCKED] Unauthorized DM access');
        return false;
    }

    // =========================================
    // AUTHORIZED OWNER
    // =========================================

    const userName = pushName || 'Owner';
    const userNumber = getPhoneNumber(sender);

    const settingsMessage = buildSettingsMessage(
        settings,
        userName,
        userNumber
    );

    if (fs.existsSync(LOGO_PATH)) {
        await sock.sendMessage(jid, {
            image: fs.readFileSync(LOGO_PATH),
            caption: settingsMessage
        });
    } else {
        console.warn('[SETTINGS SERVICE] assets/logo.png pa jwenn.');

        await sock.sendMessage(jid, {
            text: settingsMessage
        });
    }

    const access = panelAccessService.createAccessCode(
        sender,
        sessionId
    );

    const panelUrl = getPanelUrl();

    const loginMessage = buildLoginMessage(
        ownerNumber,
        access.code,
        panelUrl
    );

    await sock.sendMessage(jid, {
        text: loginMessage,
        interactiveButtons: [
            {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: 'COPY CODE',
                    copy_code: access.code
                })
            }
        ]
    });

    const instructionMessage =
`To change your bot's settings, please click on the web link in the message above and go to the web page.

Use the ownerNumber and password provided in the message above to change your settings.

After submitting the settings on the web, your bot will be updated with the new settings within three minutes.`;

    await sock.sendMessage(jid, {
        text: instructionMessage
    });

    return true;
}
