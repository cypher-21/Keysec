import { NetworkingUtils } from '@/toolkits/networking/utils';

// Forensics and binary analysis utilities

export interface FileInfo {
    name: string;
    size: number;
    type: string;
    data: ArrayBuffer;
}

export function parseHexBytes(input: string): Uint8Array<ArrayBuffer> {
    const source = input.trim().replace(/^0x/i, '');
    if (!/^(?:[0-9a-f]{2}(?:[\s:-]*[0-9a-f]{2})*)$/i.test(source)) {
        throw new Error('Enter complete hex bytes such as 89 50 4E 47');
    }
    return Uint8Array.from(source.match(/[0-9a-f]{2}/gi)!, byte => parseInt(byte, 16));
}

// Magic bytes signatures for common file types
const MAGIC_BYTES: Record<string, { signature: number[][]; description: string }> = {
    // Images
    PNG: { signature: [[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]], description: 'PNG image' },
    JPEG: { signature: [[0xFF, 0xD8, 0xFF]], description: 'JPEG image' },
    GIF87: { signature: [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61]], description: 'GIF image (87a)' },
    GIF89: { signature: [[0x47, 0x49, 0x46, 0x38, 0x39, 0x61]], description: 'GIF image (89a)' },
    BMP: { signature: [[0x42, 0x4D]], description: 'BMP image' },

    // Archives
    ZIP: { signature: [[0x50, 0x4B, 0x03, 0x04], [0x50, 0x4B, 0x05, 0x06], [0x50, 0x4B, 0x07, 0x08]], description: 'ZIP archive' },
    RAR: { signature: [[0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x00], [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x01, 0x00]], description: 'RAR archive' },
    GZIP: { signature: [[0x1F, 0x8B]], description: 'GZIP archive' },
    TAR: { signature: [[0x75, 0x73, 0x74, 0x61, 0x72]], description: 'TAR archive' },
    SEVENZ: { signature: [[0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C]], description: '7-Zip archive' },

    // Documents
    PDF: { signature: [[0x25, 0x50, 0x44, 0x46]], description: 'PDF document' },

    // Executables
    EXE: { signature: [[0x4D, 0x5A]], description: 'DOS/Windows executable (MZ)' },
    ELF: { signature: [[0x7F, 0x45, 0x4C, 0x46]], description: 'ELF executable (Linux)' },
    MACH_O_32: { signature: [[0xFE, 0xED, 0xFA, 0xCE]], description: 'Mach-O 32-bit (Mac)' },
    MACH_O_64: { signature: [[0xFE, 0xED, 0xFA, 0xCF]], description: 'Mach-O 64-bit (Mac)' },
    MACH_O_32_REV: { signature: [[0xCE, 0xFA, 0xED, 0xFE]], description: 'Mach-O 32-bit reverse (Mac)' },
    MACH_O_64_REV: { signature: [[0xCF, 0xFA, 0xED, 0xFE]], description: 'Mach-O 64-bit reverse (Mac)' },

    // Others
    SQLITE: { signature: [[0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6F, 0x72, 0x6D, 0x61, 0x74, 0x20, 0x33, 0]], description: 'SQLite database' },
};

/**
 * Detect file type by magic bytes
 */
