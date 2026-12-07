import Big from 'big.js';

const Decimal = Big();
Decimal.DP = 100;
Decimal.RM = Big.roundHalfUp;

export function parseDecimal(value: string): Big {
    const text = value.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) throw new Error('Enter a valid decimal number');
    const exponential = Number(text.split(/[eE]/)[1] ?? 0);
    if (Math.abs(exponential) > 10000) throw new Error('Exponent must be between -10000 and 10000');
    return new Decimal(text.replace(/^\+/, ''));
}
