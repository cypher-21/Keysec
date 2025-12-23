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
    evaluateBoolean
} from './utils';

export const mathTools: Tool[] = [
    {
        id: 'big-number-calculator',
        name: 'Big Number Calculator',
        description: 'Perform arithmetic on numbers larger than JavaScript limits',
        category: 'math',
        keywords: ['math', 'big', 'number', 'calculator', 'arithmetic', 'precision'],
        inputs: [
            { name: 'a', type: 'text', label: 'Number A', placeholder: 'Enter first large number', required: true },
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
            { name: 'b', type: 'text', label: 'Number B', placeholder: 'Enter second large number', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const op = S(inputs.operation) as 'add' | 'subtract' | 'multiply' | 'divide' | 'power' | 'mod';
            return calculateBigNumber(S(inputs.a), S(inputs.b), op);
        }, { timeoutMs: 2000, label: 'Big Number Calc' }),
    },
    {
        id: 'modular-arithmetic',
        name: 'Modular Arithmetic',
        description: 'Calculate mod, inverse mod, GCD, and LCM',
        category: 'math',
        keywords: ['math', 'modulo', 'modular', 'arithmetic', 'gcd', 'lcm', 'inverse', 'cryptography'],
        inputs: [
            { name: 'a', type: 'text', label: 'Number A', placeholder: 'Enter integer', required: true },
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
            { name: 'b', type: 'text', label: 'Number B (Modulus/Second Number)', placeholder: 'Enter modulus or second integer', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const op = S(inputs.operation) as 'mod' | 'inverse' | 'gcd' | 'lcm';
            return calculateModular(S(inputs.a), S(inputs.b), op);
        }, { timeoutMs: 2000, label: 'Modular Arithmetic' }),
    },
    {
        id: 'rsa-validator',
        name: 'RSA Parameters Validator',
        description: 'Validate RSA parameters (p, q, n, e) for correctness',
        category: 'math',
        keywords: ['rsa', 'crypto', 'cryptography', 'prime', 'validator', 'key'],
        inputs: [
            { name: 'p', type: 'text', label: 'Prime p', placeholder: 'Enter prime p', required: true },
            { name: 'q', type: 'text', label: 'Prime q', placeholder: 'Enter prime q', required: true },
            { name: 'e', type: 'text', label: 'Public Exponent e', defaultValue: '65537', placeholder: 'Usually 65537' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = validateRSAParams(S(inputs.p), S(inputs.q), S(inputs.e));

            if (!result.valid) {
                throw new Error(`Validation Failed:\n${result.errors.map(e => '❌ ' + e).join('\n')}`);
            }

            return `✅ RSA Parameters are VALID
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• n (Modulus):     ${result.n}
• φ(n) (Totient):  ${result.phi}
• d (Private Exp): ${result.d}
• e (Public Exp):  ${S(inputs.e)}

This key pair is mathematically sound.`;
        }, { timeoutMs: 5000, label: 'RSA Validator' }),
    },
    {
        id: 'matrix-calculator',
        name: 'Matrix Calculator',
        description: 'Matrix addition, multiplication, determinant, transpose',
        category: 'math',
        keywords: ['math', 'matrix', 'linear', 'algebra', 'determinant', 'multiply'],
        inputs: [
            {
                name: 'operation',
                type: 'select',
                label: 'Operation',
                defaultValue: 'multiply',
                options: [
                    { label: 'Multiply (A * B)', value: 'multiply' },
                    { label: 'Add (A + B)', value: 'add' },
                    { label: 'Subtract (A - B)', value: 'subtract' },
                    { label: 'Determinant (det A)', value: 'determinant' },
                    { label: 'Transpose (A^T)', value: 'transpose' },
                ]
            },
            { name: 'matrixA', type: 'textarea', label: 'Matrix A', placeholder: 'Enter matrix rows separated by newlines\nExample:\n1 2 3\n4 5 6', defaultValue: '1 0\n0 1', required: true },
            { name: 'matrixB', type: 'textarea', label: 'Matrix B (Optional)', placeholder: 'Enter matrix rows separated by newlines\nExample:\n1 0\n0 1', defaultValue: '1 0\n0 1' },
        ],
        execute: async (inputs) => wrapTool(() => {
            let op = S(inputs.operation);

            const opMap: Record<string, string> = {
                '0': 'multiply', '1': 'add', '2': 'subtract', '3': 'determinant', '4': 'transpose'
            };
            if (opMap[op]) op = opMap[op];

            const operation = op as 'add' | 'subtract' | 'multiply' | 'determinant' | 'transpose';

            if (['determinant', 'transpose'].includes(operation)) {
                return calculateMatrix(S(inputs.matrixA), '', operation);
            }
            if (!inputs.matrixB) {
                return "ℹ️ Please enter Matrix B to perform this operation.";
            }
            return calculateMatrix(S(inputs.matrixA), S(inputs.matrixB), operation);
        }, { timeoutMs: 2000, label: 'Matrix Calc' }),
    },
    {
        id: 'boolean-algebra',
        name: 'Boolean Algebra Calculator',
        description: 'Evaluate boolean expressions and generate truth tables',
        category: 'math',
        keywords: ['math', 'boolean', 'logic', 'algebra', 'truth', 'table', 'gate'],
        inputs: [
            { name: 'expression', type: 'text', label: 'Expression', placeholder: 'A AND (B OR !C)', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            return evaluateBoolean(S(inputs.expression));
        }, { timeoutMs: 3000, label: 'Boolean Algebra' }),
    },
];
