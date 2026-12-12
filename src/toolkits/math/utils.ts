/**
 * Math and Logic utility functions
 * Big numbers, modular arithmetic, RSA validation, matrix operations, boolean algebra
 */
import { artifactResult, type ResultTable } from '@/core/presentation';

import type Big from 'big.js';
import { parseDecimal } from '@/core/decimal';
import type { ToolResult } from '@/core/types';

// ==================== BIG NUMBER CALCULATOR ====================

export function calculateBigNumber(
    a: string,
    b: string,
    operation: 'add' | 'subtract' | 'multiply' | 'divide' | 'power' | 'mod'
): string {
    try {
        const numA = parseDecimal(a);
        const numB = parseDecimal(b);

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
            case 'power': {
                const exponent = numB.toNumber();
                const magnitude = Number(numA.toExponential().split('e')[1]);
                if (!Number.isSafeInteger(exponent) || !numB.eq(exponent) ||
                    Math.abs(exponent) > 10000 || Math.abs(magnitude * exponent) > 100000 ||
                    a.trim().length * Math.abs(exponent) > 100000) {
                    throw new Error('Power requires a whole exponent and a result within the calculation limit');
                }
                result = numA.pow(exponent);
                break;
            }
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

export function parseIntegerBase(input: string, selectedBase = 'auto') {
    const sign = input.trim().startsWith('-') ? -1n : 1n;
    const unsigned = input.trim().replace(/^[+-]/, '');
    const prefix = /^(0[xob])/i.exec(unsigned)?.[0].toLowerCase();
    const bases = { '0x': '16', '0o': '8', '0b': '2' } as const;
    const prefixBase = prefix ? bases[prefix as keyof typeof bases] : undefined;
    const digits = prefix ? unsigned.slice(2) : unsigned;
    const base = selectedBase === 'auto' ? (prefixBase ?? (/^\d+$/.test(digits) ? '10' : '16')) : selectedBase;
    const patterns: Record<string, RegExp> = { '2': /^[01]+$/, '8': /^[0-7]+$/, '10': /^\d+$/, '16': /^[0-9a-f]+$/i };
    if ((prefixBase && prefixBase !== base) || !Object.hasOwn(patterns, base) || !patterns[base].test(digits)) {
        throw new Error(`Invalid integer for base ${base}`);
    }
    const literalPrefix = base === '2' ? '0b' : base === '8' ? '0o' : base === '16' ? '0x' : '';
    return { base, value: sign * BigInt(literalPrefix + digits) };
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
                if (numB <= 0n) throw new Error('Modulus must be positive');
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
    if (m <= 1n) throw new Error('Inverse requires a modulus greater than 1');
    let oldR = m;
    let r = ((a % m) + m) % m;
    let oldT = 0n;
    let t = 1n;
    while (r !== 0n) {
        const quotient = oldR / r;
        [oldR, r] = [r, oldR - quotient * r];
        [oldT, t] = [t, oldT - quotient * t];
    }
    if (oldR !== 1n) throw new Error('Inverse does not exist because the numbers are not coprime');
    return ((oldT % m) + m) % m;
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
        if (p <= 2n || !isProbablePrime(p)) errors.push('p must be an odd probable prime');
        if (q <= 2n || !isProbablePrime(q)) errors.push('q must be an odd probable prime');

        if (p === q) errors.push('p and q must be distinct');

        // 2. Calculate n = p * q
        const n = p * q;

        // 3. Calculate phi(n) = (p-1) * (q-1)
        const phi = (p - 1n) * (q - 1n);
        if (e <= 1n || e >= n) errors.push('Public exponent e must be greater than 1 and less than n');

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

function isProbablePrime(n: bigint): boolean {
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

/**
 * Parse matrix from various input formats:
 * - Text rows: "1 2 3\n4 5 6"
 * - Semicolon separated: "1 2 3; 4 5 6"
 * - Array syntax: [[1,2,3],[4,5,6]]
 * - Comma/space separated values
 */
export function parseMatrix(input: string): Matrix {
    const trimmed = input.trim();

    if (!trimmed) {
        throw new Error('Matrix input is empty');
    }

    let rows: unknown[][];
    if (trimmed.startsWith('[')) {
        const parsed: unknown = JSON.parse(trimmed);
        if (!Array.isArray(parsed)) throw new Error('Enter a JSON array or numeric rows');
        rows = Array.isArray(parsed[0]) ? parsed : [parsed];
    } else {
        // Allow a comma with spaces on either side without treating it as an empty cell.
        rows = trimmed.split(/[\n;]+/).filter(row => row.trim()).map(row =>
            row.trim().split(',').flatMap(cell => cell.trim().split(/\s+/))
        );
    }
    if (!rows.length || !Array.isArray(rows[0]) || !rows[0].length) throw new Error('Matrix has no values');
    const columns = rows[0].length;
    if (rows.length > 100 || columns > 100) throw new Error('Matrix dimensions must be at most 100 × 100');
    const matrix = rows.map((row, index) => {
        if (!Array.isArray(row) || row.length !== columns) throw new Error(`Row ${index + 1} must contain ${columns} values`);
        return row.map(value => {
            if (typeof value !== 'number' && (typeof value !== 'string' || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value))) {
                throw new Error(`Invalid number in row ${index + 1}`);
            }
            const number = Number(value);
            if (!Number.isFinite(number)) throw new Error(`Invalid number in row ${index + 1}`);
            return number;
        });
    });

    return matrix;
}

/**
 * Format matrix for display
 */
export function formatMatrix(matrix: Matrix): string {
    return matrix.map(row => row.map(formatNumber).join('\t')).join('\n');
}

function formatNumber(n: number): string {
    if (!Number.isFinite(n)) throw new Error('Matrix result exceeds the numeric range');
    // Keep small nonzero values and suppress incidental floating-point noise.
    return Number(n.toPrecision(15)).toString();
}

/**
 * Main matrix calculation function
 */
export function calculateMatrix(
    matrixAStr: string,
    matrixBStr: string,
    operation: 'add' | 'subtract' | 'multiply' | 'determinant' | 'transpose' | 'inverse' | 'trace' | 'rank'
): ToolResult {
    const A = parseMatrix(matrixAStr);
    const rows = A.length;
    const cols = A[0].length;

    const result = (value: Matrix | number, title: string) => artifactResult(
        typeof value === 'number' ? formatNumber(value) : formatMatrix(value),
        title,
        Array.isArray(value) ? { Dimensions: `${value.length} × ${value[0].length}`, Format: 'Tab-separated values' } : {},
    );

    // Single matrix operations
    switch (operation) {
        case 'transpose':
            return result(transpose(A), 'Transpose');

        case 'determinant':
            if (rows !== cols) {
                throw new Error(`Determinant requires square matrix (got ${rows}×${cols})`);
            }
            const det = determinant(A);
            return result(det, 'Determinant');

        case 'trace':
            if (rows !== cols) {
                throw new Error(`Trace requires square matrix (got ${rows}×${cols})`);
            }
            const tr = trace(A);
            return result(tr, 'Trace');

        case 'inverse':
            if (rows !== cols) {
                throw new Error(`Inverse requires square matrix (got ${rows}×${cols})`);
            }
            const inv = inverse(A);
            return result(inv, 'Matrix inverse');

        case 'rank':
            const r = rank(A);
            return result(r, 'Rank');
    }

    // Two-matrix operations
    if (!matrixBStr || matrixBStr.trim() === '') {
        throw new Error(`Matrix B is required for ${operation} operation`);
    }

    const B = parseMatrix(matrixBStr);
    const bRows = B.length;
    const bCols = B[0].length;

    switch (operation) {
        case 'add':
            if (rows !== bRows || cols !== bCols) {
                throw new Error(`Addition requires same dimensions: A(${rows}×${cols}) ≠ B(${bRows}×${bCols})`);
            }
            return result(addMatrices(A, B), 'Matrix addition');

        case 'subtract':
            if (rows !== bRows || cols !== bCols) {
                throw new Error(`Subtraction requires same dimensions: A(${rows}×${cols}) ≠ B(${bRows}×${bCols})`);
            }
            return result(subtractMatrices(A, B), 'Matrix subtraction');

        case 'multiply':
            if (cols !== bRows) {
                throw new Error(`Multiplication requires A cols = B rows: A(${rows}×${cols}) × B(${bRows}×${bCols}) - ${cols} ≠ ${bRows}`);
            }
            return result(multiplyMatrices(A, B), 'Matrix multiplication');

        default:
            throw new Error(`Unknown operation: ${operation}`);
    }
}

// Matrix Operations

function transpose(A: Matrix): Matrix {
    if (A.length === 0 || A[0].length === 0) return [];
    return A[0].map((_, colIdx) => A.map(row => row[colIdx]));
}

function addMatrices(A: Matrix, B: Matrix): Matrix {
    return A.map((row, i) => row.map((val, j) => val + B[i][j]));
}

function subtractMatrices(A: Matrix, B: Matrix): Matrix {
    return A.map((row, i) => row.map((val, j) => val - B[i][j]));
}

function multiplyMatrices(A: Matrix, B: Matrix): Matrix {
    const result: Matrix = [];
    for (let i = 0; i < A.length; i++) {
        result[i] = [];
        for (let j = 0; j < B[0].length; j++) {
            let sum = 0;
            for (let k = 0; k < A[0].length; k++) {
                sum += A[i][k] * B[k][j];
            }
            result[i][j] = sum;
        }
    }
    return result;
}

function matrixTolerance(matrix: Matrix): number {
    const magnitude = matrix.reduce((max, row) => Math.max(max, ...row.map(Math.abs)), 0);
    return Number.EPSILON * Math.max(matrix.length, matrix[0].length) * magnitude;
}

function determinant(A: Matrix): number {
    const n = A.length;

    if (n === 1) return A[0][0];
    if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];

    // LU decomposition for larger matrices
    let det = 1;
    const tolerance = matrixTolerance(A);
    const LU = A.map(row => [...row]);

    for (let i = 0; i < n; i++) {
        // Find pivot
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
            if (Math.abs(LU[k][i]) > Math.abs(LU[maxRow][i])) {
                maxRow = k;
            }
        }

        if (Math.abs(LU[maxRow][i]) <= tolerance) {
            return 0; // Singular matrix
        }

        // Swap rows
        if (maxRow !== i) {
            [LU[i], LU[maxRow]] = [LU[maxRow], LU[i]];
            det *= -1;
        }

        det *= LU[i][i];

        // Eliminate
        for (let k = i + 1; k < n; k++) {
            const factor = LU[k][i] / LU[i][i];
            for (let j = i; j < n; j++) {
                LU[k][j] -= factor * LU[i][j];
            }
        }
    }

    return det;
}

function trace(A: Matrix): number {
    let sum = 0;
    for (let i = 0; i < A.length; i++) {
        sum += A[i][i];
    }
    return sum;
}

function inverse(A: Matrix): Matrix {
    const n = A.length;
    const tolerance = matrixTolerance(A);

    // Create augmented matrix [A | I]
    const aug: Matrix = A.map((row, i) => {
        const identity = Array(n).fill(0);
        identity[i] = 1;
        return [...row, ...identity];
    });

    // Gaussian elimination
    for (let i = 0; i < n; i++) {
        // Find pivot
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
            if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) {
                maxRow = k;
            }
        }
        [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];

        // Scale pivot row
        const scale = aug[i][i];
        if (Math.abs(scale) <= tolerance) throw new Error('Matrix is singular at the working precision');
        for (let j = 0; j < 2 * n; j++) {
            aug[i][j] /= scale;
        }

        // Eliminate column
        for (let k = 0; k < n; k++) {
            if (k !== i) {
                const factor = aug[k][i];
                for (let j = 0; j < 2 * n; j++) {
                    aug[k][j] -= factor * aug[i][j];
                }
            }
        }
    }

    // Extract inverse from right half
    return aug.map(row => row.slice(n));
}

