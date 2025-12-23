/**
 * Forensics Toolkit - Tool definitions
 * Hex viewer, magic bytes, strings extractor, file hash, entropy, PE/ELF/Mach-O parsers, EXIF tools
 * 
 * Migrated from lib/tools-forensics.ts
 */

import { Tool } from '@/core/types';
import { wrapTool } from '@/core/helpers';
import {
    FileInfo,
    detectFileType,
    hexDump,
    extractStrings,
    calculateEntropyMap,
    extractBasicEXIF,
    parsePEHeader,
    parseELFHeader,
    parseMachOHeader,
} from './utils';

const getFile = (input: unknown): FileInfo => {
    if (!input || typeof input !== 'object') {
        throw new Error('No file uploaded');
    }
    const file = input as FileInfo;
    if (!file.data || !(file.data instanceof ArrayBuffer)) {
        throw new Error('Invalid file data');
    }
    return file;
};

export const forensicsTools: Tool[] = [
    {
        id: 'hex-viewer',
        name: 'Hex Viewer',
        description: 'Display file bytes in hexadecimal format with offset and ASCII columns',
        category: 'forensics',
        keywords: ['hex', 'hexdump', 'binary', 'bytes', 'forensics'],
        inputs: [
            { name: 'file', type: 'file', label: 'File to view', required: true, maxSize: 10 * 1024 * 1024 },
            { name: 'bytesPerLine', type: 'number', label: 'Bytes per line', defaultValue: 16, min: 8, max: 32 },
            { name: 'maxLines', type: 'number', label: 'Max lines to display', defaultValue: 1000, min: 10, max: 10000 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const bytesPerLine = Number(inputs.bytesPerLine) || 16;
                const maxLines = Number(inputs.maxLines) || 1000;
                const result = hexDump(file.data, bytesPerLine, maxLines);
                return `File: ${file.name} (${file.size} bytes)\n\n${result}`;
            }, { timeoutMs: 10000, label: 'Hex Viewer' });
        },
    },
    {
        id: 'magic-bytes-detector',
        name: 'Magic Bytes Detector',
        description: 'Identify file type by checking magic byte signatures',
        category: 'forensics',
        keywords: ['magic', 'bytes', 'file', 'type', 'signature', 'forensics'],
        inputs: [
            { name: 'file', type: 'file', label: 'File to analyze', required: true, maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const detected = detectFileType(file.data);
                return JSON.stringify({
                    fileName: file.name,
                    reportedType: file.type || 'application/octet-stream',
                    detectedType: detected.type,
                    description: detected.description,
                    confidence: detected.confidence,
                    fileSize: file.size,
                }, null, 2);
            }, { timeoutMs: 5000, label: 'Magic Bytes Detection' });
        },
    },
    {
        id: 'strings-extractor',
        name: 'Strings Extractor',
        description: 'Extract readable ASCII/Unicode strings from binary files',
        category: 'forensics',
        keywords: ['strings', 'extract', 'ascii', 'text', 'binary', 'forensics'],
        inputs: [
            { name: 'file', type: 'file', label: 'Binary file', required: true, maxSize: 20 * 1024 * 1024 },
            { name: 'minLength', type: 'number', label: 'Minimum string length', defaultValue: 4, min: 1, max: 100 },
            { name: 'maxStrings', type: 'number', label: 'Max strings to show', defaultValue: 1000, min: 10, max: 10000 },
            {
                name: 'outputDelimiter',
                type: 'select',
                label: 'Output Delimiter',
                defaultValue: '\n',
                options: [
                    { label: 'Newline', value: '\n' },
                    { label: 'Comma', value: ', ' },
                    { label: 'Space', value: ' ' },
                    { label: 'Semi-colon', value: '; ' },
                    { label: 'Pipe', value: ' | ' },
                ]
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const minLength = Number(inputs.minLength) || 4;
                const maxStrings = Number(inputs.maxStrings) || 1000;
                const delimiter = String(inputs.outputDelimiter || '\n');
                const strings = extractStrings(file.data, minLength);
                const displayStrings = strings.slice(0, maxStrings);
                let result = `File: ${file.name}\nExtracted ${strings.length} strings (min length: ${minLength})\n`;
                result += displayStrings.length < strings.length ? `\nShowing first ${displayStrings.length}:\n\n` : '\n';
                result += displayStrings.join(delimiter);
                return result;
            }, { timeoutMs: 15000, label: 'String Extraction' });
        },
    },
    {
        id: 'file-hash-calculator',
        name: 'File Hash Calculator',
        description: 'Compute cryptographic hashes (MD5, SHA-1, SHA-256, etc.) for uploaded files',
        category: 'forensics',
        keywords: ['hash', 'checksum', 'md5', 'sha256', 'file', 'integrity'],
        heavy: true,
        inputs: [
            { name: 'file', type: 'file', label: 'File to hash', required: true, maxSize: 100 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);
                const data = new Uint8Array(file.data);

                // Use hash-wasm directly for efficient binary hashing
                const { md5, sha1, sha256, sha512 } = await import('hash-wasm');

                const [md5Hash, sha1Hash, sha256Hash, sha512Hash] = await Promise.all([
                    md5(data),
                    sha1(data),
                    sha256(data),
                    sha512(data),
                ]);

                return JSON.stringify({
                    fileName: file.name,
                    fileSize: file.size,
                    hashes: {
                        'MD5': md5Hash,
                        'SHA-1': sha1Hash,
                        'SHA-256': sha256Hash,
                        'SHA-512': sha512Hash,
                    },
                }, null, 2);
            }, { timeoutMs: 30000, label: 'File Hashing' });
        },
    },
    {
        id: 'entropy-visualizer',
        name: 'Entropy Heatmap Visualizer',
        description: 'Show entropy distribution to detect compressed/encrypted regions',
        category: 'forensics',
        heavy: true,
        keywords: ['entropy', 'heatmap', 'compression', 'encryption', 'analysis'],
        inputs: [
            { name: 'file', type: 'file', label: 'File to analyze', required: true, maxSize: 10 * 1024 * 1024 },
            { name: 'chunkSize', type: 'number', label: 'Chunk size (bytes)', defaultValue: 256, min: 64, max: 4096 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const chunkSize = Number(inputs.chunkSize) || 256;
                const entropyMap = calculateEntropyMap(file.data, chunkSize);
                let result = `File: ${file.name} (${file.size} bytes)\n`;
                result += `Chunk size: ${chunkSize} bytes\nTotal chunks: ${entropyMap.length}\n\n`;
                result += 'Entropy Map (0.0 = uniform, 8.0 = random):\n\nOffset      Entropy  Bar\n--------    -------  ----\n';
                entropyMap.forEach(({ offset, entropy }) => {
                    const barLength = Math.round((entropy / 8) * 40);
                    const bar = '█'.repeat(barLength) + '░'.repeat(40 - barLength);
                    result += `${offset.toString(16).padStart(8, '0')}    ${entropy.toFixed(2)}     ${bar}\n`;
                });
                const avgEntropy = entropyMap.reduce((sum, e) => sum + e.entropy, 0) / entropyMap.length;
                result += `\nAverage entropy: ${avgEntropy.toFixed(2)} bits/byte\n`;
                result += avgEntropy > 7.5 ? 'Note: High entropy suggests compressed or encrypted data' : '';
                return result;
            }, { timeoutMs: 20000, label: 'Entropy Analysis' });
        },
    },
    {
        id: 'pe-parser',
        name: 'PE File Parser',
        description: 'Parse Windows Portable Executable (PE) structure and headers',
        category: 'forensics',
        keywords: ['pe', 'exe', 'dll', 'windows', 'executable', 'portable'],
        inputs: [
            { name: 'file', type: 'file', label: 'PE file (.exe, .dll)', required: true, accept: '.exe,.dll', maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const parsed = parsePEHeader(file.data);
                return `PE File Analysis\n\nFile: ${file.name}\nSize: ${file.size} bytes\n\n` + JSON.stringify(parsed, null, 2);
            }, { timeoutMs: 5000, label: 'PE Parsing' });
        },
    },
    {
        id: 'elf-parser',
        name: 'ELF File Parser',
        description: 'Parse Linux ELF (Executable and Linkable Format) headers',
        category: 'forensics',
        keywords: ['elf', 'linux', 'executable', 'binary', 'unix'],
        inputs: [
            { name: 'file', type: 'file', label: 'ELF file', required: true, maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const parsed = parseELFHeader(file.data);
                return `ELF File Analysis\n\nFile: ${file.name}\nSize: ${file.size} bytes\n\n` + JSON.stringify(parsed, null, 2);
            }, { timeoutMs: 5000, label: 'ELF Parsing' });
        },
    },
    {
        id: 'macho-parser',
        name: 'Mach-O Parser',
        description: 'Parse macOS Mach-O executable headers and architecture',
        category: 'forensics',
        keywords: ['macho', 'mach-o', 'macos', 'executable', 'darwin'],
        inputs: [
            { name: 'file', type: 'file', label: 'Mach-O file', required: true, maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const parsed = parseMachOHeader(file.data);
                return `Mach-O File Analysis\n\nFile: ${file.name}\nSize: ${file.size} bytes\n\n` + JSON.stringify(parsed, null, 2);
            }, { timeoutMs: 5000, label: 'Mach-O Parsing' });
        },
    },
    {
        id: 'exif-extractor',
        name: 'EXIF Metadata Extractor',
        description: 'Extract camera, GPS, and timestamp metadata from images (JPEG, PNG, WEBP)',
        category: 'forensics',
        keywords: ['exif', 'metadata', 'image', 'photo', 'gps', 'camera'],
        inputs: [
            { name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const exif = extractBasicEXIF(file.data);
                return `EXIF Metadata\n\nFile: ${file.name}\nSize: ${file.size} bytes\n\n` + JSON.stringify(exif, null, 2);
            }, { timeoutMs: 5000, label: 'EXIF Extraction' });
        },
    },
    {
        id: 'exif-remover',
        name: 'EXIF Metadata Remover',
        description: 'Strip metadata from images for privacy (re-encodes image)',
        category: 'forensics',
        keywords: ['exif', 'metadata', 'remove', 'privacy', 'strip', 'image'],
        inputs: [
            { name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);
                const blob = new Blob([file.data], { type: file.type });
                const url = URL.createObjectURL(blob);
                return new Promise<string>((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                            URL.revokeObjectURL(url);
                            reject(new Error('Failed to create canvas context'));
                            return;
                        }
                        ctx.drawImage(img, 0, 0);
                        const cleanImageData = canvas.toDataURL('image/png');
                        URL.revokeObjectURL(url);
                        resolve(`EXIF metadata has been removed.\n\nOriginal: ${file.name} (${file.size} bytes)\nCleaned image data (Base64 PNG):\n\n${cleanImageData}`);
                    };
                    img.onerror = () => {
                        URL.revokeObjectURL(url);
                        reject(new Error('Failed to load image'));
                    };
                    img.src = url;
                });
            }, { timeoutMs: 15000, label: 'EXIF Removal' });
        },
    },
    {
        id: 'qr-reader',
        name: 'QR Code Reader',
        description: 'Scan and decode QR codes from uploaded images (uses browser BarcodeDetector API)',
        category: 'forensics',
        keywords: ['qr', 'code', 'scan', 'decode', 'reader', 'barcode'],
        inputs: [
            { name: 'file', type: 'file', label: 'Image with QR code', required: true, accept: 'image/*', maxSize: 10 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);

                // Check for BarcodeDetector API support
                if (!('BarcodeDetector' in window)) {
                    return `QR Code Reader\n\nFile: ${file.name}\n\n⚠️ Browser Compatibility Issue:\nThe BarcodeDetector API is not supported in this browser.\n\nSupported browsers:\n• Chrome 83+ (Desktop & Android)\n• Edge 83+\n• Opera 69+\n\nNot supported:\n• Firefox (use a flag: dom.barcodedetector.enabled)\n• Safari\n\nAlternative: Install the 'jsQR' npm package for cross-browser support.`;
                }

                const blob = new Blob([file.data], { type: file.type });
                const imageBitmap = await createImageBitmap(blob);

                // Use BarcodeDetector API
                const detector = new (window as unknown as { BarcodeDetector: new (options: { formats: string[] }) => { detect: (image: ImageBitmap) => Promise<Array<{ rawValue: string; format: string; boundingBox?: DOMRectReadOnly }>> } }).BarcodeDetector({ formats: ['qr_code'] });
                const barcodes = await detector.detect(imageBitmap);

                if (barcodes.length === 0) {
                    return `QR Code Reader\n\nFile: ${file.name}\n\n❌ No QR code detected in the image.\n\nTips:\n• Ensure the QR code is clearly visible\n• Try cropping the image closer to the QR code\n• Ensure good lighting and contrast`;
                }

                let result = `QR Code Reader\n\nFile: ${file.name}\n\n✅ Found ${barcodes.length} QR code(s):\n\n`;
                barcodes.forEach((barcode, idx) => {
                    result += `--- QR Code ${idx + 1} ---\n`;
                    result += `Content: ${barcode.rawValue}\n`;
                    result += `Format: ${barcode.format}\n`;
                    if (barcode.boundingBox) {
                        result += `Position: (${Math.round(barcode.boundingBox.x)}, ${Math.round(barcode.boundingBox.y)})\n`;
                        result += `Size: ${Math.round(barcode.boundingBox.width)}x${Math.round(barcode.boundingBox.height)}\n`;
                    }
                    result += '\n';
                });

                return result;
            }, { timeoutMs: 10000, label: 'QR Reading' });
        },
    },
    {
        id: 'barcode-reader',
        name: 'Barcode Reader',
        description: 'Decode barcodes (Code128, EAN, UPC, etc.) from images (uses browser BarcodeDetector API)',
        category: 'forensics',
        keywords: ['barcode', 'code128', 'ean', 'upc', 'scan', 'decode'],
        inputs: [
            { name: 'file', type: 'file', label: 'Image with barcode', required: true, accept: 'image/*', maxSize: 10 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);

                // Check for BarcodeDetector API support
                if (!('BarcodeDetector' in window)) {
                    return `Barcode Reader\n\nFile: ${file.name}\n\n⚠️ Browser Compatibility Issue:\nThe BarcodeDetector API is not supported in this browser.\n\nSupported browsers:\n• Chrome 83+ (Desktop & Android)\n• Edge 83+\n• Opera 69+\n\nNot supported:\n• Firefox (use a flag: dom.barcodedetector.enabled)\n• Safari\n\nAlternative: Install '@zxing/library' npm package for cross-browser support.`;
                }

                const blob = new Blob([file.data], { type: file.type });
                const imageBitmap = await createImageBitmap(blob);

                // Use BarcodeDetector API with multiple barcode formats
                const formats = ['code_128', 'code_39', 'code_93', 'ean_8', 'ean_13', 'upc_a', 'upc_e', 'itf', 'codabar', 'data_matrix', 'aztec', 'pdf417'];
                const detector = new (window as unknown as { BarcodeDetector: new (options: { formats: string[] }) => { detect: (image: ImageBitmap) => Promise<Array<{ rawValue: string; format: string; boundingBox?: DOMRectReadOnly }>> } }).BarcodeDetector({ formats });
                const barcodes = await detector.detect(imageBitmap);

                if (barcodes.length === 0) {
                    return `Barcode Reader\n\nFile: ${file.name}\n\n❌ No barcode detected in the image.\n\nSupported formats: Code128, Code39, Code93, EAN-8, EAN-13, UPC-A, UPC-E, ITF, Codabar, DataMatrix, Aztec, PDF417\n\nTips:\n• Ensure the barcode is clearly visible\n• Try cropping the image closer to the barcode\n• Ensure good lighting and contrast`;
                }

                let result = `Barcode Reader\n\nFile: ${file.name}\n\n✅ Found ${barcodes.length} barcode(s):\n\n`;
                barcodes.forEach((barcode, idx) => {
                    result += `--- Barcode ${idx + 1} ---\n`;
                    result += `Content: ${barcode.rawValue}\n`;
                    result += `Format: ${barcode.format}\n`;
                    if (barcode.boundingBox) {
                        result += `Position: (${Math.round(barcode.boundingBox.x)}, ${Math.round(barcode.boundingBox.y)})\n`;
                        result += `Size: ${Math.round(barcode.boundingBox.width)}x${Math.round(barcode.boundingBox.height)}\n`;
                    }
                    result += '\n';
                });

                return result;
            }, { timeoutMs: 10000, label: 'Barcode Reading' });
        },
    },
    {
        id: 'image-to-ascii',
        name: 'Image to ASCII Art',
        description: 'Convert uploaded images into ASCII art using brightness mapping',
        category: 'forensics',
        keywords: ['ascii', 'art', 'image', 'convert', 'text'],
        inputs: [
            { name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 5 * 1024 * 1024 },
            { name: 'width', type: 'number', label: 'ASCII width (chars)', defaultValue: 80, min: 20, max: 200 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);
                const targetWidth = Number(inputs.width) || 80;
                const blob = new Blob([file.data], { type: file.type });
                const url = URL.createObjectURL(blob);
                return new Promise<string>((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const aspectRatio = img.height / img.width;
                        const targetHeight = Math.floor(targetWidth * aspectRatio * 0.5);
                        canvas.width = targetWidth;
                        canvas.height = targetHeight;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                            URL.revokeObjectURL(url);
                            reject(new Error('Failed to create canvas context'));
                            return;
                        }
                        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
                        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
                        const pixels = imageData.data;
                        const asciiChars = ' .:-=+*#%@';
                        let ascii = '';
                        for (let y = 0; y < targetHeight; y++) {
                            for (let x = 0; x < targetWidth; x++) {
                                const index = (y * targetWidth + x) * 4;
                                const r = pixels[index];
                                const g = pixels[index + 1];
                                const b = pixels[index + 2];
                                const brightness = (r + g + b) / 3;
                                const charIndex = Math.floor((brightness / 255) * (asciiChars.length - 1));
                                ascii += asciiChars[charIndex];
                            }
                            ascii += '\n';
                        }
                        URL.revokeObjectURL(url);
                        resolve(`Image to ASCII Art\n\nFile: ${file.name}\nDimensions: ${img.width}x${img.height}\nASCII: ${targetWidth}x${targetHeight}\n\n${ascii}`);
                    };
                    img.onerror = () => {
                        URL.revokeObjectURL(url);
                        reject(new Error('Failed to load image'));
                    };
                    img.src = url;
                });
            }, { timeoutMs: 15000, label: 'ASCII Conversion' });
        },
    },
];
