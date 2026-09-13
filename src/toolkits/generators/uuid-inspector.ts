/**
 * UUID Inspection & Analysis Engine (RFC 4122 & RFC 9562)
 * Deconstructs 128-bit UUIDs into standardized fields, decodes temporal
 * metadata (Unix ms / Gregorian 100ns), identifies variants and entropy,
 * and formats representations across multiple industry standards.
 * 
 * STRICT NO-EMOJI POLICY: Professional typography and Lucide SVG icons only.
 */

export interface UUIDAnatomy {
    timeLow: string;         // 8 chars (32 bits)
    timeMid: string;         // 4 chars (16 bits)
    versionAndHigh: string;  // 4 chars (16 bits: 4-bit version + 12-bit time-high)
    versionNibble: string;   // 1 char
    variantAndClock: string; // 4 chars (16 bits: 2-3 bit variant + clock-seq)
    variantNibble: string;   // 1 char
    node: string;            // 12 chars (48 bits)
}

export interface UUIDFormats {
    standard: string;        // xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    compact: string;         // xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
    braced: string;          // {xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}
    urn: string;             // urn:uuid:xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    base64Url: string;       // 22-char URL-safe Base64
}

export interface UUIDInspection {
    uuid: string;
    version: string;
    versionNumber: number;
    versionLabel: string;
    versionDescription: string;
    variant: string;
    variantLabel: string;
    standardSpec: 'RFC 9562' | 'RFC 4122' | 'Legacy';
    entropyBits: number;
    isTemporal: boolean;
    timestampUtc?: string;
    timestampUnixMs?: number;
    relativeTime?: string;
    formats: UUIDFormats;
    anatomy: UUIDAnatomy;
}

export interface UUIDGeneratorData {
    uuids: string[];
    count: number;
    versionRequested: string;
    primary: UUIDInspection;
    batch?: {
        index: number;
        uuid: string;
    }[];
}

/**
 * Format relative time elapsed since a timestamp
 */
function formatRelativeTime(date: Date): string {
    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.round(diffMs / 1000);

    if (Math.abs(diffSec) < 5) return 'Just now';
    if (diffSec > 0) {
        if (diffSec < 60) return `${diffSec} seconds ago`;
        const diffMin = Math.round(diffSec / 60);
        if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
        const diffHours = Math.round(diffMin / 60);
        if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
        const diffDays = Math.round(diffHours / 24);
        return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
    } else {
        const futureSec = Math.abs(diffSec);
        if (futureSec < 60) return `in ${futureSec} seconds`;
        return `in ${Math.round(futureSec / 60)} minutes`;
    }
}

/**
 * Convert 32-char hex string to URL-safe Base64 (22 chars)
 */
function hexToBase64Url(hex: string): string {
    try {
        const bytes = new Uint8Array(16);
        for (let i = 0; i < 16; i++) {
            bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
        }
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    } catch {
        return '';
    }
}

/**
 * Inspect and dissect a UUID string
 */
