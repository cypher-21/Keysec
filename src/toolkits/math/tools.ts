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
} from './utils';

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
    // ==================== SCIENTIFIC NOTATION ====================
];