export function detectFileType(data: ArrayBuffer): { type: string; description: string; confidence: string } {
    const view = new Uint8Array(data);
    const hasBytes = (bytes: number[], offset: number) =>
        view.length >= offset + bytes.length && bytes.every((byte, index) => view[offset + index] === byte);
    if (hasBytes([0x52, 0x49, 0x46, 0x46], 0)) {
        if (hasBytes([0x57, 0x45, 0x42, 0x50], 8)) return { type: 'WEBP', description: 'WebP image', confidence: 'High' };
        if (hasBytes([0x57, 0x41, 0x56, 0x45], 8)) return { type: 'WAV', description: 'RIFF/WAVE audio', confidence: 'High' };
        if (hasBytes([0x41, 0x56, 0x49, 0x20], 8)) return { type: 'AVI', description: 'RIFF/AVI video', confidence: 'High' };
        return { type: 'RIFF', description: 'RIFF container with unknown form type', confidence: 'Medium' };
    }
    for (const [type, { signature, description }] of Object.entries(MAGIC_BYTES)) {
        const offset = type === 'TAR' ? 257 : 0;
        if (signature.some(bytes => hasBytes(bytes, offset))) {
            return { type, description, confidence: ['EXE', 'BMP'].includes(type) ? 'Medium' : 'High' };
        }
    }

    return { type: 'Unknown', description: 'Unknown file type', confidence: 'Low' };
}

export interface PagedHexDumpResult {
    dump: string;
    totalBytes: number;
    totalLines: number;
    currentPage: number;
    totalPages: number;
    startOffset: number;
    endOffset: number;
    linesInPage: number;
    bytesPerLine: number;
}

export interface ByteInspectorData {
    offset: number;
    hexOffset: string;
    uint8: number;
    int8: number;
    uint16LE: number;
    uint16BE: number;
    int16LE: number;
    int16BE: number;
    uint32LE: number;
    uint32BE: number;
    int32LE: number;
    int32BE: number;
    float32LE: number;
    float32BE: number;
    binary: string;
    ascii: string;
}

/**
 * Format data as hex dump with offset and ASCII columns
 * Supports startOffset and safe line clamping to prevent DOM freeze
 */
export function hexDump(
    data: ArrayBuffer | Uint8Array,
    bytesPerLine: number = 16,
    maxLines: number = 250,
    startOffset: number = 0
): string {
    const result = pagedHexDump(data, {
        bytesPerLine,
        maxLines,
        startOffset,
    });

    let header = `Offset (h)  `;
    const colHeaders: string[] = [];
    for (let c = 0; c < result.bytesPerLine; c++) {
        colHeaders.push(c.toString(16).toUpperCase().padStart(2, '0'));
    }
    header += colHeaders.join(' ') + '  Decoded text\n';
    header += '-'.repeat(header.length - 1) + '\n';

    let summary = `\nShowing lines ${result.startOffset / result.bytesPerLine + 1} - ${result.endOffset / result.bytesPerLine} of ${result.totalLines} total lines (Page ${result.currentPage} of ${result.totalPages})`;
    if (result.totalPages > 1) {
        summary += `\nUse page / startOffset controls to inspect other regions.`;
    }

    return header + result.dump + '\n' + summary;
}

/**
 * High-performance paged hex dump calculation with zero DOM lockup
 */