export function inspectUUID(rawUuid: string): UUIDInspection {
    const clean = rawUuid.trim();
    const parts = clean.split('-');

    // Ensure valid 5-segment structure
    const timeLow = parts[0] || '00000000';
    const timeMid = parts[1] || '0000';
    const versionAndHigh = parts[2] || '0000';
    const variantAndClock = parts[3] || '0000';
    const node = parts[4] || '000000000000';

    const compact = `${timeLow}${timeMid}${versionAndHigh}${variantAndClock}${node}`.toLowerCase();
    const standard = `${timeLow}-${timeMid}-${versionAndHigh}-${variantAndClock}-${node}`;

    const versionNibble = versionAndHigh[0]?.toLowerCase() || '0';
    const versionNumber = parseInt(versionNibble, 16) || 0;

    const variantNibble = variantAndClock[0]?.toLowerCase() || '0';
    const variantVal = parseInt(variantNibble, 16) || 0;

    // Variant identification
    let variant = 'RFC 4122 / RFC 9562';
    let variantLabel = 'DCE 1.1 / Leach-Salz';
    if ((variantVal & 0x8) === 0) {
        variant = 'NCS Backward Compatible';
        variantLabel = 'Apollo Network Computing System';
    } else if ((variantVal & 0xc) === 0x8) {
        variant = 'RFC 4122 / RFC 9562';
        variantLabel = 'Standard Leach-Salz Variant (10xx)';
    } else if ((variantVal & 0xe) === 0xc) {
        variant = 'Microsoft GUID';
        variantLabel = 'COM / DCOM GUID Format (110x)';
    } else if ((variantVal & 0xe) === 0xe) {
        variant = 'Reserved';
        variantLabel = 'Reserved for Future Definition (111x)';
    }

    // Version details & Specification
    let version = `v${versionNumber}`;
    let versionLabel = 'Unknown UUID Version';
    let versionDescription = 'Unrecognized UUID structure';
    let standardSpec: 'RFC 9562' | 'RFC 4122' | 'Legacy' = 'RFC 4122';
    let entropyBits = 122;
    let isTemporal = false;
    let timestampUtc: string | undefined;
    let timestampUnixMs: number | undefined;
    let relativeTime: string | undefined;

    switch (versionNumber) {
        case 1:
            version = 'v1';
            versionLabel = 'Timestamp & Node ID';
            versionDescription = 'Gregorian 100ns timestamp with MAC or random node ID';
            standardSpec = 'RFC 4122';
            entropyBits = 62; // 14-bit clock-seq + 48-bit node
            isTemporal = true;
            try {
                const high = versionAndHigh.slice(1);
                const gregorianHex = high + timeMid + timeLow;
                const gregorian100ns = BigInt('0x' + gregorianHex);
                const unixMs = Number((gregorian100ns - 122192928000000000n) / 10000n);
                if (!isNaN(unixMs) && unixMs > 0 && unixMs < 32503680000000) {
                    const date = new Date(unixMs);
                    timestampUnixMs = unixMs;
                    timestampUtc = date.toISOString();
                    relativeTime = formatRelativeTime(date);
                }
            } catch {
                // Ignore parse errors
            }
            break;

        case 3:
            version = 'v3';
            versionLabel = 'Name-Based (MD5)';
            versionDescription = 'Deterministic namespace + name digested via MD5';
            standardSpec = 'RFC 4122';
            entropyBits = 0; // Deterministic
            isTemporal = false;
            break;

        case 4:
            version = 'v4';
            versionLabel = 'Cryptographically Random';
            versionDescription = '122 bits of pseudo-random data from secure CSPRNG';
            standardSpec = 'RFC 4122';
            entropyBits = 122;
            isTemporal = false;
            break;

        case 5:
            version = 'v5';
            versionLabel = 'Name-Based (SHA-1)';
            versionDescription = 'Deterministic namespace + name digested via SHA-1';
            standardSpec = 'RFC 4122';
            entropyBits = 0; // Deterministic
            isTemporal = false;
            break;

        case 6:
            version = 'v6';
            versionLabel = 'Reordered Timestamp';
            versionDescription = 'Field-compatible with v1 with high-to-low time sortability';
            standardSpec = 'RFC 9562';
            entropyBits = 62;
            isTemporal = true;
            try {
                const gregorianHex = timeLow + timeMid + versionAndHigh.slice(1);
                const gregorian100ns = BigInt('0x' + gregorianHex);
                const unixMs = Number((gregorian100ns - 122192928000000000n) / 10000n);
                if (!isNaN(unixMs) && unixMs > 0 && unixMs < 32503680000000) {
                    const date = new Date(unixMs);
                    timestampUnixMs = unixMs;
                    timestampUtc = date.toISOString();
                    relativeTime = formatRelativeTime(date);
                }
            } catch {
                // Ignore parse errors
            }
            break;

        case 7:
            version = 'v7';
            versionLabel = 'Unix Epoch Milliseconds';
            versionDescription = 'RFC 9562 time-sortable 48-bit Unix millisecond timestamp';
            standardSpec = 'RFC 9562';
            entropyBits = 74; // 128 - 48 timestamp - 4 ver - 2 var
            isTemporal = true;
            try {
                const hexMs = timeLow + timeMid;
                const unixMs = parseInt(hexMs, 16);
                if (!isNaN(unixMs) && unixMs > 0 && unixMs < 32503680000000) {
                    const date = new Date(unixMs);
                    timestampUnixMs = unixMs;
                    timestampUtc = date.toISOString();
                    relativeTime = formatRelativeTime(date);
                }
            } catch {
                // Ignore parse errors
            }
            break;

        default:
            version = `v${versionNumber}`;
            versionLabel = `Version ${versionNumber}`;
            versionDescription = 'Custom or non-standard UUID';
            standardSpec = 'Legacy';
            entropyBits = 122;
            isTemporal = false;
    }

    const formats: UUIDFormats = {
        standard,
        compact,
        braced: `{${standard}}`,
        urn: `urn:uuid:${standard}`,
        base64Url: hexToBase64Url(compact),
    };

    const anatomy: UUIDAnatomy = {
        timeLow,
        timeMid,
        versionAndHigh,
        versionNibble,
        variantAndClock,
        variantNibble,
        node,
    };

    return {
        uuid: standard,
        version,
        versionNumber,
        versionLabel,
        versionDescription,
        variant,
        variantLabel,
        standardSpec,
        entropyBits,
        isTemporal,
        timestampUtc,
        timestampUnixMs,
        relativeTime,
        formats,
        anatomy,
    };
}

