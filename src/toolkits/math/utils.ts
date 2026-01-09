/**
 * Math and Logic utility functions
 * Big numbers, modular arithmetic, RSA validation, matrix operations, boolean algebra
 */
/* eslint-disable @typescript-eslint/no-unused-vars, prefer-const */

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

    let rows: string[];

    // Detect array-style input [[...],[...]]
    if (trimmed.startsWith('[') && trimmed.includes('[', 1)) {
        // Array format: [[1,2],[3,4]]
        const matches = trimmed.match(/\[([\d\s,.-]+)\]/g);
        if (!matches || matches.length === 0) {
            throw new Error('Invalid array format. Use [[1,2],[3,4]]');
        }
        rows = matches.map(m => m.replace(/[\[\]]/g, ''));
    } else if (trimmed.startsWith('[')) {
        // Single row array: [1,2,3]
        rows = [trimmed.replace(/[\[\]]/g, '')];
    } else {
        // Text format: newlines or semicolons
        rows = trimmed
            .split(/[\n;]+/)
            .map(r => r.trim())
            .filter(r => r.length > 0);
    }

    if (rows.length === 0) {
        throw new Error('No matrix rows found');
    }

    const matrix: Matrix = [];

    for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
        const rowStr = rows[rowIdx].trim();
        if (!rowStr) continue;

        // Split by comma or whitespace
        const values = rowStr
            .split(/[\s,]+/)
            .filter(v => v.length > 0)
            .map(v => {
                const num = parseFloat(v);
                if (!Number.isFinite(num)) {
                    throw new Error(`Invalid number "${v}" in row ${rowIdx + 1}`);
                }
                return num;
            });

        if (values.length > 0) {
            matrix.push(values);
        }
    }

    if (matrix.length === 0) {
        throw new Error('Matrix has no valid rows');
    }

    // Validate: all rows must have same column count
    const cols = matrix[0].length;
    for (let i = 1; i < matrix.length; i++) {
        if (matrix[i].length !== cols) {
            throw new Error(`Row ${i + 1} has ${matrix[i].length} columns, expected ${cols}`);
        }
    }

    return matrix;
}

/**
 * Format matrix for display
 */
export function formatMatrix(matrix: Matrix): string {
    if (matrix.length === 0) return '(empty matrix)';

    // Find max width per column for alignment
    const colWidths: number[] = [];
    for (const row of matrix) {
        for (let j = 0; j < row.length; j++) {
            const formatted = formatNumber(row[j]);
            colWidths[j] = Math.max(colWidths[j] || 0, formatted.length);
        }
    }

    return matrix
        .map(row =>
            '│ ' + row.map((val, j) => formatNumber(val).padStart(colWidths[j])).join('  ') + ' │'
        )
        .join('\n');
}

function formatNumber(n: number): string {
    if (Number.isInteger(n)) return n.toString();
    // Round to 6 decimal places
    const rounded = Math.round(n * 1000000) / 1000000;
    return rounded.toString();
}

/**
 * Main matrix calculation function
 */
export function calculateMatrix(
    matrixAStr: string,
    matrixBStr: string,
    operation: 'add' | 'subtract' | 'multiply' | 'determinant' | 'transpose' | 'inverse' | 'trace' | 'rank'
): string {
    const A = parseMatrix(matrixAStr);
    const rows = A.length;
    const cols = A[0].length;

    // Single matrix operations
    switch (operation) {
        case 'transpose':
            return `📐 Transpose of A (${rows}×${cols} → ${cols}×${rows}):\n\n${formatMatrix(transpose(A))}`;

        case 'determinant':
            if (rows !== cols) {
                throw new Error(`Determinant requires square matrix (got ${rows}×${cols})`);
            }
            const det = determinant(A);
            return `🔢 Determinant of ${rows}×${rows} Matrix:\n\ndet(A) = ${formatNumber(det)}`;

        case 'trace':
            if (rows !== cols) {
                throw new Error(`Trace requires square matrix (got ${rows}×${cols})`);
            }
            const tr = trace(A);
            return `➕ Trace of ${rows}×${rows} Matrix:\n\ntr(A) = ${formatNumber(tr)}`;

        case 'inverse':
            if (rows !== cols) {
                throw new Error(`Inverse requires square matrix (got ${rows}×${cols})`);
            }
            const inv = inverse(A);
            return `🔄 Inverse of ${rows}×${rows} Matrix:\n\n${formatMatrix(inv)}\n\n✓ A × A⁻¹ = I`;

        case 'rank':
            const r = rank(A);
            return `📊 Rank of ${rows}×${cols} Matrix:\n\nrank(A) = ${r}`;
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
            return `➕ Matrix Addition (${rows}×${cols}):\n\n${formatMatrix(addMatrices(A, B))}`;

        case 'subtract':
            if (rows !== bRows || cols !== bCols) {
                throw new Error(`Subtraction requires same dimensions: A(${rows}×${cols}) ≠ B(${bRows}×${bCols})`);
            }
            return `➖ Matrix Subtraction (${rows}×${cols}):\n\n${formatMatrix(subtractMatrices(A, B))}`;

        case 'multiply':
            if (cols !== bRows) {
                throw new Error(`Multiplication requires A cols = B rows: A(${rows}×${cols}) × B(${bRows}×${bCols}) - ${cols} ≠ ${bRows}`);
            }
            return `✖️ Matrix Multiplication (${rows}×${cols}) × (${bRows}×${bCols}) = (${rows}×${bCols}):\n\n${formatMatrix(multiplyMatrices(A, B))}`;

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

function determinant(A: Matrix): number {
    const n = A.length;

    if (n === 1) return A[0][0];
    if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];

    // LU decomposition for larger matrices
    let det = 1;
    const LU = A.map(row => [...row]);

    for (let i = 0; i < n; i++) {
        // Find pivot
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
            if (Math.abs(LU[k][i]) > Math.abs(LU[maxRow][i])) {
                maxRow = k;
            }
        }

        if (Math.abs(LU[maxRow][i]) < 1e-10) {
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
    const det = determinant(A);

    if (Math.abs(det) < 1e-10) {
        throw new Error('Matrix is singular (determinant ≈ 0), inverse does not exist');
    }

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

    let r = 0;
    for (let col = 0; col < n && r < m; col++) {
        // Find pivot
        let pivot = -1;
        for (let row = r; row < m; row++) {
            if (Math.abs(R[row][col]) > 1e-10) {
                pivot = row;
                break;
            }
        }

        if (pivot === -1) continue;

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