export function pagedHexDump(
    data: ArrayBuffer | Uint8Array,
    options?: {
        bytesPerLine?: number;
        maxLines?: number;
        page?: number;
        startOffset?: number;
    }
): PagedHexDumpResult {
    const bytesPerLine = Math.min(Math.max(options?.bytesPerLine || 16, 8), 64);
    const maxLines = Math.min(Math.max(options?.maxLines || 250, 10), 1000);
    const view = data instanceof Uint8Array ? data : new Uint8Array(data);
    const totalBytes = view.length;
    const totalLines = Math.max(1, Math.ceil(totalBytes / bytesPerLine));
    const totalPages = Math.max(1, Math.ceil(totalLines / maxLines));

    let effectiveStartOffset = 0;
    if (options?.startOffset !== undefined && options.startOffset >= 0) {
        effectiveStartOffset = Math.floor(Math.min(options.startOffset, Math.max(0, totalBytes - 1)) / bytesPerLine) * bytesPerLine;
    } else if (options?.page && options.page > 1) {
        const targetPage = Math.min(options.page, totalPages);
        effectiveStartOffset = (targetPage - 1) * maxLines * bytesPerLine;
    }

    const currentPage = Math.floor(effectiveStartOffset / (maxLines * bytesPerLine)) + 1;
    const endOffset = Math.min(totalBytes, effectiveStartOffset + maxLines * bytesPerLine);
    const linesInPage = Math.ceil((endOffset - effectiveStartOffset) / bytesPerLine);

    const lines: string[] = [];

    for (let i = effectiveStartOffset; i < endOffset; i += bytesPerLine) {
        const offsetHex = i.toString(16).toUpperCase().padStart(8, '0');
        const hexBytes: string[] = [];
        const asciiChars: string[] = [];

        for (let j = 0; j < bytesPerLine; j++) {
            const byteIndex = i + j;
            if (byteIndex < totalBytes) {
                const byte = view[byteIndex];
                hexBytes.push(byte.toString(16).toUpperCase().padStart(2, '0'));
                asciiChars.push(byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : '.');
            } else {
                hexBytes.push('  ');
                asciiChars.push(' ');
            }
        }

        lines.push(`${offsetHex}  ${hexBytes.join(' ')}  |${asciiChars.join('')}|`);
    }

    return {
        dump: lines.join('\n'),
        totalBytes,
        totalLines,
        currentPage,
        totalPages,
        startOffset: effectiveStartOffset,
        endOffset,
        linesInPage,
        bytesPerLine,
    };
}

/**
 * Inspect numerical representations of the byte at a specific offset
 */
export function inspectByteAtOffset(data: ArrayBuffer | Uint8Array, offset: number): ByteInspectorData | null {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (offset < 0 || offset >= bytes.length) return null;

    const dataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const uint8 = bytes[offset];
    const int8 = (uint8 << 24) >> 24;

    const has2 = offset + 2 <= bytes.length;
    const has4 = offset + 4 <= bytes.length;

    const uint16LE = has2 ? dataView.getUint16(offset, true) : 0;
    const uint16BE = has2 ? dataView.getUint16(offset, false) : 0;
    const int16LE = has2 ? dataView.getInt16(offset, true) : 0;
    const int16BE = has2 ? dataView.getInt16(offset, false) : 0;

    const uint32LE = has4 ? dataView.getUint32(offset, true) : 0;
    const uint32BE = has4 ? dataView.getUint32(offset, false) : 0;
    const int32LE = has4 ? dataView.getInt32(offset, true) : 0;
    const int32BE = has4 ? dataView.getInt32(offset, false) : 0;

    const float32LE = has4 ? dataView.getFloat32(offset, true) : 0;
    const float32BE = has4 ? dataView.getFloat32(offset, false) : 0;

    const binary = uint8.toString(2).padStart(8, '0');
    const ascii = uint8 >= 32 && uint8 <= 126 ? String.fromCharCode(uint8) : '.';

    return {
        offset,
        hexOffset: '0x' + offset.toString(16).toUpperCase().padStart(8, '0'),
        uint8,
        int8,
        uint16LE,
        uint16BE,
        int16LE,
        int16BE,
        uint32LE,
        uint32BE,
        int32LE,
        int32BE,
        float32LE,
        float32BE,
        binary,
        ascii,
    };
}

/**
 * Find occurrences of a byte sequence in binary data
 */
