/**
 * Information Theory & Shannon Entropy Analyzer
 * Computes exact Shannon entropy H(X), maximum theoretical entropy H_max,
 * metric efficiency, redundancy, Shannon lossless compression lower bound,
 * and individual symbol probability and self-information distributions.
 * 
 * STRICT NO-EMOJI POLICY: Professional typography and Lucide SVG icons only.
 */

export interface SymbolFrequency {
    char: string;
    displayChar: string;
    codePoint: string;
    count: number;
    probability: number;       // 0 - 1
    probabilityPercent: number; // 0 - 100
    informationBits: number;    // -log2(P) self-information / surprise in bits
}

export interface EntropyCharTypes {
    letters: number;
    digits: number;
    whitespace: number;
    punctuation: number;
    other: number;
}

export interface EntropyData {
    length: number;
    byteLength: number;
    uniqueChars: number;
    shannonEntropy: number;       // bits per character
    maxEntropy: number;           // log2(uniqueChars) bits per character
    metricEfficiency: number;     // (H / H_max) * 100 percentage
    redundancyPercent: number;    // (1 - H / H_max) * 100 percentage
    totalInformationBits: number; // length * shannonEntropy
    theoreticalMinBytes: number;  // ceil(totalInformationBits / 8)
    compressionRatio: number;     // rawBytes / theoreticalMinBytes
    randomnessTier: 'Very Low' | 'Low' | 'Moderate' | 'High' | 'Near-Maximum';
    randomnessDescription: string;
    topSymbols: SymbolFrequency[];
    charTypes: EntropyCharTypes;
}

/**
 * Format a character safely for visual display
 */
function getDisplayChar(char: string): string {
    switch (char) {
        case ' ': return '[Space]';
        case '\t': return '[Tab]';
        case '\n': return '[LF]';
        case '\r': return '[CR]';
        default: return char;
    }
}

/**
 * Analyze text for Shannon entropy and information density
 */