function rank(A: Matrix): number {
    const m = A.length;
    const n = A[0].length;
    const R = A.map(row => [...row]);
    const tolerance = matrixTolerance(A);

    let r = 0;
    for (let col = 0; col < n && r < m; col++) {
        // Find pivot
        let pivot = r;
        for (let row = r + 1; row < m; row++) {
            if (Math.abs(R[row][col]) > Math.abs(R[pivot][col])) pivot = row;
        }
        if (Math.abs(R[pivot][col]) <= tolerance) continue;

        // Swap
        [R[r], R[pivot]] = [R[pivot], R[r]];

        // Eliminate
        for (let row = r + 1; row < m; row++) {
            const factor = R[row][col] / R[r][col];
            for (let j = col; j < n; j++) {
                R[row][j] -= factor * R[r][j];
            }
        }

        r++;
    }

    return r;
}

// ==================== BOOLEAN ALGEBRA ====================

export function evaluateBoolean(expression: string): string | ToolResult {
    const aliases: Record<string, string> = { AND: '&', OR: '|', XOR: '^', NOT: '!', '&&': '&', '||': '|' };
    const tokens = Array.from(expression.toUpperCase().matchAll(/&&|\|\||[A-Z]+|[^\s]/g), ([token]) => aliases[token] ?? token);
    const variables = [...new Set(tokens.filter(token => /^[A-Z]$/.test(token)))].sort();
    if (variables.length > 10) throw new Error('Truth tables are limited to 10 variables');

    type Predicate = (values: Record<string, boolean>) => boolean;
    const precedence: Record<string, number> = { '|': 1, '^': 2, '&': 3 };
    let cursor = 0;
    const parse = (minimum: number): Predicate => {
        const token = tokens[cursor++];
        let left: Predicate;
        if (token === '!') {
            const operand = parse(4);
            left = values => !operand(values);
        } else if (token === '(') {
            left = parse(1);
            if (tokens[cursor++] !== ')') throw new Error('Expected a closing parenthesis');
        } else if (['TRUE', 'FALSE', '1', '0'].includes(token)) {
            left = () => token === 'TRUE' || token === '1';
        } else if (token && /^[A-Z]$/.test(token)) {
            left = values => values[token];
        } else {
            throw new Error('Expected a variable, constant, or parenthesized expression');
        }

        while ((precedence[tokens[cursor]] ?? 0) >= minimum) {
            const operator = tokens[cursor++];
            const right = parse(precedence[operator] + 1);
            const previous = left;
            left = values => operator === '&' ? previous(values) && right(values)
                : operator === '|' ? previous(values) || right(values)
                : previous(values) !== right(values);
        }
        return left;
    };

    const evaluate = parse(1);
    if (cursor !== tokens.length) throw new Error('Unexpected token in expression');
    if (!variables.length) return evaluate({}) ? 'TRUE' : 'FALSE';
    const columns = [...variables, 'Result'];
    const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
    const rows: string[][] = [];
    for (let index = 0; index < 2 ** variables.length; index++) {
        const bits = index.toString(2).padStart(variables.length, '0').split('');
        const values = Object.fromEntries(variables.map((variable, position) => [variable, bits[position] === '1']));
        rows.push([...bits, evaluate(values) ? '1' : '0']);
    }
    return {
        success: true,
        output: [row(columns), row(columns.map(() => '---')), ...rows.map(row)].join('\n'),
        metadata: { table: { title: 'Truth table', columns, rows } satisfies ResultTable },
    };
}

