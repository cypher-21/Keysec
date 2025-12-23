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

/**
 * Format data as hex dump with offset and ASCII columns
 */
export function hexDump(data: ArrayBuffer, bytesPerLine: number = 16, maxLines: number = 1000): string {
    const view = new Uint8Array(data);
    const lines: string[] = [];
    const totalLines = Math.min(Math.ceil(view.length / bytesPerLine), maxLines);

    for (let i = 0; i < totalLines * bytesPerLine; i += bytesPerLine) {
        const offset = i.toString(16).padStart(8, '0');
        const hexBytes: string[] = [];
        const asciiChars: string[] = [];

        for (let j = 0; j < bytesPerLine; j++) {
            const byteIndex = i + j;
            if (byteIndex < view.length) {
                const byte = view[byteIndex];
                hexBytes.push(byte.toString(16).padStart(2, '0'));
                asciiChars.push(byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : '.');
            } else {
                hexBytes.push('  ');
                asciiChars.push(' ');
            }
        }

        const hexPart = hexBytes.join(' ');
        const asciiPart = asciiChars.join('');
        lines.push(`${offset}  ${hexPart}  |${asciiPart}|`);
    }

    if (view.length > totalLines * bytesPerLine) {
        lines.push(`\n... (showing first ${totalLines} lines of ${Math.ceil(view.length / bytesPerLine)} total)`);
    }

    return lines.join('\n');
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
