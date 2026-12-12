/** Shannon entropy analyzer: entropy per character, total information, and randomness tier. */

export interface EntropyData {
    length: number;
    byteLength: number;
    uniqueChars: number;
    shannonEntropy: number;       // bits per character
    totalInformationBits: number; // length * shannonEntropy
    theoreticalMinBytes: number;  // ceil(totalInformationBits / 8)
    randomnessTier: 'Very Low' | 'Low' | 'Moderate' | 'High' | 'Near-Maximum';
}

export function analyzeEntropy(text: string): { output: string; data: EntropyData } {
    const symbols = Array.from(text || '');
    const length = symbols.length;
    const byteLength = new TextEncoder().encode(text || '').length;

    if (length === 0) {
        const emptyData: EntropyData = {
            length: 0, byteLength: 0, uniqueChars: 0, shannonEntropy: 0,
            totalInformationBits: 0, theoreticalMinBytes: 0, randomnessTier: 'Very Low',
        };
        return { output: '', data: emptyData };
    }

    const freqMap: Record<string, number> = {};
    for (const char of symbols) {
        freqMap[char] = (freqMap[char] || 0) + 1;
    }

    const uniqueChars = Object.keys(freqMap).length;
    let shannonEntropy = 0;
    for (const char in freqMap) {
        const p = freqMap[char] / length;
        if (p > 0) shannonEntropy -= p * Math.log2(p);
    }

    const totalInformationBits = Math.round(length * shannonEntropy * 10) / 10;
    const theoreticalMinBytes = Math.max(1, Math.ceil(totalInformationBits / 8));

    let randomnessTier: EntropyData['randomnessTier'];
    if (shannonEntropy < 2.0) randomnessTier = 'Very Low';
    else if (shannonEntropy < 3.5) randomnessTier = 'Low';
    else if (shannonEntropy < 5.0) randomnessTier = 'Moderate';
    else if (shannonEntropy < 7.0) randomnessTier = 'High';
    else randomnessTier = 'Near-Maximum';

    const data: EntropyData = {
        length,
        byteLength,
        uniqueChars,
        shannonEntropy: Math.round(shannonEntropy * 10000) / 10000,
        totalInformationBits,
        theoreticalMinBytes,
        randomnessTier,
    };

    return { output: '', data };
}