function safeBigInt(val: string, name: string): bigint {
    const trimmed = val.trim();
    if (!/^-?\d+$/.test(trimmed)) {
        throw new Error(`Invalid integer for ${name}: "${val}"`);
    }
    return BigInt(trimmed);
}

// ─── RSA attack helpers (BigInt) ────────────────────────────────────────────

export function gcdBigInt(a: bigint, b: bigint): bigint {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) {
        const t = a % b;
        a = b;
        b = t;
    }
    return a;
}

export function modPowBigInt(base: bigint, exponent: bigint, modulus: bigint): bigint {
    if (modulus <= 0n) throw new Error('Modulus must be positive');
    let result = 1n;
    let b = ((base % modulus) + modulus) % modulus;
    let e = exponent;
    if (e < 0n) throw new Error('Exponent must be non-negative');
    while (e > 0n) {
        if ((e & 1n) === 1n) result = (result * b) % modulus;
        b = (b * b) % modulus;
        e >>= 1n;
    }
    return result;
}

/** Extended Euclidean inverse; returns null when gcd(a, m) != 1. */
export function modInverseBigInt(a: bigint, modulus: bigint): bigint | null {
    if (modulus <= 0n) throw new Error('Modulus must be positive');
    let [r0, r1] = [((a % modulus) + modulus) % modulus, modulus];
    let [s0, s1] = [1n, 0n];
    while (r1 !== 0n) {
        const q = r0 / r1;
        [r0, r1] = [r1, r0 - q * r1];
        [s0, s1] = [s1, s0 - q * s1];
    }
    return r0 === 1n ? ((s0 % modulus) + modulus) % modulus : null;
}