export function analyzeEntropy(text: string): { output: string; data: EntropyData } {
    const raw = text || '';
    const length = raw.length;
    const encoder = new TextEncoder();
    const byteLength = encoder.encode(raw).length;

    if (length === 0) {
        const emptyData: EntropyData = {
            length: 0,
            byteLength: 0,
            uniqueChars: 0,
            shannonEntropy: 0,
            maxEntropy: 0,
            metricEfficiency: 0,
            redundancyPercent: 0,
            totalInformationBits: 0,
            theoreticalMinBytes: 0,
            compressionRatio: 1,
            randomnessTier: 'Very Low',
            randomnessDescription: 'Empty text provides zero information content.',
            topSymbols: [],
            charTypes: { letters: 0, digits: 0, whitespace: 0, punctuation: 0, other: 0 },
        };

        const emptyText = [
            'SHANNON ENTROPY & INFORMATION THEORY REPORT',
            '',
            'SUMMARY',
            '  Shannon Entropy:     0.0000 bits/character',
            '  Theoretical Maximum: 0.0000 bits/character',
            '  Information Density: 0.0% efficiency',
            '  Redundancy:          0.0%',
            '',
            'ADVISORY',
            '  No input text provided. Enter text to calculate Shannon entropy and information metrics.',
            '',
        ].join('\n');

        return { output: emptyText, data: emptyData };
    }

    // Tally character frequencies
    const freqMap: Record<string, number> = {};
    let letters = 0;
    let digits = 0;
    let whitespace = 0;
    let punctuation = 0;
    let other = 0;

    for (let i = 0; i < length; i++) {
        const char = raw[i];
        freqMap[char] = (freqMap[char] || 0) + 1;

        if (/[a-zA-Z]/.test(char)) letters++;
        else if (/[0-9]/.test(char)) digits++;
        else if (/\s/.test(char)) whitespace++;
        else if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(char)) punctuation++;
        else other++;
    }

    const uniqueChars = Object.keys(freqMap).length;
    let shannonEntropy = 0;

    // Build symbol frequencies list
    const allSymbols: SymbolFrequency[] = [];

    for (const char in freqMap) {
        const count = freqMap[char];
        const p = count / length;
        const infoBits = p > 0 ? -Math.log2(p) : 0;
        shannonEntropy += p * infoBits;

        allSymbols.push({
            char,
            displayChar: getDisplayChar(char),
            codePoint: `U+${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
            count,
            probability: p,
            probabilityPercent: Math.round(p * 1000) / 10,
            informationBits: Math.round(infoBits * 100) / 100,
        });
    }

    // Sort symbols by frequency descending
    allSymbols.sort((a, b) => b.count - a.count);
    const topSymbols = allSymbols.slice(0, 12);

    // Maximum entropy for this alphabet size k: H_max = log2(k)
    const maxEntropy = uniqueChars > 1 ? Math.log2(uniqueChars) : 1;
    const metricEfficiency = Math.min(100, Math.max(0, (shannonEntropy / maxEntropy) * 100));
    const redundancyPercent = Math.max(0, 100 - metricEfficiency);

    const totalInformationBits = Math.round(length * shannonEntropy * 10) / 10;
    const theoreticalMinBytes = Math.max(1, Math.ceil(totalInformationBits / 8));
    const compressionRatio = byteLength > 0 ? Math.round((byteLength / theoreticalMinBytes) * 100) / 100 : 1;

    // Randomness Tier Classification
    let randomnessTier: EntropyData['randomnessTier'];
    let randomnessDescription: string;

    if (shannonEntropy < 2.0) {
        randomnessTier = 'Very Low';
        randomnessDescription = 'Highly repetitive patterns or uniform symbol distributions. High compression potential.';
    } else if (shannonEntropy < 3.5) {
        randomnessTier = 'Low';
        randomnessDescription = 'Structured source code, config files, or highly predictable text sequences.';
    } else if (shannonEntropy < 5.0) {
        randomnessTier = 'Moderate';
        randomnessDescription = 'Natural language prose, typical JSON payloads, or formatted structured documents.';
    } else if (shannonEntropy < 7.0) {
        randomnessTier = 'High';
        randomnessDescription = 'Dense encoded strings (Base64/hex), pre-compressed buffers, or high-variety identifiers.';
    } else {
        randomnessTier = 'Near-Maximum';
        randomnessDescription = 'Cryptographic ciphertext, CSPRNG pseudorandom streams, or densely encrypted binary.';
    }

    const data: EntropyData = {
        length,
        byteLength,
        uniqueChars,
        shannonEntropy: Math.round(shannonEntropy * 10000) / 10000,
        maxEntropy: Math.round(maxEntropy * 10000) / 10000,
        metricEfficiency: Math.round(metricEfficiency * 10) / 10,
        redundancyPercent: Math.round(redundancyPercent * 10) / 10,
        totalInformationBits,
        theoreticalMinBytes,
        compressionRatio,
        randomnessTier,
        randomnessDescription,
        topSymbols,
        charTypes: { letters, digits, whitespace, punctuation, other },
    };

    // Build plain text output (dynamic \n\n dividers)
    const outputLines: string[] = [];
    const addSection = (title: string, lines: string[]) => {
        outputLines.push('');
        outputLines.push(title);
        lines.forEach(line => outputLines.push(line));
    };

    outputLines.push('SHANNON ENTROPY & INFORMATION THEORY REPORT');

    addSection('INFORMATION METRICS', [
        `  Shannon Entropy H(X):  ${data.shannonEntropy.toFixed(4)} bits/symbol`,
        `  Max Theoretical H_max: ${data.maxEntropy.toFixed(4)} bits/symbol`,
        `  Metric Efficiency:     ${data.metricEfficiency.toFixed(1)}% of maximum potential`,
        `  Redundancy:            ${data.redundancyPercent.toFixed(1)}% compressible redundancy`,
        `  Total Information:     ${data.totalInformationBits.toLocaleString()} bits`,
    ]);

    addSection('SHANNON COMPRESSION LOWER BOUND', [
        `  Raw Input Size:        ${byteLength.toLocaleString()} bytes (${length.toLocaleString()} chars)`,
        `  Theoretical Min Size:  ${theoreticalMinBytes.toLocaleString()} bytes (${compressionRatio.toFixed(2)}x compression limit)`,
        `  Potential Reduction:   ${Math.max(0, byteLength - theoreticalMinBytes).toLocaleString()} bytes (${(100 - (theoreticalMinBytes / Math.max(byteLength, 1)) * 100).toFixed(1)}%)`,
    ]);

    addSection('RANDOMNESS CLASSIFICATION', [
        `  Classification Tier:   [${data.randomnessTier.toUpperCase()} RANDOMNESS]`,
        `  Technical Assessment:  ${data.randomnessDescription}`,
    ]);

    addSection('TOP SYMBOL PROBABILITIES & INFORMATION CONTENT', [
        `  Rank  Symbol    CodePoint  Count   Prob (%)  Self-Info (bits)`,
        `  ----  --------  ---------  ------  --------  ----------------`,
        ...topSymbols.map((s, idx) => {
            const rank = (idx + 1).toString().padStart(4, ' ');
            const sym = s.displayChar.padEnd(8, ' ');
            const cp = s.codePoint.padEnd(9, ' ');
            const cnt = s.count.toString().padStart(6, ' ');
            const prob = `${s.probabilityPercent.toFixed(1)}%`.padStart(8, ' ');
            const info = `${s.informationBits.toFixed(2)} bits`.padStart(16, ' ');
            return `  ${rank}  ${sym}  ${cp}  ${cnt}  ${prob}  ${info}`;
        }),
    ]);

    outputLines.push('');

    return {
        output: outputLines.join('\n'),
        data,
    };
}
