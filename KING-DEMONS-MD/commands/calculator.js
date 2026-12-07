function calculate(expression) {
    const tokens = expression.match(
        /\d+(?:\.\d+)?|[()+\-*/%^]/g
    );

    if (!tokens || tokens.join('') !== expression.replace(/\s/g, '')) {
        throw new Error('Ekspresyon matematik la pa valab.');
    }

    let position = 0;

    function parseExpression() {
        let value = parseTerm();

        while (tokens[position] === '+' || tokens[position] === '-') {
            const operator = tokens[position++];
            const right = parseTerm();

            value = operator === '+'
                ? value + right
                : value - right;
        }

        return value;
    }

    function parseTerm() {
        let value = parsePower();

        while (
            ['*', '/', '%'].includes(tokens[position])
        ) {
            const operator = tokens[position++];
            const right = parsePower();

            if (operator === '*') value *= right;
            if (operator === '/') {
                if (right === 0) throw new Error('Divizyon pa zewo entèdi.');
                value /= right;
            }
            if (operator === '%') {
                if (right === 0) throw new Error('Modil pa zewo entèdi.');
                value %= right;
            }
        }

        return value;
    }

    function parsePower() {
        let value = parseUnary();

        if (tokens[position] === '^') {
            position++;
            const exponent = parsePower();
            value = Math.pow(value, exponent);
        }

        return value;
    }

    function parseUnary() {
        if (tokens[position] === '-') {
            position++;
            return -parseUnary();
        }

        if (tokens[position] === '+') {
            position++;
            return parseUnary();
        }

        return parsePrimary();
    }

    function parsePrimary() {
        const token = tokens[position++];

        if (token === '(') {
            const value = parseExpression();

            if (tokens[position++] !== ')') {
                throw new Error('Parantèz yo pa byen fèmen.');
            }

            return value;
        }

        if (!token || !/^\d+(?:\.\d+)?$/.test(token)) {
            throw new Error('Valè matematik la pa valab.');
        }

        return Number(token);
    }

    const result = parseExpression();

    if (position !== tokens.length || !Number.isFinite(result)) {
        throw new Error('Rezilta kalkil la pa valab.');
    }

    return result;
}

async function calculatorCommand(context) {
    const { sock, jid, args } = context;
    const expression = args.join(' ').trim();

    if (!expression) {
        return sock.sendMessage(jid, {
            text:
                '🧮 *CALCULATOR — KING DEMONS MD*\n\n' +
                'Egzanp:\n' +
                '.calculator 25 + 15\n' +
                '.calculator 100 / 4\n' +
                '.calculator 5 ^ 3\n' +
                '.calculator (10 + 5) * 2\n' +
                '.calculator 50 % 3'
        });
    }

    try {
        const result = calculate(expression);

        await sock.sendMessage(jid, {
            text:
                `🧮 *REZILTA KALKIL LA*\n\n` +
                `📝 Ekspresyon: ${expression}\n` +
                `✅ Rezilta: *${result}*\n\n` +
                `👑 KING DEMONS MD`
        });

    } catch (error) {
        await sock.sendMessage(jid, {
            text: `❌ ${error.message}\n\nVerifye ekspresyon matematik la.`
        });
    }
}

module.exports = {
    name: 'calculator',
    aliases: ['calc', 'math'],
    description: 'Fè kalkil matematik',
    category: 'Utilities',
    execute: calculatorCommand
};