export function isqrtBigInt(n: bigint): bigint {
    if (n < 0n) throw new Error('Square root of a negative number');
    if (n < 2n) return n;
    let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
    let y = (x + n / x) >> 1n;
    while (y < x) {
        x = y;
        y = (x + n / x) >> 1n;
    }
    return x;
}

export function integerNthRoot(n: bigint, k: number): bigint {
    if (n < 0n) throw new Error('Root of a negative number');
    if (n < 2n || k === 1) return n;
    const bk = BigInt(k);
    let x = 1n << BigInt(Math.ceil(n.toString(2).length / k));
    let y = ((bk - 1n) * x + n / x ** BigInt(k - 1)) / bk;
    while (y < x) {
        x = y;
        y = ((bk - 1n) * x + n / x ** BigInt(k - 1)) / bk;
    }
    return x;
}

/** Strong probable-prime test with the first 12 prime bases (treat true as probable prime). */
export function isProbablePrimeBigInt(n: bigint): boolean {
    if (n < 2n) return false;
    const small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
    for (const p of small) {
        if (n === p) return true;
        if (n % p === 0n) return false;
    }
    let d = n - 1n;
    let r = 0n;
    while ((d & 1n) === 0n) {
        d >>= 1n;
        r++;
    }
    for (const a of small) {
        let x = modPowBigInt(a, d, n);
        if (x === 1n || x === n - 1n) continue;
        let composite = true;
        for (let i = 1n; i < r; i++) {
            x = (x * x) % n;
            if (x === n - 1n) {
                composite = false;
                break;
            }
        }
        if (composite) return false;
    }
    return true;
}

