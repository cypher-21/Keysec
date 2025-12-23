/**
 * Math and Logic utility functions
 * Big numbers, modular arithmetic, RSA validation, matrix operations, boolean algebra
 */
/* eslint-disable */

import Big from 'big.js';

// Configure Big.js
Big.DP = 100; // Decimal places
Big.RM = 1;   // Rounding mode (1 = Round Half Up)

// ==================== BIG NUMBER CALCULATOR ====================

export function calculateBigNumber(
    a: string,
    b: string,
    operation: 'add' | 'subtract' | 'multiply' | 'divide' | 'power' | 'mod'
): string {
    try {
        const numA = new Big(a);
        const numB = new Big(b);

        let result: Big;

        switch (operation) {
            case 'add':
                result = numA.plus(numB);
                break;
            case 'subtract':
                result = numA.minus(numB);
                break;
            case 'multiply':
                result = numA.times(numB);
                break;
            case 'divide':
                if (numB.eq(0)) throw new Error('Division by zero');
                result = numA.div(numB);
                break;
            case 'power':
                // Big.js pow requires integer exponent
                result = numA.pow(numB.toNumber());
                break;
            case 'mod':
                result = numA.mod(numB);
                break;
            default:
                throw new Error(`Unknown operation: ${operation}`);
        }

        // Format output to avoid exponential notation for smaller numbers if possible,
        // but use it for very large ones
        return result.toString();
    } catch (error) {
        throw new Error(`Calculation error: ${(error as Error).message}`);
    }
}

// ==================== MODULAR ARITHMETIC ====================

export function calculateModular(
    a: string,
    b: string,
    operation: 'mod' | 'inverse' | 'gcd' | 'lcm'
): string {
    try {
        const numA = safeBigInt(a, 'A');
        const numB = safeBigInt(b, 'B');

        switch (operation) {
            case 'mod':
                // Handle negative modulo correctly: (a % n + n) % n
                return ((numA % numB + numB) % numB).toString();

            case 'inverse':
                // Modular multiplicative inverse: a * x ≡ 1 (mod m)
                return modInverse(numA, numB).toString();

            case 'gcd':
                return gcd(numA, numB).toString();

            case 'lcm':
                if (numA === 0n || numB === 0n) return '0';
                const product = numA * numB;
                const absProduct = product < 0n ? -product : product;
                return (absProduct / gcd(numA, numB)).toString();

            default:
                throw new Error(`Unknown operation: ${operation}`);
        }
    } catch (error) {
        throw new Error(`Calculation error: ${(error as Error).message}`);
    }
}

function gcd(a: bigint, b: bigint): bigint {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b > 0n) {
        const temp = b;
        b = a % b;
        a = temp;
    }
    return a;
}

function modInverse(a: bigint, m: bigint): bigint {
    // Extended Euclidean Algorithm
    let m0 = m;
    let y = 0n;
    let x = 1n;

    if (m === 1n) return 0n;

    let a_curr = a;

    while (a_curr > 1n) {
        if (m0 === 0n) throw new Error('Inverse does not exist (numbers are not coprime)');

        const q = a_curr / m0;
        let t = m0;

        m0 = a_curr % m0;
        a_curr = t;
        t = y;

        y = x - q * y;
        x = t;
    }

    if (x < 0n) x += m;

    return x;
}

// ==================== RSA VALIDATOR ====================

export function validateRSAParams(
    pStr: string,
    qStr: string,
    eStr: string = '65537'
): {
    valid: boolean;
    n?: string;
    phi?: string;
    d?: string;
    errors: string[];
} {
    const errors: string[] = [];

    try {
        const p = safeBigInt(pStr, 'p');
        const q = safeBigInt(qStr, 'q');
        const e = safeBigInt(eStr, 'e');

        // 1. Check if p and q are likely prime (basic check)
        if (!isProbablePrime(p)) errors.push('p does not appear to be prime');
        if (!isProbablePrime(q)) errors.push('q does not appear to be prime');

        if (p === q) errors.push('p and q must be distinct');

        // 2. Calculate n = p * q
        const n = p * q;

        // 3. Calculate phi(n) = (p-1) * (q-1)
        const phi = (p - 1n) * (q - 1n);

        // 4. Check if e is coprime to phi
        const commonDivisor = gcd(e, phi);
        if (commonDivisor !== 1n) {
            errors.push(`e is not coprime to phi(n). GCD is ${commonDivisor}`);
        }

        // 5. Calculate d (modular inverse of e mod phi)
        let d = 0n;
        try {
            d = modInverse(e, phi);
        } catch {
            errors.push('Could not calculate d (modular inverse)');
        }

        if (errors.length > 0) {
            return { valid: false, errors };
        }

        return {
            valid: true,
            n: n.toString(),
            phi: phi.toString(),
            d: d.toString(),
            errors: []
        };

    } catch (error) {
        return { valid: false, errors: [`Input error: ${(error as Error).message}`] };
    }
}

