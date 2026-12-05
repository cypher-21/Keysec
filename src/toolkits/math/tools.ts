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
        name: 'RSA Parameters Validator',
        description: 'Validate RSA parameters (p, q, n, e) for correctness',
        category: 'math',
        keywords: ['rsa', 'crypto', 'cryptography', 'prime', 'validator', 'key'],
        inputs: [
            { name: 'p', type: 'text', label: 'Prime p', placeholder: 'Enter prime p', required: true, validation: { maxLength: 1000 } },
            { name: 'q', type: 'text', label: 'Prime q', placeholder: 'Enter prime q', required: true, validation: { maxLength: 1000 } },
            { name: 'e', type: 'text', label: 'Public Exponent e', defaultValue: '65537', placeholder: 'Usually 65537', validation: { maxLength: 50 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = validateRSAParams(S(inputs.p), S(inputs.q), S(inputs.e));

            if (!result.valid) {
                throw new Error(`Validation Failed:\n${result.errors.map(e => '   ' + e).join('\n')}`);
            }

            return `  RSA Parameters are VALID

• n (Modulus):     ${result.n}
• φ(n) (Totient):  ${result.phi}
• d (Private Exp): ${result.d}
• e (Public Exp):  ${S(inputs.e)}

This key pair is mathematically sound.`;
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
    {
        execution: 'worker',
        id: 'percentage-calculator',
        name: 'Percentage Calculator',
        description: 'Calculate percentages, increases, decreases, and more',
        category: 'math',
        keywords: ['percent', 'percentage', 'calculate', 'increase', 'decrease', 'ratio'],
        inputs: [
            {
                name: 'operation', type: 'select', label: 'Operation', defaultValue: 'whatPercent', options: [
                    { label: 'What is X% of Y?', value: 'percentOf' },
                    { label: 'X is what % of Y?', value: 'whatPercent' },
                    { label: 'Percent Change (X to Y)', value: 'change' },
                    { label: 'Increase X by Y%', value: 'increase' },
                    { label: 'Decrease X by Y%', value: 'decrease' },
                    { label: 'X% of Y% is?', value: 'percentOfPercent' },
                ]
            },
            { name: 'x', type: 'number', label: 'Value X', placeholder: 'Enter X', required: true, min: -1e15, max: 1e15, validation: { required: true, type: 'number', min: -1e15, max: 1e15 } },
            { name: 'y', type: 'number', label: 'Value Y', placeholder: 'Enter Y', required: true, min: -1e15, max: 1e15, validation: { required: true, type: 'number', min: -1e15, max: 1e15 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const op = S(inputs.operation, 'whatPercent');
            const x = parseFloat(S(inputs.x)) || 0;
            const y = parseFloat(S(inputs.y)) || 0;

            let result: number;
            let formula: string;
            let explanation: string;

            switch (op) {
                case 'percentOf':
                    result = (x / 100) * y;
                    formula = `(${x}/100) × ${y}`;
                    explanation = `${x}% of ${y} is ${result}`;
                    break;
                case 'whatPercent':
                    result = (x / y) * 100;
                    formula = `(${x}/${y}) × 100`;
                    explanation = `${x} is ${result.toFixed(2)}% of ${y}`;
                    break;
                case 'change':
                    result = ((y - x) / Math.abs(x)) * 100;
                    formula = `((${y} - ${x}) / |${x}|) × 100`;
                    explanation = x < y
                        ? `${x} → ${y} is a ${result.toFixed(2)}% increase`
                        : `${x} → ${y} is a ${Math.abs(result).toFixed(2)}% decrease`;
                    break;
                case 'increase':
                    result = x * (1 + y / 100);
                    formula = `${x} × (1 + ${y}/100)`;
                    explanation = `${x} increased by ${y}% is ${result}`;
                    break;
                case 'decrease':
                    result = x * (1 - y / 100);
                    formula = `${x} × (1 - ${y}/100)`;
                    explanation = `${x} decreased by ${y}% is ${result}`;
                    break;
                case 'percentOfPercent':
                    result = (x / 100) * (y / 100) * 100;
                    formula = `(${x}/100) × (${y}/100) × 100`;
                    explanation = `${x}% of ${y}% is ${result}%`;
                    break;
                default:
                    throw new Error('Unknown operation');
            }

            return `Percentage Calculator\n\n${explanation}\n\nFormula: ${formula}\nResult: ${Number.isInteger(result) ? result : result.toFixed(4)}`;
        }, { timeoutMs: 2000, label: 'Percentage Calculator' }),
    },
    // ==================== UNIT CONVERTER ====================
    {
        execution: 'worker',
        id: 'unit-converter',
        name: 'Unit Converter',
        description: 'Convert between units of length, weight, temperature, and more',
        category: 'math',
        keywords: ['unit', 'convert', 'length', 'weight', 'temperature', 'meters', 'feet', 'celsius', 'fahrenheit'],
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: 'Enter value', required: true, min: -1e15, max: 1e15, validation: { required: true, type: 'number', min: -1e15, max: 1e15 } },
            {
                name: 'category', type: 'select', label: 'Category', defaultValue: 'length', options: [
                    { label: 'Length', value: 'length' },
                    { label: 'Weight/Mass', value: 'weight' },
                    { label: 'Temperature', value: 'temperature' },
                    { label: 'Area', value: 'area' },
                    { label: 'Volume', value: 'volume' },
                    { label: 'Speed', value: 'speed' },
                    { label: 'Data Storage', value: 'data' },
                    { label: 'Time', value: 'time' },
                ]
            },
            {
                name: 'from', type: 'select', label: 'From', defaultValue: 'm', options: [
                    // Length
                    { label: 'Meters (m)', value: 'm' },
                    { label: 'Kilometers (km)', value: 'km' },
                    { label: 'Centimeters (cm)', value: 'cm' },
                    { label: 'Millimeters (mm)', value: 'mm' },
                    { label: 'Miles (mi)', value: 'mi' },
                    { label: 'Yards (yd)', value: 'yd' },
                    { label: 'Feet (ft)', value: 'ft' },
                    { label: 'Inches (in)', value: 'in' },
                    // Weight
                    { label: 'Kilograms (kg)', value: 'kg' },
                    { label: 'Grams (g)', value: 'g' },
                    { label: 'Milligrams (mg)', value: 'mg' },
                    { label: 'Pounds (lb)', value: 'lb' },
                    { label: 'Ounces (oz)', value: 'oz' },
                    // Temperature
                    { label: 'Celsius (°C)', value: 'c' },
                    { label: 'Fahrenheit (°F)', value: 'f' },
                    { label: 'Kelvin (K)', value: 'k' },
                    // Data
                    { label: 'Bytes (B)', value: 'b' },
                    { label: 'Kilobytes (KB)', value: 'kb' },
                    { label: 'Megabytes (MB)', value: 'mb' },
                    { label: 'Gigabytes (GB)', value: 'gb' },
                    { label: 'Terabytes (TB)', value: 'tb' },
                ]
            },
            {
                name: 'to', type: 'select', label: 'To', defaultValue: 'ft', options: [
                    { label: 'Meters (m)', value: 'm' },
                    { label: 'Kilometers (km)', value: 'km' },
                    { label: 'Centimeters (cm)', value: 'cm' },
                    { label: 'Millimeters (mm)', value: 'mm' },
                    { label: 'Miles (mi)', value: 'mi' },
                    { label: 'Yards (yd)', value: 'yd' },
                    { label: 'Feet (ft)', value: 'ft' },
                    { label: 'Inches (in)', value: 'in' },
                    { label: 'Kilograms (kg)', value: 'kg' },
                    { label: 'Grams (g)', value: 'g' },
                    { label: 'Milligrams (mg)', value: 'mg' },
                    { label: 'Pounds (lb)', value: 'lb' },
                    { label: 'Ounces (oz)', value: 'oz' },
                    { label: 'Celsius (°C)', value: 'c' },
                    { label: 'Fahrenheit (°F)', value: 'f' },
                    { label: 'Kelvin (K)', value: 'k' },
                    { label: 'Bytes (B)', value: 'b' },
                    { label: 'Kilobytes (KB)', value: 'kb' },
                    { label: 'Megabytes (MB)', value: 'mb' },
                    { label: 'Gigabytes (GB)', value: 'gb' },
                    { label: 'Terabytes (TB)', value: 'tb' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = parseFloat(S(inputs.value)) || 0;
            const from = S(inputs.from, 'm');
            const to = S(inputs.to, 'ft');

            // Convert to base unit first, then to target
            const toBase: Record<string, number | ((v: number) => number)> = {
                // Length -> meters
                m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254,
                // Weight -> grams
                kg: 1000, g: 1, mg: 0.001, lb: 453.592, oz: 28.3495,
                // Data -> bytes
                b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776,
                // Temperature (special handling)
                c: (v: number) => v, f: (v: number) => (v - 32) * 5 / 9, k: (v: number) => v - 273.15,
            };

            const fromBase: Record<string, number | ((v: number) => number)> = {
                m: 1, km: 0.001, cm: 100, mm: 1000, mi: 1 / 1609.344, yd: 1 / 0.9144, ft: 1 / 0.3048, in: 1 / 0.0254,
                kg: 0.001, g: 1, mg: 1000, lb: 1 / 453.592, oz: 1 / 28.3495,
                b: 1, kb: 1 / 1024, mb: 1 / 1048576, gb: 1 / 1073741824, tb: 1 / 1099511627776,
                c: (v: number) => v, f: (v: number) => v * 9 / 5 + 32, k: (v: number) => v + 273.15,
            };

            // Check if temperature conversion
            const tempUnits = ['c', 'f', 'k'];
            if (tempUnits.includes(from) && tempUnits.includes(to)) {
                // Convert to Celsius first
                const celsius = (toBase[from] as (v: number) => number)(value);
                // Then from Celsius to target
                const result = (fromBase[to] as (v: number) => number)(celsius);
                return `Temperature Conversion\n\n${value} ${from.toUpperCase()} = ${result.toFixed(2)} ${to.toUpperCase()}`;
            }

            // Regular conversion
            const baseValue = value * (toBase[from] as number);
            const result = baseValue * (fromBase[to] as number);

            return `Unit Conversion\n\n${value} ${from} = ${result.toFixed(6)} ${to}`;
        }, { timeoutMs: 2000, label: 'Unit Converter' }),
    },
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
            let numStr = S(inputs.text).trim();
            let fromBase = S(inputs.fromBase, '10');
            let value: bigint;

            // Auto-detect base from prefix
            if (fromBase === 'auto') {
                if (numStr.startsWith('0x') || numStr.startsWith('0X')) {
                    fromBase = '16';
                    numStr = numStr.slice(2);
                } else if (numStr.startsWith('0b') || numStr.startsWith('0B')) {
                    fromBase = '2';
                    numStr = numStr.slice(2);
                } else if (numStr.startsWith('0o') || numStr.startsWith('0O')) {
                    fromBase = '8';
                    numStr = numStr.slice(2);
                } else if (/^[0-9]+$/.test(numStr)) {
                    fromBase = '10';
                } else if (/^[0-9A-Fa-f]+$/.test(numStr)) {
                    fromBase = '16';
                } else {
                    throw new Error('Could not auto-detect base. Use prefix: 0x (hex), 0b (binary), 0o (octal)');
                }
            }

            // Remove prefix if present
            if (numStr.startsWith('0x') || numStr.startsWith('0X')) numStr = numStr.slice(2);
            if (numStr.startsWith('0b') || numStr.startsWith('0B')) numStr = numStr.slice(2);
            if (numStr.startsWith('0o') || numStr.startsWith('0O')) numStr = numStr.slice(2);

            // Parse
            try {
                value = BigInt(parseInt(numStr, parseInt(fromBase, 10)));
            } catch {
                throw new Error(`Invalid number for base ${fromBase}`);
            }

            const binary = value.toString(2);
            const octal = value.toString(8);
            const decimal = value.toString(10);
            const hex = value.toString(16).toUpperCase();

            // Format binary with spaces every 4 bits
            const binaryFormatted = binary.split('').reverse().join('')
                .match(/.{1,4}/g)?.reverse().map(s => s.split('').reverse().join('')).join(' ') || binary;

            return `Number Base Conversion

Input: ${S(inputs.text)} (Base ${fromBase})

Binary (2):      ${binaryFormatted}
                 0b${binary}
Octal (8):       ${octal}
                 0o${octal}
Decimal (10):    ${decimal}
Hexadecimal (16): ${hex}
                 0x${hex}

Bit length: ${binary.length} bits`;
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
            const parseNum = (s: string): number => {
                s = s.trim();
                if (s.startsWith('0x') || s.startsWith('0X')) return parseInt(s.slice(2), 16);
                if (s.startsWith('0b') || s.startsWith('0B')) return parseInt(s.slice(2), 2);
                if (s.startsWith('0o') || s.startsWith('0O')) return parseInt(s.slice(2), 8);
                return parseInt(s, 10);
            };

            const a = parseNum(S(inputs.a));
            const b = parseNum(S(inputs.b, '0'));
            const op = S(inputs.operation, 'and');

            let result: number;
            let symbol: string;

            switch (op) {
                case 'and': result = a & b; symbol = '&'; break;
                case 'or': result = a | b; symbol = '|'; break;
                case 'xor': result = a ^ b; symbol = '^'; break;
                case 'not': result = ~a; symbol = '~'; break;
                case 'shl': result = a << b; symbol = '<<'; break;
                case 'shr': result = a >> b; symbol = '>>'; break;
                case 'ushr': result = a >>> b; symbol = '>>>'; break;
                default: throw new Error('Unknown operation');
            }

            const fmt = (n: number) => ({
                bin: (n >>> 0).toString(2).padStart(32, '0').replace(/(.{8})/g, '$1 ').trim(),
                hex: '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0'),
                dec: n.toString(),
            });

            const fmtA = fmt(a);
            const fmtB = fmt(b);
            const fmtR = fmt(result);

            let output = `Bitwise Calculator\n\n`;

            if (op === 'not') {
                output += `    A: ${fmtA.bin}\n`;
                output += `   ${symbol}A: ${fmtR.bin}\n\n`;
                output += `A = ${a} (${fmtA.hex})\n`;
                output += `${symbol}A = ${result} (${fmtR.hex})`;
            } else {
                output += `    A: ${fmtA.bin}\n`;
                output += `    B: ${fmtB.bin}\n`;
                output += `A${symbol}B: ${fmtR.bin}\n\n`;
                output += `A = ${a} (${fmtA.hex})\n`;
                output += `B = ${b} (${fmtB.hex})\n`;
                output += `A ${symbol} B = ${result} (${fmtR.hex})`;
            }

            return output;
        }, { timeoutMs: 2000, label: 'Bitwise Calculator' }),
    },
    // ==================== SCIENTIFIC NOTATION ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'scientific-notation',
        name: 'Scientific Notation Converter',
        description: 'Convert between standard numbers and scientific notation',
        category: 'math',
        keywords: ['scientific', 'notation', 'exponent', 'power', 'engineering', 'e'],
        inputs: [
            { name: 'text', type: 'text', label: 'Number', placeholder: '1.23e10 or 12300000000', required: true, validation: { maxLength: 100 } },
            {
                name: 'precision', type: 'select', label: 'Precision', defaultValue: '6', options: [
                    { label: '2 decimal places', value: '2' },
                    { label: '4 decimal places', value: '4' },
                    { label: '6 decimal places', value: '6' },
                    { label: '8 decimal places', value: '8' },
                    { label: '10 decimal places', value: '10' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const numStr = S(inputs.text).trim();
            const precision = parseInt(S(inputs.precision, '6'), 10);

            let num: number;
            try {
                num = parseFloat(numStr);
                if (!isFinite(num)) throw new Error('Not a valid number');
            } catch {
                throw new Error('Invalid number format');
            }

            const scientific = num.toExponential(precision);
            const fixed = num.toFixed(Math.min(precision, 20));
            const engineering = (() => {
                if (num === 0) return '0e0';
                const exp = Math.floor(Math.log10(Math.abs(num)));
                const engExp = Math.floor(exp / 3) * 3;
                const mantissa = num / Math.pow(10, engExp);
                return `${mantissa.toFixed(precision)}e${engExp >= 0 ? '+' : ''}${engExp}`;
            })();

            // Get parts
            const [mantissa, expPart] = scientific.split('e');
            const exponent = parseInt(expPart, 10);

            return `Scientific Notation

Input: ${numStr}

Standard Form:     ${fixed}
Scientific:        ${scientific}
Engineering:       ${engineering}

Components:
• Mantissa:   ${mantissa}
• Exponent:   ${exponent}
• Meaning:    ${mantissa} × 10^${exponent}

${Math.abs(exponent) >= 6 ? `💡 This is ${exponent >= 0 ? 'a very large' : 'a very small'} number!` : ''}`;
        }, { timeoutMs: 2000, label: 'Scientific Notation' }),
    },
];