const SMALL_PRIMES: bigint[] = (() => {
    const limit = 1000;
    const sieve = new Uint8Array(limit + 1).fill(1);
    sieve[0] = sieve[1] = 0;
    for (let i = 2; i * i <= limit; i++) if (sieve[i]) for (let j = i * i; j <= limit; j += i) sieve[j] = 0;
    const primes: bigint[] = [];
    for (let i = 2; i <= limit; i++) if (sieve[i]) primes.push(BigInt(i));
    return primes;
})();

function pollardRho(n: bigint, maxIterations: number): bigint | null {
    if (n % 2n === 0n) return 2n;
    if (n % 3n === 0n) return 3n;
    // Brent's variant with deterministic polynomials x^2 + c for c = 1, 2, ...
    for (let c = 1n; c <= 64n; c++) {
        let y = 2n;
        let r = 1n;
        let q = 1n;
        let g = 1n;
        let x = 0n;
        let ys = 0n;
        let iterations = 0;
        while (g === 1n && iterations < maxIterations) {
            x = y;
            for (let i = 0n; i < r; i++) y = (y * y + c) % n;
            let k = 0n;
            while (k < r && g === 1n && iterations < maxIterations) {
                ys = y;
                const block = r - k > 128n ? 128n : r - k;
                for (let i = 0n; i < block; i++) {
                    y = (y * y + c) % n;
                    q = (q * ((x > y ? x - y : y - x) % n)) % n;
                    iterations++;
                }
                g = gcdBigInt(q, n);
                k += block;
            }
            r <<= 1n;
        }
        if (g === n) {
            g = 1n;
            while (g === 1n && iterations < maxIterations) {
                ys = (ys * ys + c) % n;
                g = gcdBigInt(x > ys ? x - ys : ys - x, n);
                iterations++;
            }
        }
        if (g > 1n && g < n) return g;
    }
    return null;
}

