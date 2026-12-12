import { reportResult } from '@/core/presentation';
/**
 * Math Toolkit - Tool definitions
 * Big number calculator, modular arithmetic, RSA validation, matrix operations, boolean algebra
 * 
 * Migrated from lib/tools-math.ts
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import {
    calculateBigNumber,
    calculateModular,
    validateRSAParams,
    calculateMatrix,
    evaluateBoolean,
    parseIntegerBase,
    factorizeBigInt,
    wienerAttack,
    commonModulusAttack,
    hastadBroadcast,
} from './utils';

function bigintPlaintextFields(value: bigint): Record<string, string> {
    const hex = value.toString(16).padStart(value.toString(16).length % 2 ? 1 : 0, '0').padStart(2, '0');
    const bytes = Uint8Array.from({ length: hex.length / 2 }, (_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16));
    let utf8 = 'Not printable UTF-8';
    try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        if (/^[\t\n\r\x20-\x7e]*$/.test(text)) utf8 = text;
    } catch { /* keep fallback label */ }
    return { 'Plaintext (decimal)': value.toString(), 'Plaintext (hex)': '0x' + hex, 'Plaintext (UTF-8)': utf8 };
}

export const mathTools: Tool[] = [
    {
        primaryInput: 'a', inputKind: 'text',
        execution: 'worker',
        id: 'big-number-calculator',
        name: 'Big Number Calculator',
        description: 'Perform arithmetic on numbers larger than JavaScript limits',
        category: 'math',
        keywords: ['math', 'big', 'number', 'calculator', 'arithmetic', 'precision'],
        recipeCompatible: false,
        inputs: [
            { name: 'a', type: 'text', label: 'Number A', placeholder: 'Enter first large number', required: true, validation: { maxLength: 10000 } },
            {
                name: 'operation',
                type: 'select',
                label: 'Operation',
                defaultValue: 'add',
                options: [
                    { label: 'Add (+)', value: 'add' },
                    { label: 'Subtract (-)', value: 'subtract' },
                    { label: 'Multiply (*)', value: 'multiply' },
                    { label: 'Divide (/)', value: 'divide' },
                    { label: 'Power (^)', value: 'power' },
                    { label: 'Modulo (%)', value: 'mod' },
                ]
            },
            { name: 'b', type: 'text', label: 'Number B', placeholder: 'Enter second large number', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const op = S(inputs.operation) as 'add' | 'subtract' | 'multiply' | 'divide' | 'power' | 'mod';
            return calculateBigNumber(S(inputs.a), S(inputs.b), op);
        }, { timeoutMs: 2000, label: 'Big Number Calc' }),
    },
    {
        primaryInput: 'a', inputKind: 'text',
        execution: 'worker',
        id: 'modular-arithmetic',
        name: 'Modular Arithmetic',
        description: 'Calculate mod, inverse mod, GCD, and LCM',
        category: 'math',
        keywords: ['math', 'modulo', 'modular', 'arithmetic', 'gcd', 'lcm', 'inverse', 'cryptography'],
        recipeCompatible: false,
        inputs: [
            { name: 'a', type: 'text', label: 'Number A', placeholder: 'Enter integer', required: true, validation: { maxLength: 10000 } },
            {
                name: 'operation',
                type: 'select',
                label: 'Operation',
                defaultValue: 'mod',
                options: [
                    { label: 'Modulo (A mod B)', value: 'mod' },
                    { label: 'Modular Inverse (A^-1 mod B)', value: 'inverse' },
                    { label: 'GCD (Greatest Common Divisor)', value: 'gcd' },
                    { label: 'LCM (Least Common Multiple)', value: 'lcm' },
                ]
            },
            { name: 'b', type: 'text', label: 'Number B (Modulus/Second Number)', placeholder: 'Enter modulus or second integer', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const op = S(inputs.operation) as 'mod' | 'inverse' | 'gcd' | 'lcm';
            return calculateModular(S(inputs.a), S(inputs.b), op);
        }, { timeoutMs: 2000, label: 'Modular Arithmetic' }),
    },
    {
        primaryInput: 'p', inputKind: 'text',
        execution: 'worker',
        id: 'rsa-validator',
        manualByDefault: true,
        name: 'RSA Parameters Validator',
        description: 'Validate RSA parameters (p, q, n, e) for correctness',
        category: 'math',
        keywords: ['rsa', 'crypto', 'cryptography', 'prime', 'validator', 'key'],
        inputs: [
            { name: 'p', type: 'text', sensitive: true, label: 'Prime p', placeholder: 'Enter prime p', required: true, validation: { maxLength: 1000 } },
            { name: 'q', type: 'text', sensitive: true, label: 'Prime q', placeholder: 'Enter prime q', required: true, validation: { maxLength: 1000 } },
            { name: 'e', type: 'text', label: 'Public Exponent e', defaultValue: '65537', placeholder: 'Usually 65537', validation: { maxLength: 50 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const exponent = S(inputs.e).trim() || '65537';
            const result = validateRSAParams(S(inputs.p), S(inputs.q), exponent);
            if (!result.valid) throw new Error(result.errors.join(' '));
            return reportResult('RSA parameter check', {
                Result: 'Passed arithmetic and probable-prime checks',
                Modulus: result.n!,
                Totient: result.phi!,
                'Public exponent': exponent,
                'Private exponent': result.d!,
            });
        }, { timeoutMs: 5000, label: 'RSA Validator' }),
    },
    {
        primaryInput: 'matrixA', inputKind: 'text',
        execution: 'worker',
        id: 'matrix-calculator',
        name: 'Matrix Calculator',
        description: 'Matrix operations: add, subtract, multiply, determinant, inverse, transpose, trace, rank',
        category: 'math',
        keywords: ['math', 'matrix', 'linear', 'algebra', 'determinant', 'multiply', 'inverse', 'transpose', 'trace', 'rank'],
        inputs: [
            {
                name: 'operation',
                type: 'select',
                label: 'Operation',
                defaultValue: 'multiply',
                options: [
                    { label: 'Add (A + B)', value: 'add' },
                    { label: 'Subtract (A - B)', value: 'subtract' },
                    { label: 'Multiply (A × B)', value: 'multiply' },
                    { label: 'Determinant (det A)', value: 'determinant' },
                    { label: 'Inverse (A⁻¹)', value: 'inverse' },
                    { label: 'Transpose (Aᵀ)', value: 'transpose' },
                    { label: 'Trace (tr A)', value: 'trace' },
                    { label: 'Rank', value: 'rank' },
                ],
            },
            {
                name: 'matrixA',
                type: 'textarea',
                label: 'Matrix A',
                placeholder: 'Enter matrix rows on separate lines:\n1 2 3\n4 5 6\n7 8 9\n\nOr use: [[1,2],[3,4]]',
                defaultValue: '1 2\n3 4',
                required: true,
                validation: { maxLength: 50000 }
            },
            {
                name: 'matrixB',
                type: 'textarea',
                label: 'Matrix B (for Add/Subtract/Multiply)',
                placeholder: 'Enter matrix B (only needed for two-matrix operations)',
                defaultValue: '5 6\n7 8',
                validation: { maxLength: 50000 }
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const operation = S(inputs.operation, 'multiply') as
                'add' | 'subtract' | 'multiply' | 'determinant' | 'inverse' | 'transpose' | 'trace' | 'rank';

            return calculateMatrix(S(inputs.matrixA), S(inputs.matrixB), operation);
        }, { timeoutMs: 5000, label: 'Matrix Calculator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'boolean-algebra',
        outputFormat: 'markdown',
        name: 'Boolean Algebra Calculator',
        description: 'Evaluate boolean expressions and generate truth tables',
        category: 'math',
        keywords: ['math', 'boolean', 'logic', 'algebra', 'truth', 'table', 'gate'],
        inputs: [
            { name: 'text', type: 'text', label: 'Expression', placeholder: 'A AND (B OR !C)', required: true, validation: { maxLength: 500 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            return evaluateBoolean(S(inputs.text));
        }, { timeoutMs: 3000, label: 'Boolean Algebra' }),
    },
    // ==================== PERCENTAGE CALCULATOR ====================
    // ==================== UNIT CONVERTER ====================
    // ==================== NUMBER BASE CONVERTER ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'number-base-converter',
        name: 'Number Base Converter',
        description: 'Convert numbers between binary, octal, decimal, and hexadecimal',
        category: 'math',
        keywords: ['base', 'binary', 'octal', 'decimal', 'hexadecimal', 'hex', 'convert', 'radix'],
        inputs: [
            { name: 'text', type: 'text', label: 'Number', placeholder: 'e.g. 255, 0xFF, 0b1111, 0o377', required: true, validation: { maxLength: 1000 } },
            {
                name: 'fromBase', type: 'select', label: 'From Base', defaultValue: '10', options: [
                    { label: 'Binary (2)', value: '2' },
                    { label: 'Octal (8)', value: '8' },
                    { label: 'Decimal (10)', value: '10' },
                    { label: 'Hexadecimal (16)', value: '16' },
                    { label: 'Auto Detect', value: 'auto' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const { base, value } = parseIntegerBase(S(inputs.text), S(inputs.fromBase, '10'));
            const sign = value < 0n ? '-' : '';
            const magnitude = value < 0n ? -value : value;
            const binary = magnitude.toString(2);
            return reportResult('Number base conversion', {
                'Input base': base,
                Binary: sign + '0b' + binary,
                Octal: sign + '0o' + magnitude.toString(8),
                Decimal: value.toString(),
                Hexadecimal: sign + '0x' + magnitude.toString(16).toUpperCase(),
                'Magnitude bits': magnitude === 0n ? 0 : binary.length,
            });
        }, { timeoutMs: 2000, label: 'Base Converter' }),
    },
    // ==================== BITWISE CALCULATOR ====================
    {
        primaryInput: 'a', inputKind: 'text',
        execution: 'worker',
        id: 'bitwise-calculator',
        name: 'Bitwise Calculator',
        description: 'Perform bitwise operations: AND, OR, XOR, NOT, shifts',
        category: 'math',
        keywords: ['bitwise', 'and', 'or', 'xor', 'not', 'shift', 'binary', 'bit'],
        inputs: [
            { name: 'a', type: 'text', label: 'Value A', placeholder: '0xFF or 255', required: true, validation: { maxLength: 100 } },
            {
                name: 'operation', type: 'select', label: 'Operation', defaultValue: 'and', options: [
                    { label: 'AND (A & B)', value: 'and' },
                    { label: 'OR (A | B)', value: 'or' },
                    { label: 'XOR (A ^ B)', value: 'xor' },
                    { label: 'NOT (~A)', value: 'not' },
                    { label: 'Left Shift (A << B)', value: 'shl' },
                    { label: 'Right Shift (A >> B)', value: 'shr' },
                    { label: 'Unsigned Right Shift (A >>> B)', value: 'ushr' },
                ]
            },
            { name: 'b', type: 'text', label: 'Value B', placeholder: '0x0F or 15', validation: { maxLength: 100 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const op = S(inputs.operation, 'and');
            const parseWord = (input: string): number => {
                const { value } = parseIntegerBase(input);
                if (value < -2147483648n || value > 4294967295n) throw new Error('Operand must fit in 32 bits');
                return Number(value);
            };
            const a = parseWord(S(inputs.a));
            const b = op === 'not' ? 0 : parseWord(S(inputs.b).trim() || '0');
            if (['shl', 'shr', 'ushr'].includes(op) && (b < 0 || b > 31)) throw new Error('Shift count must be between 0 and 31');
            let result: number;
            switch (op) {
                case 'and': result = a & b; break;
                case 'or': result = a | b; break;
                case 'xor': result = a ^ b; break;
                case 'not': result = ~a; break;
                case 'shl': result = a << b; break;
                case 'shr': result = a >> b; break;
                case 'ushr': result = a >>> b; break;
                default: throw new Error('Unknown operation');
            }
            return reportResult('32-bit result', {
                Binary: (result >>> 0).toString(2).padStart(32, '0'),
                Hexadecimal: '0x' + (result >>> 0).toString(16).toUpperCase().padStart(8, '0'),
                'Signed decimal': result | 0,
                'Unsigned decimal': result >>> 0,
            });
        }, { timeoutMs: 2000, label: 'Bitwise Calculator' }),
    },
    // ==================== RSA ATTACK HELPERS ====================
    {
        primaryInput: 'number', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'factorize-number',
        name: 'Factorize Number',
        description: 'Factor a decimal integer (trial division, Fermat for close factors, Pollard rho). Practical for small/close factors; large random RSA moduli will report incomplete.',
        category: 'math',
        keywords: ['factor', 'factorize', 'pollard', 'fermat', 'prime', 'rsa', 'attack'],
        recipeCompatible: false,
        inputs: [
            { name: 'number', type: 'text', label: 'Number (decimal)', placeholder: 'e.g. 323', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter a positive decimal integer' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = factorizeBigInt(S(inputs.number));
            return reportResult(result.complete ? 'Factorization complete' : 'Factorization incomplete', {
                Number: result.n,
                Factors: result.factors.join(' × '),
                'Factor Count': result.factors.length,
                ...(!result.complete ? { Note: 'Remaining factor could not be fully factored within limits (treated as probable prime/composite)' } : {}),
            });
        }, { timeoutMs: 15000, label: 'Factorize Number' }),
    },
    {
        primaryInput: 'n', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'wiener-attack',
        name: "Wiener's Attack",
        description: "Recover a small RSA private exponent d (needs q < p < 2q and d < n^0.25/3) from the public key (n, e).",
        category: 'math',
        keywords: ['wiener', 'rsa', 'small d', 'attack', 'private exponent', 'continued fraction'],
        recipeCompatible: false,
        inputs: [
            { name: 'n', type: 'text', label: 'Modulus n (decimal)', placeholder: '88579', defaultValue: '88579', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter n as a decimal integer' } },
            { name: 'e', type: 'text', label: 'Public Exponent e', placeholder: '75415', defaultValue: '75415', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter e as a decimal integer' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = wienerAttack(S(inputs.n), S(inputs.e));
            return reportResult('Private exponent recovered (Wiener)', {
                d: result.d, p: result.p, q: result.q, phi: result.phi,
            });
        }, { timeoutMs: 10000, label: "Wiener's Attack" }),
    },
    {
        primaryInput: 'n', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'common-modulus-attack',
        name: 'Common Modulus Attack',
        description: 'Recover a plaintext encrypted under one modulus with two coprime exponents (textbook RSA, no padding).',
        category: 'math',
        keywords: ['common modulus', 'rsa', 'attack', 'bezout', 'coprime'],
        recipeCompatible: false,
        inputs: [
            { name: 'n', type: 'text', label: 'Modulus n (decimal)', placeholder: '3233', defaultValue: '3233', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter n as a decimal integer' } },
            { name: 'e1', type: 'text', label: 'Exponent e1', placeholder: '17', defaultValue: '17', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter e1 as a decimal integer' } },
            { name: 'e2', type: 'text', label: 'Exponent e2', placeholder: '11', defaultValue: '11', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter e2 as a decimal integer' } },
            { name: 'c1', type: 'text', label: 'Ciphertext c1', placeholder: '2790', defaultValue: '2790', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter c1 as a decimal integer' } },
            { name: 'c2', type: 'text', label: 'Ciphertext c2', placeholder: '2811', defaultValue: '2811', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter c2 as a decimal integer' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const message = commonModulusAttack(S(inputs.n), S(inputs.e1), S(inputs.e2), S(inputs.c1), S(inputs.c2));
            return reportResult('Plaintext recovered (common modulus)', bigintPlaintextFields(message));
        }, { timeoutMs: 10000, label: 'Common Modulus Attack' }),
    },
    {
        primaryInput: 'n1', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'hastad-attack',
        name: 'Håstad Broadcast Attack',
        description: 'Recover a plaintext broadcast to 3+ recipients with exponent e=3 and pairwise coprime moduli (textbook RSA, no padding; needs an exact cube root).',
        category: 'math',
        keywords: ['hastad', 'broadcast', 'rsa', 'crt', 'attack', 'cube root'],
        recipeCompatible: false,
        inputs: [
            { name: 'n1', type: 'text', label: 'Modulus n1', placeholder: '3233', defaultValue: '3233', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter n1 as a decimal integer' } },
            { name: 'c1', type: 'text', label: 'Ciphertext c1', placeholder: '2962', defaultValue: '2962', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter c1 as a decimal integer' } },
            { name: 'n2', type: 'text', label: 'Modulus n2', placeholder: '4757', defaultValue: '4757', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter n2 as a decimal integer' } },
            { name: 'c2', type: 'text', label: 'Ciphertext c2', placeholder: '2733', defaultValue: '2733', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter c2 as a decimal integer' } },
            { name: 'n3', type: 'text', label: 'Modulus n3', placeholder: '5767', defaultValue: '5767', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter n3 as a decimal integer' } },
            { name: 'c3', type: 'text', label: 'Ciphertext c3', placeholder: '4884', defaultValue: '4884', required: true, validation: { required: true, maxLength: 1000, pattern: '^\\d+$', message: 'Enter c3 as a decimal integer' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const message = hastadBroadcast([
                { n: S(inputs.n1), c: S(inputs.c1) },
                { n: S(inputs.n2), c: S(inputs.c2) },
                { n: S(inputs.n3), c: S(inputs.c3) },
            ]);
            return reportResult('Plaintext recovered (Håstad broadcast)', bigintPlaintextFields(message));
        }, { timeoutMs: 10000, label: 'Håstad Broadcast Attack' }),
    },
];