function isProbablePrime(n: bigint, k: number = 5): boolean {
    if (n === 2n || n === 3n) return true;
    if (n < 2n || n % 2n === 0n) return false;

    // Miller-Rabin test (simplified)
    // Write n-1 as 2^r * d
    let d = n - 1n;
    let r = 0;
    while (d % 2n === 0n) {
        d /= 2n;
        r++;
    }

    // Witness loop
    // Note: For true cryptographic security, use a proper crypto library.
    // This is a utility for educational/checking purposes.
    // We'll use a few small bases for deterministic checking in common ranges
    const bases = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n];

    for (const a of bases) {
        if (n <= a) break;

        let x = modPow(a, d, n);
        if (x === 1n || x === n - 1n) continue;

        let continueOuter = false;
        for (let i = 0; i < r - 1; i++) {
            x = modPow(x, 2n, n);
            if (x === n - 1n) {
                continueOuter = true;
                break;
            }
        }

        if (continueOuter) continue;
        return false;
    }

    return true;
}

function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
    let res = 1n;
    base = base % mod;
    while (exp > 0n) {
        if (exp % 2n === 1n) res = (res * base) % mod;
        base = (base * base) % mod;
        exp /= 2n;
    }
    return res;
}

// ==================== MATRIX CALCULATOR ====================

type Matrix = number[][];

export function parseMatrix(input: string): Matrix {
    let rows: string[] = [];
    const trimmed = input.trim();

    // Check for Array-style input [[...], [...]]
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        // Remove outer brackets if double wrapped [[...]]
        let content = trimmed;
        if (content.startsWith('[') && content.endsWith(']')) {
            content = content.substring(1, content.length - 1);
        }

        // Match inner arrays [1, 2, 3]
        const rowMatches = content.match(/\[.*?\]/g);

        if (rowMatches) {
            rows = rowMatches.map(r => r.replace(/[\[\]]/g, ''));
        } else {
            // Single row array [1, 2, 3]
            rows = [content];
        }
    } else {
        // Standard text input (newline or semicolon separated)
        rows = trimmed.split(/[\n;]+/).map(r => r.trim()).filter(r => r.length > 0);
    }

    if (rows.length === 0) return [];

    const matrix: Matrix = [];

    for (let i = 0; i < rows.length; i++) {
        // Split values: comma or whitespace
        const cleanRow = rows[i].replace(/[\[\]]/g, '');
        const values = cleanRow.split(/[\s,]+/).filter(v => v.length > 0);

        if (values.length === 0) continue;

        const row: number[] = [];

        for (const v of values) {
            const num = parseFloat(v);
            if (!Number.isFinite(num)) {
                throw new Error(`Invalid number found: "${v}"`);
            }
            row.push(num);
        }
        matrix.push(row);
    }

    if (matrix.length === 0) return [];

    // Validate dimensions (rectangular matrix)
    const width = matrix[0].length;
    for (let i = 1; i < matrix.length; i++) {
        if (matrix[i].length !== width) {
            throw new Error(`Row ${i + 1} has ${matrix[i].length} columns, expected ${width} (Ragged matrix)`);
        }
    }

    return matrix;
}

export function formatMatrix(matrix: Matrix): string {
    return matrix.map(row => row.map(val => Number.isInteger(val) ? val.toString() : val.toFixed(4)).join('\t')).join('\n');
}

export function calculateMatrix(
    matrixA: string,
    matrixB: string,
    operation: 'add' | 'subtract' | 'multiply' | 'determinant' | 'transpose'
): string {
    try {
        const A = parseMatrix(matrixA);

        // Single matrix operations
        if (operation === 'transpose') {
            return formatMatrix(transpose(A));
        }
        if (operation === 'determinant') {
            return determinant(A).toString();
        }

        // Double matrix operations
        const B = parseMatrix(matrixB);

        switch (operation) {
            case 'add':
                return formatMatrix(addMatrices(A, B));
            case 'subtract':
                return formatMatrix(subtractMatrices(A, B));
            case 'multiply':
                return formatMatrix(multiplyMatrices(A, B));
            default:
                throw new Error(`Unknown operation: ${operation}`);
        }
    } catch (error) {
        throw new Error(`Matrix error: ${(error as Error).message}`);
    }
}

function transpose(A: Matrix): Matrix {
    return A[0].map((_, colIndex) => A.map(row => row[colIndex]));
}

function addMatrices(A: Matrix, B: Matrix): Matrix {
    if (A.length !== B.length || A[0].length !== B[0].length) {
        throw new Error('Matrices must have same dimensions');
    }
    return A.map((row, i) => row.map((val, j) => val + B[i][j]));
}

