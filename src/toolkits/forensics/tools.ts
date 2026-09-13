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
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'File to view', required: true, maxSize: 10 * 1024 * 1024 },
            { name: 'bytesPerLine', type: 'number', label: 'Bytes per line', defaultValue: 16, min: 8, max: 32, validation: { min: 8, max: 32, type: 'number' } },
            { name: 'maxLines', type: 'number', label: 'Max lines to display', defaultValue: 1000, min: 10, max: 10000, validation: { min: 10, max: 10000, type: 'number' } },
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
        recipeCompatible: false,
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
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Binary file', required: true, maxSize: 20 * 1024 * 1024 },
            { name: 'minLength', type: 'number', label: 'Minimum string length', defaultValue: 4, min: 1, max: 100, validation: { min: 1, max: 100, type: 'number' } },
            { name: 'maxStrings', type: 'number', label: 'Max strings to show', defaultValue: 1000, min: 10, max: 10000, validation: { min: 10, max: 10000, type: 'number' } },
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
        recipeCompatible: false,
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
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'File to analyze', required: true, maxSize: 10 * 1024 * 1024 },
            { name: 'chunkSize', type: 'number', label: 'Chunk size (bytes)', defaultValue: 256, min: 64, max: 4096, validation: { min: 64, max: 4096, type: 'number' } },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const chunkSize = Number(inputs.chunkSize) || 256;
                const entropyMap = calculateEntropyMap(file.data, chunkSize);

                const avgEntropy = entropyMap.reduce((sum, e) => sum + e.entropy, 0) / entropyMap.length;

                return JSON.stringify({
                    file: {
                        name: file.name,
                        size: file.size,
                        type: file.type || 'application/octet-stream'
                    },
                    analysis: {
                        chunkSize: chunkSize,
                        totalChunks: entropyMap.length,
                        averageEntropy: Number(avgEntropy.toFixed(4)),
                        isHighEntropy: avgEntropy > 7.5,
                        note: avgEntropy > 7.5 ? 'High entropy suggests compressed or encrypted data' : 'Normal entropy levels'
                    },
                    entropyMap: entropyMap.map(e => ({
                        offset: `0x${e.offset.toString(16).padStart(8, '0')}`,
                        entropy: Number(e.entropy.toFixed(4))
                    }))
                }, null, 2);
            }, { timeoutMs: 20000, label: 'Entropy Analysis' });
        },
    },
    {
        id: 'pe-parser',
        name: 'PE File Parser',
        description: 'Parse Windows Portable Executable (PE) structure and headers',
        category: 'forensics',
        keywords: ['pe', 'exe', 'dll', 'windows', 'executable', 'portable'],
        recipeCompatible: false,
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
        recipeCompatible: false,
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
        recipeCompatible: false,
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
        recipeCompatible: false,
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
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            try {
                const timeoutMs = 15000;
                // Manually handle timeout since we're bypassing wrapTool to return metadata
                const timeoutPromise = new Promise<never>((_, reject) => {
                    setTimeout(() => reject(new Error(`EXIF Removal timed out after ${timeoutMs}ms`)), timeoutMs);
                });

                const processorPromise = (async () => {
                    const file = getFile(inputs.file);
                    const blob = new Blob([file.data], { type: file.type });
                    const url = URL.createObjectURL(blob);

                    return new Promise<{ dataUrl: string; info: string }>((resolve, reject) => {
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
                            resolve({
                                dataUrl: cleanImageData,
                                info: `EXIF metadata has been removed.\nOriginal: ${file.name} (${file.size} bytes)`
                            });
                        };
                        img.onerror = () => {
                            URL.revokeObjectURL(url);
                            reject(new Error('Failed to load image. Ensure CSP allows blob: sources.'));
                        };
                        img.src = url;
                    });
                })();

                const result = await Promise.race([processorPromise, timeoutPromise]);

                return {
                    success: true,
                    output: result.dataUrl,
                    metadata: {
                        isImage: true,
                        preview: result.info
                    }
                };
            } catch (error) {
                return {
                    success: false,
                    error: error instanceof Error ? error.message : String(error),
                };
            }
        },
    },
    {
        id: 'qr-reader',
        name: 'QR Code Reader',
        description: 'Scan and decode QR codes from uploaded images (cross-browser compatible)',
        category: 'forensics',
        keywords: ['qr', 'code', 'scan', 'decode', 'reader', 'barcode'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image with QR code', required: true, accept: 'image/*', maxSize: 10 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);
                const blob = new Blob([file.data], { type: file.type });

                // Helper to get ImageData from blob
                const getImageData = async (): Promise<ImageData> => {
                    const url = URL.createObjectURL(blob);
                    return new Promise((resolve, reject) => {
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
                            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                            URL.revokeObjectURL(url);
                            resolve(imageData);
                        };
                        img.onerror = () => {
                            URL.revokeObjectURL(url);
                            reject(new Error('Failed to load image'));
                        };
                        img.src = url;
                    });
                };

                // Try native BarcodeDetector first (Chrome, Edge, Opera)
                if ('BarcodeDetector' in window) {
                    try {
                        const imageBitmap = await createImageBitmap(blob);
                        const detector = new (window as unknown as { BarcodeDetector: new (options: { formats: string[] }) => { detect: (image: ImageBitmap) => Promise<Array<{ rawValue: string; format: string; boundingBox?: DOMRectReadOnly }>> } }).BarcodeDetector({ formats: ['qr_code'] });
                        const barcodes = await detector.detect(imageBitmap);

                        if (barcodes.length > 0) {
                            let result = `${file.name}\n\nFound ${barcodes.length} QR code(s):\n\n`;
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
                        }
                    } catch {
                        // Fall through to jsQR fallback
                    }
                }

                // Fallback to jsQR for cross-browser support
                const jsQR = (await import('jsqr')).default;
                const imageData = await getImageData();
                const code = jsQR(imageData.data, imageData.width, imageData.height);

                if (!code) {
                    return `${file.name}\n\nNo QR Code Detected in the Image.\n\nTips:\n• Ensure the QR Code is Clearly Visible\n• Try Cropping the Image Closer to the QR Code\n• Ensure Good Lighting and Contrast`;
                }

                let result = `${file.name}\n\nFound QR Code:\n\n`;
                result += `Content: ${code.data}\n`;
                result += `Format: qr_code\n`;
                if (code.location) {
                    const loc = code.location;
                    const x = Math.min(loc.topLeftCorner.x, loc.topRightCorner.x, loc.bottomLeftCorner.x, loc.bottomRightCorner.x);
                    const y = Math.min(loc.topLeftCorner.y, loc.topRightCorner.y, loc.bottomLeftCorner.y, loc.bottomRightCorner.y);
                    const width = Math.max(loc.topLeftCorner.x, loc.topRightCorner.x, loc.bottomLeftCorner.x, loc.bottomRightCorner.x) - x;
                    const height = Math.max(loc.topLeftCorner.y, loc.topRightCorner.y, loc.bottomLeftCorner.y, loc.bottomRightCorner.y) - y;
                    result += `Position: (${Math.round(x)}, ${Math.round(y)})\n`;
                    result += `Size: ${Math.round(width)}x${Math.round(height)}\n`;
                }
                result += '\n';

                return result;
            }, { timeoutMs: 10000, label: 'QR Reading' });
        },
    },
    {
        id: 'barcode-reader',
        name: 'Barcode Reader',
        description: 'Decode barcodes (Code128, EAN, UPC, QR, etc.) from images (cross-browser compatible)',
        category: 'forensics',
        keywords: ['barcode', 'code128', 'ean', 'upc', 'scan', 'decode'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image with barcode', required: true, accept: 'image/*', maxSize: 10 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);
                const blob = new Blob([file.data], { type: file.type });

                // Try native BarcodeDetector first (Chrome, Edge, Opera)
                if ('BarcodeDetector' in window) {
                    try {
                        const imageBitmap = await createImageBitmap(blob);
                        const formats = ['code_128', 'code_39', 'code_93', 'ean_8', 'ean_13', 'upc_a', 'upc_e', 'itf', 'codabar', 'data_matrix', 'aztec', 'pdf417', 'qr_code'];
                        const detector = new (window as unknown as { BarcodeDetector: new (options: { formats: string[] }) => { detect: (image: ImageBitmap) => Promise<Array<{ rawValue: string; format: string; boundingBox?: DOMRectReadOnly }>> } }).BarcodeDetector({ formats });
                        const barcodes = await detector.detect(imageBitmap);

                        if (barcodes.length > 0) {
                            let result = `Barcode Reader\n\nFile: ${file.name}\n\nFound ${barcodes.length} Barcode(s):\n\n`;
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
                        }
                    } catch {
                        // Fall through to html5-qrcode fallback
                    }
                }

                // Fallback to html5-qrcode library for cross-browser support
                const { Html5Qrcode } = await import('html5-qrcode');

                try {
                    // Create a temporary hidden container element for the scanner
                    const tempContainer = document.createElement('div');
                    tempContainer.id = 'temp-qr-scanner-' + Date.now();
                    tempContainer.style.display = 'none';
                    document.body.appendChild(tempContainer);

                    try {
                        // Create scanner instance
                        const scanner = new Html5Qrcode(tempContainer.id);

                        // Create a temporary file for the scanner
                        const imageFile = new File([blob], file.name, { type: file.type || 'image/png' });

                        // Use Html5Qrcode to scan the file
                        const results = await scanner.scanFile(imageFile, false);

                        // Clean up
                        scanner.clear();
                        document.body.removeChild(tempContainer);

                        // scanFile returns a single result string
                        if (results) {
                            let result = `Barcode Reader\n\nFile: ${file.name}\n\n Found Barcode:\n\n`;
                            result += `Content: ${results}\n`;
                            result += `Format: auto-detected\n\n`;
                            return result;
                        }
                    } catch (scanError) {
                        // Clean up temp element on error
                        if (document.body.contains(tempContainer)) {
                            document.body.removeChild(tempContainer);
                        }
                        throw scanError;
                    }
                } catch {
                    // No barcode found or error during scanning
                }

                return `Barcode Reader\n\nFile: ${file.name}\n\n No Barcode Detected in the Image.\n\nSupported formats: Code128, Code39, Code93, EAN-8, EAN-13, UPC-A, UPC-E, ITF, Codabar, DataMatrix, Aztec, PDF417, QR Code\n\nTips:\n• Ensure the barcode is clearly visible\n• Try cropping the image closer to the barcode\n• Ensure good lighting and contrast`;
            }, { timeoutMs: 15000, label: 'Barcode Reading' });
        },
    },
    {
        id: 'image-to-ascii',
        name: 'Image to ASCII Art',
        description: 'Convert uploaded images into ASCII art using brightness mapping',
        category: 'forensics',
        keywords: ['ascii', 'art', 'image', 'convert', 'text'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 5 * 1024 * 1024 },
            { name: 'width', type: 'number', label: 'ASCII width (chars)', defaultValue: 80, min: 20, max: 200, validation: { min: 20, max: 200, type: 'number' } },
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
    {
        id: 'file-signature-lookup',
        name: 'File Signature Lookup',
        description: 'Look up file type magic bytes (hex signatures) or identify file type from hex input',
        category: 'forensics',
        keywords: ['magic', 'bytes', 'signature', 'hex', 'header', 'file', 'type', 'identify', 'png', 'jpeg', 'pdf', 'zip'],
        inputs: [
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'lookup', options: [
                    { label: 'Lookup by File Type', value: 'lookup' },
                    { label: 'Identify from Hex', value: 'identify' },
                    { label: 'Show All Signatures', value: 'all' },
                ]
            },
            {
                name: 'fileType', type: 'select', label: 'File Type (for Lookup mode)', defaultValue: 'png', options: [
                    // Images
                    { label: 'PNG Image', value: 'png' },
                    { label: 'JPEG Image', value: 'jpeg' },
                    { label: 'GIF Image', value: 'gif' },
                    { label: 'BMP Image', value: 'bmp' },
                    { label: 'WebP Image', value: 'webp' },
                    { label: 'ICO Icon', value: 'ico' },
                    { label: 'CUR Cursor', value: 'cur' },
                    { label: 'TIFF Image', value: 'tiff' },
                    { label: 'PSD (Photoshop)', value: 'psd' },
                    { label: 'HEIC/HEIF Image', value: 'heic' },
                    { label: 'AVIF Image', value: 'avif' },
                    // Documents
                    { label: 'PDF Document', value: 'pdf' },
                    { label: 'RTF Document', value: 'rtf' },
                    { label: 'Microsoft Office (DOCX/XLSX/PPTX)', value: 'office' },
                    { label: 'Microsoft Office (DOC/XLS/PPT)', value: 'ole' },
                    { label: 'XML Document', value: 'xml' },
                    { label: 'HTML Document', value: 'html' },
                    { label: 'JSON (common patterns)', value: 'json' },
                    // Archives
                    { label: 'ZIP Archive', value: 'zip' },
                    { label: 'RAR Archive', value: 'rar' },
                    { label: '7-Zip Archive', value: '7z' },
                    { label: 'GZIP Archive', value: 'gzip' },
                    { label: 'XZ Archive', value: 'xz' },
                    { label: 'BZIP2 Archive', value: 'bz2' },
                    { label: 'TAR Archive', value: 'tar' },
                    // Audio
                    { label: 'MP3 Audio', value: 'mp3' },
                    { label: 'WAV Audio', value: 'wav' },
                    { label: 'FLAC Audio', value: 'flac' },
                    { label: 'OGG Audio', value: 'ogg' },
                    { label: 'AAC Audio', value: 'aac' },
                    { label: 'MIDI Audio', value: 'midi' },
                    // Video
                    { label: 'MP4 Video', value: 'mp4' },
                    { label: 'MOV (QuickTime)', value: 'mov' },
                    { label: 'AVI Video', value: 'avi' },
                    { label: 'MKV Video', value: 'mkv' },
                    { label: 'WebM Video', value: 'webm' },
                    // Executables
                    { label: 'EXE (Windows)', value: 'exe' },
                    { label: 'ELF (Linux)', value: 'elf' },
                    { label: 'Mach-O (macOS)', value: 'macho' },
                    { label: 'Java Class', value: 'class' },
                    { label: 'Android DEX', value: 'dex' },
                    { label: 'WASM (WebAssembly)', value: 'wasm' },
                    // Database & Other
                    { label: 'SQLite Database', value: 'sqlite' },
                    { label: 'Flash SWF', value: 'swf' },
                    { label: 'ISO Disk Image', value: 'iso' },
                    { label: 'DMG (Apple Disk)', value: 'dmg' },
                    { label: 'EPS (PostScript)', value: 'eps' },
                    // Fonts
                    { label: 'TrueType Font', value: 'ttf' },
                    { label: 'OpenType Font', value: 'otf' },
                    { label: 'WOFF Font', value: 'woff' },
                    { label: 'WOFF2 Font', value: 'woff2' },
                    // Other
                    { label: 'Windows Shortcut (LNK)', value: 'lnk' },
                ]
            },
            { name: 'hexInput', type: 'text', label: 'Hex Input (for Identify mode)', placeholder: '89 50 4E 47 0D 0A 1A 0A' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const mode = String(inputs.mode || 'lookup');
            const fileType = String(inputs.fileType || 'png');
            const hexInput = String(inputs.hexInput || '').trim();

            // Comprehensive file signature database with extended magic bytes
            const signatures: Record<string, { hex: string; ascii: string; offset: number; ext: string[]; mime: string; description: string }> = {
                'png': {
                    hex: '89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52',
                    ascii: '.PNG........IHDR',
                    offset: 0,
                    ext: ['.png'],
                    mime: 'image/png',
                    description: 'Portable Network Graphics - lossless compressed image format. First chunk is always IHDR (image header).'
                },
                'jpeg': {
                    hex: 'FF D8 FF E0 00 10 4A 46 49 46 00 01 (JFIF) or FF D8 FF E1 ?? ?? 45 78 69 66 00 00 (EXIF)',
                    ascii: '......JFIF.. or ......Exif..',
                    offset: 0,
                    ext: ['.jpg', '.jpeg', '.jpe', '.jfif'],
                    mime: 'image/jpeg',
                    description: 'JPEG image - lossy compressed photo format. Contains JFIF or EXIF metadata header after SOI marker.'
                },
                'gif': {
                    hex: '47 49 46 38 39 61 (GIF89a) or 47 49 46 38 37 61 (GIF87a)',
                    ascii: 'GIF89a or GIF87a',
                    offset: 0,
                    ext: ['.gif'],
                    mime: 'image/gif',
                    description: 'Graphics Interchange Format - supports animation. Version 89a supports transparency and animation.'
                },
                'bmp': {
                    hex: '42 4D ?? ?? ?? ?? 00 00 00 00 ?? ?? ?? ?? 28 00 00 00',
                    ascii: 'BM..............(...',
                    offset: 0,
                    ext: ['.bmp', '.dib'],
                    mime: 'image/bmp',
                    description: 'Windows Bitmap - uncompressed raster image. Bytes 2-5 contain file size, bytes 14-17 contain DIB header size (0x28 = Windows BITMAPINFOHEADER).'
                },
                'webp': {
                    hex: '52 49 46 46 ?? ?? ?? ?? 57 45 42 50 56 50 38 (VP8/VP8L/VP8X)',
                    ascii: 'RIFF....WEBPVP8',
                    offset: 0,
                    ext: ['.webp'],
                    mime: 'image/webp',
                    description: 'WebP image - modern web image format by Google. Uses RIFF container with VP8/VP8L/VP8X chunk for lossy/lossless/extended.'
                },
                'ico': {
                    hex: '00 00 01 00 ?? 00 ?? ?? ?? ?? ?? ?? ?? ?? 16 00',
                    ascii: '................',
                    offset: 0,
                    ext: ['.ico'],
                    mime: 'image/x-icon',
                    description: 'Windows Icon format. Byte 4 contains number of images, followed by image directory entries.'
                },
                'cur': {
                    hex: '00 00 02 00 ?? 00 ?? ?? ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: '................',
                    offset: 0,
                    ext: ['.cur'],
                    mime: 'image/x-icon',
                    description: 'Windows Cursor format. Similar to ICO but with type 2 at offset 2.'
                },
                'tiff': {
                    hex: '49 49 2A 00 08 00 00 00 (LE) or 4D 4D 00 2A 00 00 00 08 (BE)',
                    ascii: 'II*..... or MM..*...',
                    offset: 0,
                    ext: ['.tif', '.tiff'],
                    mime: 'image/tiff',
                    description: 'Tagged Image File Format - high-quality images. Little-endian (II) or big-endian (MM) with IFD offset at bytes 4-7.'
                },
                'psd': {
                    hex: '38 42 50 53 00 01 00 00 00 00 00 00 00 ?? ?? ??',
                    ascii: '8BPS............',
                    offset: 0,
                    ext: ['.psd', '.psb'],
                    mime: 'image/vnd.adobe.photoshop',
                    description: 'Adobe Photoshop Document. Version 1 for PSD, version 2 for large document PSB format.'
                },
                'heic': {
                    hex: '00 00 00 ?? 66 74 79 70 68 65 69 63 (heic) or 00 00 00 ?? 66 74 79 70 6D 69 66 31 (mif1)',
                    ascii: '....ftypheic or ....ftypmif1',
                    offset: 0,
                    ext: ['.heic', '.heif'],
                    mime: 'image/heic',
                    description: 'High Efficiency Image Container - HEVC/H.265 based image format used by Apple devices.'
                },
                'avif': {
                    hex: '00 00 00 ?? 66 74 79 70 61 76 69 66 00 00 00 00',
                    ascii: '....ftypavif....',
                    offset: 0,
                    ext: ['.avif'],
                    mime: 'image/avif',
                    description: 'AV1 Image File Format - next-gen image format with excellent compression.'
                },
                'pdf': {
                    hex: '25 50 44 46 2D 31 2E ?? 0D 0A 25 ?? ?? ?? ??',
                    ascii: '%PDF-1.x..%....',
                    offset: 0,
                    ext: ['.pdf'],
                    mime: 'application/pdf',
                    description: 'Portable Document Format by Adobe. Version number at byte 7 (e.g., 31-37 for 1.0-1.7, 32 2E 30 for 2.0).'
                },
                'zip': {
                    hex: '50 4B 03 04 14 00 ?? ?? 08 00 ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'PK..................',
                    offset: 0,
                    ext: ['.zip', '.zipx', '.jar', '.apk', '.docx', '.xlsx', '.pptx', '.epub', '.xpi'],
                    mime: 'application/zip',
                    description: 'ZIP archive. Bytes 4-5 contain version needed, byte 8 contains compression method (08 = Deflate).'
                },
                'rar': {
                    hex: '52 61 72 21 1A 07 01 00 (v5.0+) or 52 61 72 21 1A 07 00 (v4.x)',
                    ascii: 'Rar!....',
                    offset: 0,
                    ext: ['.rar'],
                    mime: 'application/x-rar-compressed',
                    description: 'RAR archive - proprietary compression format. Version 5+ uses 01 00 suffix, version 4.x uses 00 suffix.'
                },
                '7z': {
                    hex: '37 7A BC AF 27 1C 00 04 ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: "7z..'...................",
                    offset: 0,
                    ext: ['.7z'],
                    mime: 'application/x-7z-compressed',
                    description: '7-Zip archive - high compression ratio. Bytes 6-7 contain format version, followed by CRC and header info.'
                },
                'gzip': {
                    hex: '1F 8B 08 ?? ?? ?? ?? ?? ?? ?? (+ filename if flag set)',
                    ascii: '..........',
                    offset: 0,
                    ext: ['.gz', '.gzip', '.tgz'],
                    mime: 'application/gzip',
                    description: 'GZIP compressed file. Byte 3 contains flags (bit 3 = original filename present), byte 9 contains OS.'
                },
                'xz': {
                    hex: 'FD 37 7A 58 5A 00 00 01 69 22 DE 36',
                    ascii: '.7zXZ.....".6',
                    offset: 0,
                    ext: ['.xz', '.txz'],
                    mime: 'application/x-xz',
                    description: 'XZ compressed file - LZMA2 compression with high ratio. Contains stream header with flags and CRC.'
                },
                'bz2': {
                    hex: '42 5A 68 ?? 31 41 59 26 53 59',
                    ascii: 'BZh.1AY&SY',
                    offset: 0,
                    ext: ['.bz2', '.tbz2'],
                    mime: 'application/x-bzip2',
                    description: 'BZIP2 compressed file. Byte 3 contains block size (31-39 = 100k-900k blocks).'
                },
                'tar': {
                    hex: '75 73 74 61 72 00 30 30 (POSIX) or 75 73 74 61 72 20 20 00 (GNU)',
                    ascii: 'ustar.00 or ustar  .',
                    offset: 257,
                    ext: ['.tar'],
                    mime: 'application/x-tar',
                    description: 'TAR archive (signature at offset 257). POSIX format uses "ustar\\0030" and GNU format uses "ustar  \\0".'
                },
                'mp3': {
                    hex: '49 44 33 ?? ?? ?? ?? ?? ?? ?? (ID3v2) or FF FB ?? ?? (MPEG) or FF FA ?? ?? or FF F3 ?? ??',
                    ascii: 'ID3....... or ....',
                    offset: 0,
                    ext: ['.mp3'],
                    mime: 'audio/mpeg',
                    description: 'MPEG Audio Layer III. ID3v2 tag starts with "ID3" + version + flags + size. Raw MPEG starts with sync word FF Fx.'
                },
                'mp4': {
                    hex: '00 00 00 ?? 66 74 79 70 69 73 6F 6D (isom) or 66 74 79 70 6D 70 34 ?? (mp4x)',
                    ascii: '....ftypisom or ftypmp4x',
                    offset: 0,
                    ext: ['.mp4', '.m4a', '.m4v', '.m4p', '.m4b', '.m4r'],
                    mime: 'video/mp4',
                    description: 'MPEG-4 Part 14 multimedia container. ftyp box contains brand (isom, mp41, mp42, M4A, etc.).'
                },
                'mov': {
                    hex: '00 00 00 ?? 66 74 79 70 71 74 20 20 (qt  ) or 6D 6F 6F 76 (moov atom)',
                    ascii: '....ftypqt   or moov',
                    offset: 0,
                    ext: ['.mov', '.qt'],
                    mime: 'video/quicktime',
                    description: 'Apple QuickTime Movie. Uses "qt  " brand in ftyp or begins with moov atom for legacy files.'
                },
                'avi': {
                    hex: '52 49 46 46 ?? ?? ?? ?? 41 56 49 20 4C 49 53 54',
                    ascii: 'RIFF....AVI LIST',
                    offset: 0,
                    ext: ['.avi'],
                    mime: 'video/x-msvideo',
                    description: 'Audio Video Interleave by Microsoft. RIFF container with AVI form type followed by LIST chunk.'
                },
                'mkv': {
                    hex: '1A 45 DF A3 93 42 82 88 6D 61 74 72 6F 73 6B 61',
                    ascii: '.E...B..matroska',
                    offset: 0,
                    ext: ['.mkv', '.mka', '.mks'],
                    mime: 'video/x-matroska',
                    description: 'Matroska multimedia container. EBML header followed by DocType "matroska" or "webm".'
                },
                'webm': {
                    hex: '1A 45 DF A3 93 42 82 84 77 65 62 6D',
                    ascii: '.E...B..webm',
                    offset: 0,
                    ext: ['.webm'],
                    mime: 'video/webm',
                    description: 'WebM multimedia container - open, royalty-free format. EBML with DocType "webm".'
                },
                'wav': {
                    hex: '52 49 46 46 ?? ?? ?? ?? 57 41 56 45 66 6D 74 20',
                    ascii: 'RIFF....WAVEfmt ',
                    offset: 0,
                    ext: ['.wav', '.wave'],
                    mime: 'audio/wav',
                    description: 'Waveform Audio File Format. RIFF container with WAVE form type and fmt chunk for format info.'
                },
                'flac': {
                    hex: '66 4C 61 43 00 00 00 22 ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'fLaC..."........',
                    offset: 0,
                    ext: ['.flac'],
                    mime: 'audio/flac',
                    description: 'Free Lossless Audio Codec. Stream marker followed by STREAMINFO metadata block (type 0, length 34 bytes).'
                },
                'ogg': {
                    hex: '4F 67 67 53 00 02 00 00 00 00 00 00 00 00 ?? ??',
                    ascii: 'OggS............',
                    offset: 0,
                    ext: ['.ogg', '.oga', '.ogv', '.ogx', '.spx', '.opus'],
                    mime: 'audio/ogg',
                    description: 'Ogg multimedia container. Capture pattern "OggS" + version + flags + granule position + stream serial.'
                },
                'aac': {
                    hex: 'FF F1 ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? (ADTS) or FF F9 ?? ??',
                    ascii: '............',
                    offset: 0,
                    ext: ['.aac', '.adts'],
                    mime: 'audio/aac',
                    description: 'Advanced Audio Coding. ADTS frame header with sync word FF F1 (MPEG-4) or FF F9 (MPEG-2).'
                },
                'midi': {
                    hex: '4D 54 68 64 00 00 00 06 ?? ?? ?? ?? ?? ??',
                    ascii: 'MThd..........',
                    offset: 0,
                    ext: ['.mid', '.midi'],
                    mime: 'audio/midi',
                    description: 'MIDI Musical Instrument Digital Interface. Header chunk "MThd" + length (6) + format + tracks + division.'
                },
                'exe': {
                    hex: '4D 5A 90 00 03 00 00 00 04 00 00 00 FF FF 00 00',
                    ascii: 'MZ..............',
                    offset: 0,
                    ext: ['.exe', '.dll', '.sys', '.scr', '.ocx', '.drv'],
                    mime: 'application/x-msdownload',
                    description: 'Windows Portable Executable (PE). MZ DOS header with bytes used on last page, pages in file, relocations.'
                },
                'elf': {
                    hex: '7F 45 4C 46 02 01 01 00 00 00 00 00 00 00 00 00',
                    ascii: '.ELF............',
                    offset: 0,
                    ext: ['(no extension)', '.so', '.o', '.ko'],
                    mime: 'application/x-executable',
                    description: 'Linux/Unix ELF. Bytes: class (01=32-bit, 02=64-bit), data (01=LE, 02=BE), version, OS/ABI, padding.'
                },
                'macho': {
                    hex: 'FE ED FA CE ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? (32-bit) or FE ED FA CF ?? ?? ?? ?? ?? ?? ?? ?? (64-bit) or CA FE BA BE 00 00 00 02 (Universal)',
                    ascii: '................ or ........',
                    offset: 0,
                    ext: ['(no extension)', '.dylib', '.bundle', '.app'],
                    mime: 'application/x-mach-binary',
                    description: 'macOS/iOS Mach-O executable. Magic + CPU type + subtype + file type + ncmds + sizeofcmds + flags.'
                },
                'class': {
                    hex: 'CA FE BA BE 00 00 00 ?? 00 ?? ?? ??',
                    ascii: '............',
                    offset: 0,
                    ext: ['.class'],
                    mime: 'application/java-vm',
                    description: 'Java compiled class file. Magic + minor version + major version (52=Java 8, 55=Java 11, 61=Java 17).'
                },
                'dex': {
                    hex: '64 65 78 0A 30 33 35 00 ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'dex.035.........',
                    offset: 0,
                    ext: ['.dex'],
                    mime: 'application/vnd.android.dex',
                    description: 'Android Dalvik Executable. Magic "dex\\n" + version ("035\\0" for Android 7+) + checksum + SHA1.'
                },
                'sqlite': {
                    hex: '53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00 ?? ?? ?? ??',
                    ascii: 'SQLite format 3.....',
                    offset: 0,
                    ext: ['.db', '.sqlite', '.sqlite3', '.db3'],
                    mime: 'application/x-sqlite3',
                    description: 'SQLite database file. Header string + page size (bytes 16-17) + file format versions.'
                },
                'office': {
                    hex: '50 4B 03 04 14 00 06 00 08 00 ?? ?? ?? ?? ?? ??',
                    ascii: 'PK..............',
                    offset: 0,
                    ext: ['.docx', '.xlsx', '.pptx', '.odt', '.ods', '.odp'],
                    mime: 'application/vnd.openxmlformats-officedocument',
                    description: 'Microsoft Office Open XML (ZIP-based). Standard ZIP with specific internal structure ([Content_Types].xml).'
                },
                'ole': {
                    hex: 'D0 CF 11 E0 A1 B1 1A E1 00 00 00 00 00 00 00 00',
                    ascii: '................',
                    offset: 0,
                    ext: ['.doc', '.xls', '.ppt', '.msg', '.msi', '.vsd'],
                    mime: 'application/msword',
                    description: 'Microsoft OLE Compound Document (legacy Office). Signature + CLSID + minor version + major version (3 or 4).'
                },
                'rtf': {
                    hex: '7B 5C 72 74 66 31 5C ?? ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: '{\\rtf1\\........',
                    offset: 0,
                    ext: ['.rtf'],
                    mime: 'application/rtf',
                    description: 'Rich Text Format document. Starts with "{\\rtf1" followed by character set (\\ansi, \\mac, \\pc, \\pca).'
                },
                'xml': {
                    hex: '3C 3F 78 6D 6C 20 76 65 72 73 69 6F 6E 3D 22 31',
                    ascii: '<?xml version="1',
                    offset: 0,
                    ext: ['.xml', '.xsl', '.xslt', '.xsd', '.svg', '.rss', '.atom'],
                    mime: 'application/xml',
                    description: 'Extensible Markup Language. Prolog with version and optional encoding declaration.'
                },
                'html': {
                    hex: '3C 21 44 4F 43 54 59 50 45 20 68 74 6D 6C (DOCTYPE) or 3C 68 74 6D 6C (<html)',
                    ascii: '<!DOCTYPE html or <html',
                    offset: 0,
                    ext: ['.html', '.htm', '.xhtml'],
                    mime: 'text/html',
                    description: 'HyperText Markup Language. Typically starts with DOCTYPE declaration or html element.'
                },
                'json': {
                    hex: '7B 22 ?? ?? (object) or 5B 7B ?? ?? (array) or 5B 22 ?? ?? (string array)',
                    ascii: '{" or [{ or ["',
                    offset: 0,
                    ext: ['.json', '.geojson'],
                    mime: 'application/json',
                    description: 'JavaScript Object Notation (text-based). Objects start with {, arrays with [. No fixed binary signature.'
                },
                'wasm': {
                    hex: '00 61 73 6D 01 00 00 00 ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: '.asm............',
                    offset: 0,
                    ext: ['.wasm'],
                    mime: 'application/wasm',
                    description: 'WebAssembly binary format. Magic "\\0asm" + version (01 00 00 00) + sections (type, import, function, etc.).'
                },
                'swf': {
                    hex: '46 57 53 ?? ?? ?? ?? ?? ?? ?? (uncompressed) or 43 57 53 ?? ?? ?? ?? ?? 78 (zlib) or 5A 57 53 (LZMA)',
                    ascii: 'FWS... or CWS... or ZWS',
                    offset: 0,
                    ext: ['.swf'],
                    mime: 'application/x-shockwave-flash',
                    description: 'Adobe Flash SWF. FWS = uncompressed, CWS = zlib compressed (v6+), ZWS = LZMA compressed (v13+).'
                },
                'iso': {
                    hex: '43 44 30 30 31 01 00 (at offset 32769) or 43 44 30 30 31 (at offset 34817)',
                    ascii: 'CD001..',
                    offset: 32769,
                    ext: ['.iso'],
                    mime: 'application/x-iso9660-image',
                    description: 'ISO 9660 CD/DVD image. Volume descriptor "CD001" at sector 16 (offset 32768) for standard or Joliet.'
                },
                'dmg': {
                    hex: '78 01 73 0D 62 62 60 ?? ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'x.s.bb`.........',
                    offset: 0,
                    ext: ['.dmg'],
                    mime: 'application/x-apple-diskimage',
                    description: 'Apple Disk Image. zlib compressed with specific plist trailer containing koly block.'
                },
                'eps': {
                    hex: '25 21 50 53 2D 41 64 6F 62 65 2D ?? ?? ?? ?? ??',
                    ascii: '%!PS-Adobe-....',
                    offset: 0,
                    ext: ['.eps', '.epsf', '.epsi'],
                    mime: 'application/postscript',
                    description: 'Encapsulated PostScript. Starts with "%!PS-Adobe-" followed by version and EPSF specification.'
                },
                'ttf': {
                    hex: '00 01 00 00 00 ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: '................',
                    offset: 0,
                    ext: ['.ttf'],
                    mime: 'font/ttf',
                    description: 'TrueType Font. Scalar type (00 01 00 00) + number of tables + search range + entry selector + range shift.'
                },
                'otf': {
                    hex: '4F 54 54 4F 00 ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'OTTO............',
                    offset: 0,
                    ext: ['.otf'],
                    mime: 'font/otf',
                    description: 'OpenType Font with PostScript outlines. OTTO tag + number of tables + table directory.'
                },
                'woff': {
                    hex: '77 4F 46 46 00 01 00 00 ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'wOFF............',
                    offset: 0,
                    ext: ['.woff'],
                    mime: 'font/woff',
                    description: 'Web Open Font Format 1.0. Signature + flavor (sfnt version) + length + reserved + total size.'
                },
                'woff2': {
                    hex: '77 4F 46 32 00 01 00 00 ?? ?? ?? ?? ?? ?? ?? ??',
                    ascii: 'wOF2............',
                    offset: 0,
                    ext: ['.woff2'],
                    mime: 'font/woff2',
                    description: 'Web Open Font Format 2.0. Uses Brotli compression for smaller file sizes than WOFF 1.0.'
                },
                'lnk': {
                    hex: '4C 00 00 00 01 14 02 00 00 00 00 00 C0 00 00 00 00 00 00 46',
                    ascii: 'L..................F',
                    offset: 0,
                    ext: ['.lnk'],
                    mime: 'application/x-ms-shortcut',
                    description: 'Windows Shell Link (shortcut). Header size (0x4C) + CLSID for shell link + flags.'
                },
            };

            if (mode === 'all') {
                let result = 'File Signature Reference\n\n';
                Object.entries(signatures).forEach(([key, sig]) => {
                    result += `  ${key.toUpperCase()}\n`;
                    result += `   Hex: ${sig.hex}\n`;
                    result += `   ASCII: ${sig.ascii}\n`;
                    result += `   Offset: ${sig.offset}\n`;
                    result += `   Extensions: ${sig.ext.join(', ')}\n`;
                    result += `   MIME: ${sig.mime}\n`;
                    result += `   ${sig.description}\n\n`;
                });
                return result;
            }

            if (mode === 'identify') {
                if (!hexInput) {
                    return 'Please enter hex bytes to identify (e.g., "89 50 4E 47" or "89504E47")';
                }

                // Normalize hex input
                const normalized = hexInput.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
                if (normalized.length < 2) {
                    return 'Please enter at least 2 hex characters';
                }

                const matches: string[] = [];
                Object.entries(signatures).forEach(([key, sig]) => {
                    // Extract just the hex values from the signature (removing wildcards and annotations)
                    const sigHex = sig.hex.replace(/[^0-9A-Fa-f\s]/g, '').replace(/\s+/g, '').toUpperCase();
                    if (sigHex && normalized.startsWith(sigHex.slice(0, normalized.length))) {
                        matches.push(`  ${key.toUpperCase()}\n   Signature: ${sig.hex}\n   Extensions: ${sig.ext.join(', ')}\n   ${sig.description}`);
                    }
                });

                if (matches.length === 0) {
                    return `No matching file signature found for: ${hexInput}\n\nTip: Try the first 4-16 bytes of the file header`;
                }

                return `File Signature Identification\n\nInput: ${hexInput}\n\nMatches found:\n\n${matches.join('\n\n')}`;
            }

            // Default: lookup mode
            const sig = signatures[fileType];
            if (!sig) {
                return `Unknown file type: ${fileType}`;
            }

            return `File Signature: ${fileType.toUpperCase()}

Magic Bytes (Hex):
${sig.hex}

ASCII Representation:
${sig.ascii}

Offset: ${sig.offset} bytes from start

File Extensions:
${sig.ext.join(', ')}

MIME Type:
${sig.mime}

Description:
${sig.description}


💡 Tip: Use "Identify from Hex" mode to detect file type from raw bytes`;
        }, { timeoutMs: 2000, label: 'File Signature Lookup' }),
    },
];
