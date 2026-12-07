const fs = require('fs');
const path = require('path');

const commands = new Map();
const aliases = new Map();

const commandDirectory = __dirname;

function loadCommands() {
    commands.clear();
    aliases.clear();

    const files = fs.readdirSync(commandDirectory)
        .filter(file =>
            file.endsWith('.js') &&
            file !== 'index.js'
        );

    for (const file of files) {
        const filePath = path.join(commandDirectory, file);

        try {
            // Load the command file.
            delete require.cache[require.resolve(filePath)];

            const command = require(filePath);

            if (
                !command ||
                typeof command.name !== 'string' ||
                typeof command.execute !== 'function'
            ) {
                console.warn(
                    `[COMMAND LOADER] Fichye inyore: ${file}`
                );
                continue;
            }

            const commandName = command.name.toLowerCase();

            if (commands.has(commandName)) {
                console.warn(
                    `[COMMAND LOADER] Non kòmand deja egziste: ${commandName}`
                );
                continue;
            }

            commands.set(commandName, command);

            // Register command aliases.
            if (Array.isArray(command.aliases)) {
                for (const alias of command.aliases) {
                    if (typeof alias !== 'string') continue;

                    const normalizedAlias = alias.toLowerCase();

                    if (
                        commands.has(normalizedAlias) ||
                        aliases.has(normalizedAlias)
                    ) {
                        console.warn(
                            `[COMMAND LOADER] Alias deja itilize: ${normalizedAlias}`
                        );
                        continue;
                    }

                    aliases.set(normalizedAlias, commandName);
                }
            }

            console.log(
                `[COMMAND LOADED] ${commandName}`
            );

        } catch (error) {
            console.error(
                `[COMMAND ERROR] ${file}:`,
                error
            );
        }
    }

    console.log(
        `[COMMAND LOADER] ${commands.size} kòmand chaje avèk siksè.`
    );
}

// Find a command using its name or alias.
function getCommand(name) {
    if (!name) return null;

    const normalizedName = String(name).toLowerCase();

    const commandName =
        aliases.get(normalizedName) || normalizedName;

    return commands.get(commandName) || null;
}

// Execute a command.
async function executeCommand(context) {
    if (!context || !context.commandName) {
        return false;
    }

    const command = getCommand(context.commandName);

    if (!command) {
        return false;
    }

    try {
        await command.execute(context);
        return true;

    } catch (error) {
        console.error(
            `[COMMAND EXECUTION ERROR] ${command.name}:`,
            error
        );

        if (context.sock && context.jid) {
            await context.sock.sendMessage(context.jid, {
                text: '❌ Yon erè rive pandan ekzekisyon kòmand sa a.'
            }).catch(sendError => {
                console.error(
                    '[COMMAND ERROR MESSAGE]',
                    sendError
                );
            });
        }

        return false;
    }
}

// Return all registered commands.
function getCommands() {
    return Array.from(commands.values());
}

// Load commands when this file is imported.
loadCommands();

module.exports = {
    loadCommands,
    executeCommand,
    getCommand,
    getCommands
};