export function findByteSequence(data: ArrayBuffer | Uint8Array, pattern: number[] | Uint8Array, maxMatches: number = 100): number[] {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const pat = pattern instanceof Uint8Array ? pattern : new Uint8Array(pattern);
    if (pat.length === 0 || bytes.length === 0 || pat.length > bytes.length) return [];

    const matches: number[] = [];
    const limit = bytes.length - pat.length;

    for (let i = 0; i <= limit; i++) {
        let found = true;
        for (let j = 0; j < pat.length; j++) {
            if (bytes[i + j] !== pat[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            matches.push(i);
            if (matches.length >= maxMatches) break;
        }
    }

    return matches;
}

/**
 * Search ASCII text in binary data
 */
export function findAsciiSequence(
    data: ArrayBuffer | Uint8Array,
    query: string,
    caseSensitive: boolean = true,
    maxMatches: number = 100
): number[] {
    if (!query) return [];
    const pat: number[] = [];
    const q = caseSensitive ? query : query.toLowerCase();

    for (let i = 0; i < q.length; i++) {
        pat.push(q.charCodeAt(i));
    }

    if (caseSensitive) {
        return findByteSequence(data, pat, maxMatches);
    }

    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const matches: number[] = [];
    const limit = bytes.length - query.length;

    for (let i = 0; i <= limit; i++) {
        let found = true;
        for (let j = 0; j < q.length; j++) {
            const b = bytes[i + j];
            const lowerB = b >= 65 && b <= 90 ? b + 32 : b;
            if (lowerB !== pat[j]) {
                found = false;
                break;
            }
        }
        if (found) {
            matches.push(i);
            if (matches.length >= maxMatches) break;
        }
    }

    return matches;
}

/**
 * Extract printable strings from binary data
 */
export type StringEncoding = 'ascii' | 'utf-16le' | 'utf-16be';
export function scanStrings(data: ArrayBuffer, minLength: number, limit: number, encoding: StringEncoding = 'ascii') {
    if (!Number.isInteger(minLength) || !Number.isInteger(limit) || minLength < 1 || limit < 1) {
        throw new Error('String length and result limit must be positive whole numbers');
    }
    const bytes = new Uint8Array(data);
    const decoder = new TextDecoder(encoding === 'ascii' ? 'utf-8' : encoding);
    const step = encoding === 'ascii' ? 1 : 2;
    const strings: { offset: number; value: string }[] = [];
    let total = 0;
    let start = -1;
    const finish = (end: number) => {
        if (start >= 0 && end - start >= minLength * step) {
            total++;
            if (strings.length < limit) strings.push({ offset: start, value: decoder.decode(bytes.subarray(start, end)) });
        }
        start = -1;
    };
    let offset = 0;
    while (offset + step <= bytes.length) {
        const code = encoding === 'ascii' ? bytes[offset] : encoding === 'utf-16le'
            ? bytes[offset] | (bytes[offset + 1] << 8)
            : (bytes[offset] << 8) | bytes[offset + 1];
        if (code >= 32 && code <= 126) {
            if (start < 0) start = offset;
        } else {
            finish(offset);
        }
        offset += step;
    }
    finish(offset);
    return { strings, total };
}

/**
 * Calculate entropy of data (0-8 bits)
 */
export function calculateEntropy(data: Uint8Array): number {
    if (data.length === 0) return 0;

    const freq: number[] = new Array(256).fill(0);
    for (let i = 0; i < data.length; i++) {
        freq[data[i]]++;
    }

    let entropy = 0;
    for (let i = 0; i < 256; i++) {
        if (freq[i] > 0) {
            const p = freq[i] / data.length;
            entropy -= p * Math.log2(p);
        }
    }

    return entropy;
}

/**
 * Calculate entropy in chunks for visualization
 */
export function calculateEntropyMap(data: ArrayBuffer, chunkSize: number = 256): Array<{ offset: number; entropy: number; length: number }> {
    if (!Number.isInteger(chunkSize) || chunkSize < 1) throw new Error('Chunk size must be a positive whole number');
    const view = new Uint8Array(data);
    const map: Array<{ offset: number; entropy: number; length: number }> = [];

    for (let i = 0; i < view.length; i += chunkSize) {
        const chunk = view.subarray(i, i + chunkSize);
        const entropy = calculateEntropy(chunk);
        map.push({ offset: i, entropy, length: chunk.length });
    }

    return map;
}

/**
 * Read EXIF tags and computed GPS coordinates from local image bytes.
 */
export async function extractEXIF(data: ArrayBuffer) {
    const { load } = await import('exifreader');
    const tags = load(data, { expanded: true });
    const fileType = tags.file?.FileType?.description;
    if (!fileType) throw new Error('Could not identify the image format');
    const exif = tags.exif ?? {};
    return {
        fileType,
        exif,
        ...(tags.gps && Object.keys(tags.gps).length > 0 && { gps: tags.gps }),
    };
}

/**
 * Parse PE header
 */
export function parsePEHeader(data: ArrayBuffer): Record<string, unknown> {
    if (data.byteLength < 64) throw new Error('Truncated DOS header');
    const view = new DataView(data);

    if (view.getUint16(0, true) !== 0x5A4D) {
        throw new Error('Not a valid PE file (missing MZ signature)');
    }

    const peOffset = view.getUint32(0x3C, true);
    if (peOffset < 64 || peOffset > data.byteLength - 24) throw new Error('Invalid PE header offset');

    if (view.getUint32(peOffset, true) !== 0x00004550) {
        throw new Error('Not a valid PE file (missing PE signature)');
    }

    const machine = view.getUint16(peOffset + 4, true);
    const numberOfSections = view.getUint16(peOffset + 6, true);
    const timeDateStamp = view.getUint32(peOffset + 8, true);
    const optionalSize = view.getUint16(peOffset + 20, true);
    const characteristics = view.getUint16(peOffset + 22, true);
    const optionalOffset = peOffset + 24;
    const sectionOffset = optionalOffset + optionalSize;
    if (sectionOffset + numberOfSections * 40 > data.byteLength) throw new Error('Truncated PE optional header or section table');
    if (optionalSize === 1) throw new Error('Truncated PE optional header magic');
    const optionalMagic = optionalSize >= 2 ? view.getUint16(optionalOffset, true) : null;

    const machineTypes: Record<number, string> = {
        0x014c: 'Intel 386',
        0x8664: 'x64',
        0x01c0: 'ARM',
        0xaa64: 'ARM64',
    };

    return {
        format: 'PE (Portable Executable)',
        machine: machineTypes[machine] || `Unknown (0x${machine.toString(16)})`,
        numberOfSections,
        timeDateStamp: timeDateStamp === 0 || timeDateStamp === 0xFFFFFFFF ? null : new Date(timeDateStamp * 1000).toISOString(),
        optionalHeaderType: optionalMagic === 0x10B ? 'PE32' : optionalMagic === 0x20B ? 'PE32+' : optionalMagic === 0x107 ? 'ROM' : null,
        isDLL: (characteristics & 0x2000) !== 0,
        isExecutable: (characteristics & 0x0002) !== 0,
    };
}

/**
 * Parse ELF header
 */
export function parseELFHeader(data: ArrayBuffer): Record<string, unknown> {
    if (data.byteLength < 16) throw new Error('Truncated ELF identification header');
    const view = new DataView(data);

    if (view.getUint32(0) !== 0x7F454C46) {
        throw new Error('Not a valid ELF file');
    }

    const elfClass = view.getUint8(4);
    const elfData = view.getUint8(5);
    if (elfClass !== 1 && elfClass !== 2) throw new Error('Invalid ELF class');
    if (elfData !== 1 && elfData !== 2) throw new Error('Invalid ELF byte order');
    if (data.byteLength < (elfClass === 2 ? 64 : 52)) throw new Error('Truncated ELF header');
    const osABI = view.getUint8(7);

    const littleEndian = elfData === 1;
    const is64Bit = elfClass === 2;
    if (view.getUint8(6) !== 1 || view.getUint32(20, littleEndian) !== 1) throw new Error('Unsupported ELF header version');
    const headerSize = view.getUint16(is64Bit ? 52 : 40, littleEndian);
    if (headerSize !== (is64Bit ? 64 : 52)) throw new Error('Invalid ELF header size');
    const machine = view.getUint16(18, littleEndian);
    const entryPoint = is64Bit ? view.getBigUint64(24, littleEndian) : BigInt(view.getUint32(24, littleEndian));

    return {
        format: 'ELF (Executable and Linkable Format)',
        class: elfClass === 1 ? '32-bit' : elfClass === 2 ? '64-bit' : 'Unknown',
        endianness: elfData === 1 ? 'Little-endian' : 'Big-endian',
        osABI: osABI === 0 ? 'System V' : osABI === 3 ? 'Linux' : `Unknown (${osABI})`,
        machine,
        entryPoint: '0x' + entryPoint.toString(16),
    };
}

/**
 * Parse Mach-O header
 */
export function parseMachOHeader(data: ArrayBuffer): Record<string, unknown> {
    if (data.byteLength < 4) throw new Error('Truncated Mach-O signature');
    const view = new DataView(data);
    const magic = view.getUint32(0);

    let is64bit = false;
    let littleEndian = true;

    if (magic === 0xFEEDFACE) {
        is64bit = false;
        littleEndian = false;
    } else if (magic === 0xCEFAEDFE) {
        is64bit = false;
        littleEndian = true;
    } else if (magic === 0xFEEDFACF) {
        is64bit = true;
        littleEndian = false;
    } else if (magic === 0xCFFAEDFE) {
        is64bit = true;
        littleEndian = true;
    } else {
        throw new Error('Not a valid Mach-O file');
    }

    if (data.byteLength < (is64bit ? 32 : 28)) throw new Error('Truncated Mach-O header');
    const cpuType = view.getUint32(4, littleEndian);
    const fileType = view.getUint32(12, littleEndian);
    const commandCount = view.getUint32(16, littleEndian);
    const commandBytes = view.getUint32(20, littleEndian);
    const headerSize = is64bit ? 32 : 28;
    if (commandBytes > data.byteLength - headerSize || commandCount * 8 > commandBytes) {
        throw new Error('Truncated or invalid Mach-O load command area');
    }

    return {
        format: 'Mach-O (Mach Object)',
        architecture: is64bit ? '64-bit' : '32-bit',
        endianness: littleEndian ? 'Little-endian' : 'Big-endian',
        cpuType: cpuType === 7 ? 'x86' : cpuType === 0x01000007 ? 'x86_64' : cpuType === 12 ? 'ARM' : cpuType === 0x0100000c ? 'ARM64' : `0x${cpuType.toString(16)}`,
        loadCommands: commandCount,
        fileType: fileType === 2 ? 'Executable' : fileType === 6 ? 'Dynamic library' : `Unknown (${fileType})`,
    };
}

// ==================== LOG ANALYSIS (moved from AI toolkit) ====================

export interface LogPattern {
    name: string;
    regex: RegExp;
    description: string;
    capture?: number;
    validate?: (value: string) => boolean;
}

export const LOG_PATTERNS: Record<string, LogPattern> = {
    ipv4: {
        name: 'IPv4 Address',
        regex: /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?!\d|\.\d)/g,
        validate: value => NetworkingUtils.isValidIPv4(value),
        description: 'IPv4 addresses',
    },
    timestamp: {
        name: 'Timestamp',
        regex: /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:?\d{2})?/g,
        description: 'ISO 8601 timestamps',
    },
    httpStatus: {
        name: 'HTTP Status Code',
        regex: /(?:\bHTTP\/\d(?:\.\d)?["']?\s+|["']?\b(?:http[_-]?)?status(?:[_-]?code)?["']?\s*[:=]\s*["']?)([1-5]\d{2})(?!\d)/gi,
        capture: 1,
        description: 'HTTP status codes identified by a protocol version or status field',
    },
    url: {
        name: 'URL',
        regex: /https?:\/\/[^\s"'>]+/g,
        description: 'HTTP/HTTPS URLs',
    },
    email: {
        name: 'Email',
        regex: /[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?/gi,
        validate: value => value.slice(value.lastIndexOf('@') + 1).includes('.') && NetworkingUtils.validateEmail(value).valid,
        description: 'Email addresses',
    },
    errorKeyword: {
        name: 'Error Keyword',
        regex: /\b(error|fail|exception|fatal|critical|alert)\b/gi,
        description: 'Common error keywords',
    },
};

export function analyzeLog(
    logText: string,
    patterns: LogPattern[] | string = 'all'
): {
    pattern: string;
    matches: Array<{ match: string; line: number }>;
    omittedMatches: number;
    count: number;
}[] {
    const selectedPatterns = patterns === 'all'
        ? Object.values(LOG_PATTERNS)
        : Array.isArray(patterns)
            ? patterns
            : [LOG_PATTERNS[patterns]].filter(Boolean);

    const lines = logText.split(/\r\n|\n|\r/);
    return selectedPatterns.map(pattern => {
        const matches: Array<{ match: string; line: number }> = [];
        let count = 0;
        for (const [index, line] of lines.entries()) {
            for (const entry of line.matchAll(pattern.regex)) {
                const value = entry[pattern.capture ?? 0];
                if (!value || (pattern.validate && !pattern.validate(value))) continue;
                count++;
                if (matches.length < 1000) matches.push({ match: value, line: index + 1 });
            }
        }
        return { pattern: pattern.name, count, matches, omittedMatches: count - matches.length };
    }).filter(result => result.count > 0);
}

// ==================== YARA RULES ====================

export interface YARARuleOptions {
    ruleName: string;
    description?: string;
    author?: string;
    stringPatterns?: string[];
    hexPatterns?: string[];
    condition?: string;
}

export function generateYARARule(options: YARARuleOptions): string {
    const {
        ruleName,
        description = '',
        author = 'Security Team',
        stringPatterns = [],
        hexPatterns = [],
        condition = 'any of them',
    } = options;

    const reserved = new Set('all and any ascii at base64 base64wide condition contains defined endswith entrypoint false filesize for fullword global icontains iendswith iequals import in include int16 int16be int32 int32be int8 int8be istartswith matches meta nocase none not of or private rule startswith strings them true uint16 uint16be uint32 uint32be uint8 uint8be wide xor'.split(' '));
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,127}$/.test(ruleName) || reserved.has(ruleName)) {
        throw new Error('Enter a non-reserved YARA identifier of up to 128 characters');
    }
    if (!condition.trim() || /[\r\n\x00]/.test(condition)) throw new Error('Enter a single-line YARA condition');

    let rule = `rule ${ruleName} {\n`;
    rule += '    meta:\n';
    if (description) {
        rule += `        description = "${escapeString(description)}"\n`;
    }
    rule += `        author = "${escapeString(author)}"\n`;

    if (stringPatterns.length > 0 || hexPatterns.length > 0) {
        rule += '\n    strings:\n';
        stringPatterns.forEach((pattern, idx) => {
            rule += `        $str${idx + 1} = "${escapeString(pattern)}"\n`;
        });
        hexPatterns.forEach((pattern, idx) => {
            const value = pattern.trim().replace(/^\{(.*)\}$/, '$1').trim();
            const tokens = /\s/.test(value) ? value.split(/\s+/) : value.match(/.{1,2}/g) ?? [];
            if (!tokens.length || tokens.some(token => !/^[0-9a-f?]{2}$/i.test(token))) {
                throw new Error(`Hex pattern ${idx + 1} must contain whole hex bytes or nibble wildcards`);
            }
            rule += `        $hex${idx + 1} = { ${tokens.join(' ').toUpperCase()} }\n`;
        });
    }

    rule += '\n    condition:\n';
    rule += `        ${condition}\n`;
    rule += '}\n';

    return rule;
}

function escapeString(str: string): string {
    return str
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t')
        .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, char => '\\x' + char.charCodeAt(0).toString(16).padStart(2, '0'));
}