function fermatFactor(n: bigint, maxIterations: number): bigint | null {
    let x = isqrtBigInt(n);
    if (x * x < n) x += 1n;
    let y2 = x * x - n;
    for (let i = 0; i < maxIterations; i++) {
        const y = isqrtBigInt(y2);
        if (y * y === y2 && y > 0n) return x - y;
        y2 += 2n * x + 1n;
        x += 1n;
    }
    return null;
}

/**
 * Factor a decimal integer by trial division, Fermat (close factors), and Pollard rho (Brent).
 * Honest limits: practical for small factors and close factors; large random semiprimes
 * (real RSA moduli) will return the unfactored remainder with `complete: false`.
 */
export function factorizeBigInt(input: string): { n: string; factors: string[]; complete: boolean } {
    let n = safeBigInt(input, 'number');
    if (n < 0n) n = -n;
    if (n < 2n) throw new Error('Number must be at least 2 to factorize');
    const factors: bigint[] = [];
    for (const p of SMALL_PRIMES) {
        if (p * p > n) break;
        while (n % p === 0n) {
            factors.push(p);
            n /= p;
        }
    }
    const queue: bigint[] = n > 1n ? [n] : [];
    const bits = n.toString(2).length;
    const rhoBudget = bits > 128 ? 300_000 : 2_000_000;
    while (queue.length > 0) {
        const current = queue.pop()!;
        if (current === 1n) continue;
        const fermat = fermatFactor(current, 100_000);
        const factor = fermat ?? pollardRho(current, rhoBudget);
        if (factor === null || factor <= 1n || factor >= current) {
            factors.push(current);
            continue;
        }
        queue.push(factor, current / factor);
    }
    factors.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const complete = factors.every((f) => isProbablePrimeBigInt(f));
    return { n: factors.reduce((acc, f) => acc * f, 1n).toString(), factors: factors.map(String), complete };
}

/** Wiener's attack: recover a small private exponent d when q < p < 2q and d < n^0.25 / 3. */
export function wienerAttack(nInput: string, eInput: string): { d: string; p: string; q: string; phi: string } {
    const n = safeBigInt(nInput, 'n');
    const e = safeBigInt(eInput, 'e');
    if (n <= 0n || e <= 0n || e >= n) throw new Error('Wiener attack expects 0 < e < n');
    // Continued-fraction convergents k/d of e/n.
    let [num, den] = [e, n];
    let [kPrev2, kPrev1] = [0n, 1n];
    let [dPrev2, dPrev1] = [1n, 0n];
    while (den !== 0n) {
        const a = num / den;
        const k = a * kPrev1 + kPrev2;
        const d = a * dPrev1 + dPrev2;
        if (k !== 0n && (e * d - 1n) % k === 0n) {
            const phi = (e * d - 1n) / k;
            const s = n - phi + 1n;
            const disc = s * s - 4n * n;
            if (disc >= 0n) {
                const t = isqrtBigInt(disc);
                if (t * t === disc && ((s + t) & 1n) === 0n) {
                    const p = (s + t) / 2n;
                    const q = (s - t) / 2n;
                    if (p > 1n && q > 1n && p * q === n) {
                        return { d: d.toString(), p: p.toString(), q: q.toString(), phi: phi.toString() };
                    }
                }
            }
        }
        [num, den] = [den, num - a * den];
        [kPrev2, kPrev1] = [kPrev1, k];
        [dPrev2, dPrev1] = [dPrev1, d];
    }
    throw new Error('Wiener attack failed: no small private exponent found for these parameters (needs q < p < 2q and a very small d)');
}