/**
 * Format plain text output with dynamic dividers
 */
export function formatUUIDTextOutput(data: UUIDGeneratorData): string {
    const { uuids, count, primary } = data;

    const outputLines: string[] = [];
    const addSection = (title: string, lines: string[]) => {
        outputLines.push('');
        outputLines.push(title);
        lines.forEach(line => outputLines.push(line));
    };

    outputLines.push('UUID GENERATION & ANATOMY REPORT');

    if (count === 1) {
        addSection('PRIMARY UUID', [
            `  Standard:   ${primary.formats.standard}`,
            `  Compact:    ${primary.formats.compact}`,
            `  Braced:     ${primary.formats.braced}`,
            `  URN:        ${primary.formats.urn}`,
            `  Base64URL:  ${primary.formats.base64Url}`,
        ]);

        const metaLines = [
            `  Version:    ${primary.version.toUpperCase()} (${primary.versionLabel})`,
            `  Standard:   ${primary.standardSpec}`,
            `  Variant:    ${primary.variant} (${primary.variantLabel})`,
            `  Entropy:    ${primary.entropyBits} bits of randomness`,
        ];

        if (primary.isTemporal && primary.timestampUtc) {
            metaLines.push(`  Timestamp:  ${primary.timestampUtc} (${primary.relativeTime || 'UTC'})`);
            metaLines.push(`  Epoch (ms): ${primary.timestampUnixMs}`);
        }

        addSection('SPECIFICATION & METADATA', metaLines);

        addSection('RFC ANATOMY BREAKDOWN', [
            `  Time-Low:        ${primary.anatomy.timeLow}  (32 bits - field 1)`,
            `  Time-Mid:        ${primary.anatomy.timeMid}  (16 bits - field 2)`,
            `  Version & High:  ${primary.anatomy.versionAndHigh}  (16 bits - version nibble: ${primary.anatomy.versionNibble})`,
            `  Variant & Clock: ${primary.anatomy.variantAndClock}  (16 bits - variant nibble: ${primary.anatomy.variantNibble})`,
            `  Node ID/Random:  ${primary.anatomy.node}  (48 bits - field 5)`,
        ]);
    } else {
        addSection(`GENERATED UUID BATCH (${count} items - ${primary.version.toUpperCase()})`, [
            `  Version:   ${primary.version.toUpperCase()} (${primary.versionLabel})`,
            `  Standard:  ${primary.standardSpec}`,
            `  Entropy:   ${primary.entropyBits} bits per UUID`,
            '',
            ...uuids.map((u, i) => `  ${(i + 1).toString().padStart(3, ' ')}. ${u}`),
        ]);

        addSection('PRIMARY ITEM INSPECTION (1st item)', [
            `  Standard:   ${primary.formats.standard}`,
            `  Compact:    ${primary.formats.compact}`,
            `  Braced:     ${primary.formats.braced}`,
            `  URN:        ${primary.formats.urn}`,
            `  Base64URL:  ${primary.formats.base64Url}`,
        ]);
    }

    outputLines.push('');
    return outputLines.join('\n');
}