function subtractMatrices(A: Matrix, B: Matrix): Matrix {
    if (A.length !== B.length || A[0].length !== B[0].length) {
        throw new Error('Matrices must have same dimensions');
    }
    return A.map((row, i) => row.map((val, j) => val - B[i][j]));
}

function multiplyMatrices(A: Matrix, B: Matrix): Matrix {
    if (A[0].length !== B.length) {
        throw new Error(`Cannot multiply: A cols (${A[0].length}) != B rows (${B.length})`);
    }

    const result: Matrix = Array(A.length).fill(0).map(() => Array(B[0].length).fill(0));

    for (let i = 0; i < A.length; i++) {
        for (let j = 0; j < B[0].length; j++) {
            for (let k = 0; k < A[0].length; k++) {
                result[i][j] += A[i][k] * B[k][j];
            }
        }
    }
    return result;
}

function determinant(A: Matrix): number {
    if (A.length !== A[0].length) throw new Error('Matrix must be square');
    const n = A.length;

    if (n === 1) return A[0][0];
    if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];

    let det = 0;
    for (let i = 0; i < n; i++) {
        det += Math.pow(-1, i) * A[0][i] * determinant(getMinor(A, 0, i));
    }
    return det;
}

function getMinor(A: Matrix, row: number, col: number): Matrix {
    return A.filter((_, i) => i !== row).map(r => r.filter((_, j) => j !== col));
}

// ==================== BOOLEAN ALGEBRA ====================

export function evaluateBoolean(expression: string): string {
    try {
        // Normalize operators
        let expr = expression
            .replace(/AND|&&/gi, '&')
            .replace(/OR|\|\|/gi, '|')
            .replace(/NOT|!/gi, '!')
            .replace(/XOR/gi, '^');

        // Extract variables (A-Z)
        const variables = Array.from(new Set(expr.match(/[A-Z]/gi) || [])).sort();

        if (variables.length === 0) {
            // Direct evaluation
            return evalBool(expr) ? 'TRUE' : 'FALSE';
        }

        // Generate Truth Table
        let output = `Truth Table for: ${expression}\n\n`;
        output += `| ${variables.join(' | ')} | Result |\n`;
        output += `| ${variables.map(() => '---').join(' | ')} | ------ |\n`;

        const rows = Math.pow(2, variables.length);

        for (let i = 0; i < rows; i++) {
            const values: Record<string, boolean> = {};
            const rowValues: string[] = [];

            // Assign values for this row
            const binaryString = i.toString(2).padStart(variables.length, '0');
            for (let j = 0; j < variables.length; j++) {
                const val = binaryString[j] === '1';
                values[variables[j]] = val;
                rowValues.push(val ? '1' : '0');
            }

            // Evaluate expression with these values
            let currentExpr = expr;
            for (const v of variables) {
                currentExpr = currentExpr.replace(new RegExp(v, 'g'), values[v] ? 'T' : 'F');
            }

            const result = evalBool(currentExpr);
            output += `| ${rowValues.join(' | ')} |   ${result ? '1' : '0'}    |\n`;
        }

        return output;

    } catch (error) {
        throw new Error(`Boolean error: ${(error as Error).message}`);
    }
}

function evalBool(expr: string): boolean {
    // Simple recursive parser for boolean logic
    // T = true, F = false
    // ! = NOT, & = AND, | = OR, ^ = XOR

    // Handle parentheses
    while (expr.includes('(')) {
        expr = expr.replace(/\(([^()]+)\)/g, (_, inner) => evalBool(inner) ? 'T' : 'F');
    }

    // Handle NOT (!)
    while (expr.includes('!')) {
        expr = expr.replace(/!([TF])/g, (_, val) => (val === 'T' ? 'F' : 'T'));
    }

    // Handle AND (&)
    while (expr.includes('&')) {
        expr = expr.replace(/([TF])\s*&\s*([TF])/g, (_, a, b) => (a === 'T' && b === 'T' ? 'T' : 'F'));
    }

    // Handle XOR (^)
    while (expr.includes('^')) {
        expr = expr.replace(/([TF])\s*\^\s*([TF])/g, (_, a, b) => (a !== b ? 'T' : 'F'));
    }

    // Handle OR (|)
    while (expr.includes('|')) {
        expr = expr.replace(/([TF])\s*\|\s*([TF])/g, (_, a, b) => (a === 'T' || b === 'T' ? 'T' : 'F'));
    }

    return expr.trim() === 'T';
}

function safeBigInt(val: string, name: string): bigint {
    const trimmed = val.trim();
    if (!/^-?\d+$/.test(trimmed)) {
        throw new Error(`Invalid integer for ${name}: "${val}"`);
    }
    return BigInt(trimmed);
}
