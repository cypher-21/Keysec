// Forensics and binary analysis utilities

export interface FileInfo {
    name: string;
    size: number;
    type: string;
    data: ArrayBuffer;
}

// Magic bytes signatures for common file types
const MAGIC_BYTES: Record<string, { signature: number[][]; description: string }> = {
    // Images
    PNG: { signature: [[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]], description: 'PNG image' },
    JPEG: { signature: [[0xFF, 0xD8, 0xFF]], description: 'JPEG image' },
    GIF87: { signature: [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61]], description: 'GIF image (87a)' },
    GIF89: { signature: [[0x47, 0x49, 0x46, 0x38, 0x39, 0x61]], description: 'GIF image (89a)' },
    BMP: { signature: [[0x42, 0x4D]], description: 'BMP image' },
    WEBP: { signature: [[0x52, 0x49, 0x46, 0x46]], description: 'WEBP image' },

    // Archives
    ZIP: { signature: [[0x50, 0x4B, 0x03, 0x04], [0x50, 0x4B, 0x05, 0x06], [0x50, 0x4B, 0x07, 0x08]], description: 'ZIP archive' },
    RAR: { signature: [[0x52, 0x61, 0x72, 0x21, 0x1A, 0x07]], description: 'RAR archive' },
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
    SQLITE: { signature: [[0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6F, 0x72, 0x6D, 0x61, 0x74, 0x20, 0x33]], description: 'SQLite database' },
};

/**
 * Detect file type by magic bytes
 */
export function detectFileType(data: ArrayBuffer): { type: string; description: string; confidence: string } {
    const view = new Uint8Array(data);
    const dataLen = view.length;

    for (const [type, { signature, description }] of Object.entries(MAGIC_BYTES)) {
        for (const sig of signature) {
            let match = true;
            let offset = 0;

            // Special cases with offsets
            if (type === 'TAR' && dataLen >= 262) {
                offset = 257;
            }

            if (dataLen >= offset + sig.length) {
                for (let i = 0; i < sig.length; i++) {
                    if (view[offset + i] !== sig[i]) {
                        match = false;
                        break;
                    }
                }

                if (match) {
                    return { type, description, confidence: 'High' };
                }
            }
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
export function extractStrings(data: ArrayBuffer, minLength: number = 4): string[] {
    const view = new Uint8Array(data);
    const strings: string[] = [];
    let currentString = '';

    for (let i = 0; i < view.length; i++) {
        const byte = view[i];
        if ((byte >= 32 && byte <= 126) || byte === 9 || byte === 10 || byte === 13) {
            currentString += String.fromCharCode(byte);
        } else {
            if (currentString.length >= minLength) {
                strings.push(currentString);
            }
            currentString = '';
        }
    }

    if (currentString.length >= minLength) {
        strings.push(currentString);
    }

    return strings;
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
export function calculateEntropyMap(data: ArrayBuffer, chunkSize: number = 256): Array<{ offset: number; entropy: number }> {
    const view = new Uint8Array(data);
    const map: Array<{ offset: number; entropy: number }> = [];

    for (let i = 0; i < view.length; i += chunkSize) {
        const chunk = view.slice(i, Math.min(i + chunkSize, view.length));
        const entropy = calculateEntropy(chunk);
        map.push({ offset: i, entropy });
    }

    return map;
}

/**
 * Simple EXIF extraction (basic implementation)
 */
export function extractBasicEXIF(data: ArrayBuffer): Record<string, unknown> {
    const view = new DataView(data);
    const result: Record<string, unknown> = {};

    const signature = view.getUint32(0);

    // Check for PNG
    if (signature === 0x89504E47) {
        result.fileType = 'PNG';
        result.note = 'PNG files can contain EXIF data in eXIf chunks';
        result.found = false;
        return result;
    }

    // Check for JPEG
    if (view.getUint16(0) === 0xFFD8) {
        result.fileType = 'JPEG';

        let offset = 2;
        while (offset < view.byteLength - 1) {
            try {
                const marker = view.getUint16(offset);
                if (marker === 0xFFE1) {
                    const length = view.getUint16(offset + 2);
                    if (view.getUint32(offset + 4) === 0x45786966 && view.getUint16(offset + 8) === 0x0000) {
                        result.found = true;
                        result.offset = offset;
                        result.note = 'Full EXIF parsing requires a dedicated library';
                        return result;
                    }
                    offset += 2 + length;
                } else if (marker === 0xFFDA) {
                    break;
                } else {
                    const length = view.getUint16(offset + 2);
                    offset += 2 + length;
                }
            } catch {
                break;
            }
        }

        result.found = false;
        result.message = 'No EXIF data found';
        return result;
    }

    if (signature === 0x52494646) {
        result.fileType = 'WEBP';
        result.found = false;
        result.note = 'WEBP EXIF parsing requires a library';
        return result;
    }

    result.fileType = 'Unknown';
    result.found = false;
    result.error = 'Unsupported file format';
    return result;
}

/**
 * Parse PE header
 */
export function parsePEHeader(data: ArrayBuffer): Record<string, unknown> {
    const view = new DataView(data);

    if (view.getUint16(0, true) !== 0x5A4D) {
        throw new Error('Not a valid PE file (missing MZ signature)');
    }

    const peOffset = view.getUint32(0x3C, true);

    if (view.getUint32(peOffset, true) !== 0x00004550) {
        throw new Error('Not a valid PE file (missing PE signature)');
    }

    const machine = view.getUint16(peOffset + 4, true);
    const numberOfSections = view.getUint16(peOffset + 6, true);
    const timeDateStamp = view.getUint32(peOffset + 8, true);
    const characteristics = view.getUint16(peOffset + 22, true);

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
        timeDateStamp: new Date(timeDateStamp * 1000).toISOString(),
        isDLL: (characteristics & 0x2000) !== 0,
        isExecutable: (characteristics & 0x0002) !== 0,
    };
}

/**
 * Parse ELF header
 */
export function parseELFHeader(data: ArrayBuffer): Record<string, unknown> {
    const view = new DataView(data);

    if (view.getUint32(0) !== 0x7F454C46) {
        throw new Error('Not a valid ELF file');
    }

    const elfClass = view.getUint8(4);
    const elfData = view.getUint8(5);
    const osABI = view.getUint8(7);

    return {
        format: 'ELF (Executable and Linkable Format)',
        class: elfClass === 1 ? '32-bit' : elfClass === 2 ? '64-bit' : 'Unknown',
        endianness: elfData === 1 ? 'Little-endian' : 'Big-endian',
        osABI: osABI === 0 ? 'System V' : osABI === 3 ? 'Linux' : `Unknown (${osABI})`,
    };
}

/**
 * Parse Mach-O header
 */
export function parseMachOHeader(data: ArrayBuffer): Record<string, unknown> {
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

    const cpuType = view.getUint32(4, littleEndian);
    const fileType = view.getUint32(12, littleEndian);

    return {
        format: 'Mach-O (Mach Object)',
        architecture: is64bit ? '64-bit' : '32-bit',
        endianness: littleEndian ? 'Little-endian' : 'Big-endian',
        cpuType: cpuType === 7 ? 'x86' : cpuType === 0x01000007 ? 'x86_64' : `0x${cpuType.toString(16)}`,
        fileType: fileType === 2 ? 'Executable' : fileType === 6 ? 'Dynamic library' : `Unknown (${fileType})`,
    };
}