/** Common-modulus attack: same plaintext encrypted with coprime exponents under one modulus. */
export function commonModulusAttack(nInput: string, e1Input: string, e2Input: string, c1Input: string, c2Input: string): bigint {
    const n = safeBigInt(nInput, 'n');
    const e1 = safeBigInt(e1Input, 'e1');
    const e2 = safeBigInt(e2Input, 'e2');
    const c1 = safeBigInt(c1Input, 'c1');
    const c2 = safeBigInt(c2Input, 'c2');
    if (n <= 0n) throw new Error('Modulus must be positive');
    if (gcdBigInt(e1, e2) !== 1n) throw new Error('Exponents must be coprime (gcd(e1, e2) = 1) for the common-modulus attack');
    // Bezout identity a*e1 + b*e2 = 1 via extended Euclid.
    let [r0, r1] = [e1, e2];
    let [s0, s1] = [1n, 0n];
    let [t0, t1] = [0n, 1n];
    while (r1 !== 0n) {
        const q = r0 / r1;
        [r0, r1] = [r1, r0 - q * r1];
        [s0, s1] = [s1, s0 - q * s1];
        [t0, t1] = [t1, t0 - q * t1];
    }
    const term = (c: bigint, exp: bigint) => {
        if (exp >= 0n) return modPowBigInt(c, exp, n);
        const inv = modInverseBigInt(c, n);
        if (inv === null) throw new Error('Ciphertext is not coprime with the modulus; modular inverse does not exist');
        return modPowBigInt(inv, -exp, n);
    };
    return (term(c1, s0) * term(c2, t0)) % n;
}

/** Håstad broadcast attack: exact e-th root of the CRT-combined ciphertexts (same plaintext, e=3, coprime moduli). */
export function hastadBroadcast(pairs: Array<{ n: string; c: string }>, exponent = 3): bigint {
    if (pairs.length < exponent) throw new Error(`Håstad broadcast needs at least ${exponent} ciphertext/modulus pairs for e=${exponent}`);
    const parsed = pairs.map(({ n, c }) => ({ n: safeBigInt(n, 'modulus'), c: safeBigInt(c, 'ciphertext') }));
    for (let i = 0; i < parsed.length; i++) {
        for (let j = i + 1; j < parsed.length; j++) {
            if (gcdBigInt(parsed[i].n, parsed[j].n) !== 1n) throw new Error('Moduli must be pairwise coprime for CRT reconstruction');
        }
    }
    let combined = 0n;
    let modulusProduct = 1n;
    for (const { n } of parsed) modulusProduct *= n;
    for (const { n, c } of parsed) {
        const mi = modulusProduct / n;
        const inv = modInverseBigInt(mi, n);
        if (inv === null) throw new Error('Moduli must be pairwise coprime for CRT reconstruction');
        combined = (combined + c * mi * inv) % modulusProduct;
    }
    const root = integerNthRoot(combined, exponent);
    if (root ** BigInt(exponent) !== combined) {
        throw new Error('No exact root found: plaintext padding differs per modulus (full Håstad needs partial-knowledge/Coppersmith attacks) or inputs are inconsistent');
    }
    return root;
}
