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
        recipeCompatible: false,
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
        recipeCompatible: false,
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
        recipeCompatible: false,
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
                    { label: 'PNG Image', value: 'png' },
                    { label: 'JPEG Image', value: 'jpeg' },
                    { label: 'GIF Image', value: 'gif' },
                    { label: 'BMP Image', value: 'bmp' },
                    { label: 'WebP Image', value: 'webp' },
                    { label: 'ICO Icon', value: 'ico' },
                    { label: 'TIFF Image', value: 'tiff' },
                    { label: 'PDF Document', value: 'pdf' },
                    { label: 'ZIP Archive', value: 'zip' },
                    { label: 'RAR Archive', value: 'rar' },
                    { label: '7-Zip Archive', value: '7z' },
                    { label: 'GZIP Archive', value: 'gzip' },
                    { label: 'TAR Archive', value: 'tar' },
                    { label: 'MP3 Audio', value: 'mp3' },
                    { label: 'MP4 Video', value: 'mp4' },
                    { label: 'AVI Video', value: 'avi' },
                    { label: 'MKV Video', value: 'mkv' },
                    { label: 'WAV Audio', value: 'wav' },
                    { label: 'FLAC Audio', value: 'flac' },
                    { label: 'OGG Audio', value: 'ogg' },
                    { label: 'EXE (Windows)', value: 'exe' },
                    { label: 'ELF (Linux)', value: 'elf' },
                    { label: 'Mach-O (macOS)', value: 'macho' },
                    { label: 'Java Class', value: 'class' },
                    { label: 'SQLite Database', value: 'sqlite' },
                    { label: 'Microsoft Office (DOCX/XLSX/PPTX)', value: 'office' },
                    { label: 'Microsoft Office (DOC/XLS/PPT)', value: 'ole' },
                    { label: 'RTF Document', value: 'rtf' },
                    { label: 'XML Document', value: 'xml' },
                    { label: 'JSON (common patterns)', value: 'json' },
                    { label: 'WASM (WebAssembly)', value: 'wasm' },
                ]
            },
            { name: 'hexInput', type: 'text', label: 'Hex Input (for Identify mode)', placeholder: '89 50 4E 47 0D 0A 1A 0A' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const mode = String(inputs.mode || 'lookup');
            const fileType = String(inputs.fileType || 'png');
            const hexInput = String(inputs.hexInput || '').trim();

            // Comprehensive file signature database
            const signatures: Record<string, { hex: string; ascii: string; offset: number; ext: string[]; mime: string; description: string }> = {
                'png': { hex: '89 50 4E 47 0D 0A 1A 0A', ascii: '.PNG....', offset: 0, ext: ['.png'], mime: 'image/png', description: 'Portable Network Graphics - lossless compressed image format' },
                'jpeg': { hex: 'FF D8 FF', ascii: '...', offset: 0, ext: ['.jpg', '.jpeg', '.jpe'], mime: 'image/jpeg', description: 'JPEG image - lossy compressed photo format' },
                'gif': { hex: '47 49 46 38', ascii: 'GIF8', offset: 0, ext: ['.gif'], mime: 'image/gif', description: 'Graphics Interchange Format - supports animation' },
                'bmp': { hex: '42 4D', ascii: 'BM', offset: 0, ext: ['.bmp', '.dib'], mime: 'image/bmp', description: 'Windows Bitmap - uncompressed raster image' },
                'webp': { hex: '52 49 46 46 ?? ?? ?? ?? 57 45 42 50', ascii: 'RIFF....WEBP', offset: 0, ext: ['.webp'], mime: 'image/webp', description: 'WebP image - modern web image format by Google' },
                'ico': { hex: '00 00 01 00', ascii: '....', offset: 0, ext: ['.ico'], mime: 'image/x-icon', description: 'Windows Icon format' },
                'tiff': { hex: '49 49 2A 00 (LE) or 4D 4D 00 2A (BE)', ascii: 'II*. or MM.*', offset: 0, ext: ['.tif', '.tiff'], mime: 'image/tiff', description: 'Tagged Image File Format - high-quality images' },
                'pdf': { hex: '25 50 44 46 2D', ascii: '%PDF-', offset: 0, ext: ['.pdf'], mime: 'application/pdf', description: 'Portable Document Format by Adobe' },
                'zip': { hex: '50 4B 03 04', ascii: 'PK..', offset: 0, ext: ['.zip', '.zipx', '.jar', '.apk', '.docx', '.xlsx', '.pptx'], mime: 'application/zip', description: 'ZIP archive (also used by Office Open XML, JAR, APK)' },
                'rar': { hex: '52 61 72 21 1A 07', ascii: 'Rar!..', offset: 0, ext: ['.rar'], mime: 'application/x-rar-compressed', description: 'RAR archive - proprietary compression format' },
                '7z': { hex: '37 7A BC AF 27 1C', ascii: "7z....'", offset: 0, ext: ['.7z'], mime: 'application/x-7z-compressed', description: '7-Zip archive - high compression ratio' },
                'gzip': { hex: '1F 8B 08', ascii: '...', offset: 0, ext: ['.gz', '.gzip'], mime: 'application/gzip', description: 'GZIP compressed file' },
                'tar': { hex: '75 73 74 61 72', ascii: 'ustar', offset: 257, ext: ['.tar'], mime: 'application/x-tar', description: 'TAR archive (signature at offset 257)' },
                'mp3': { hex: '49 44 33 (ID3) or FF FB/FF FA/FF F3 (MPEG)', ascii: 'ID3 or ...', offset: 0, ext: ['.mp3'], mime: 'audio/mpeg', description: 'MPEG Audio Layer III' },
                'mp4': { hex: '?? ?? ?? ?? 66 74 79 70', ascii: '....ftyp', offset: 0, ext: ['.mp4', '.m4a', '.m4v', '.mov'], mime: 'video/mp4', description: 'MPEG-4 Part 14 multimedia container' },
                'avi': { hex: '52 49 46 46 ?? ?? ?? ?? 41 56 49 20', ascii: 'RIFF....AVI ', offset: 0, ext: ['.avi'], mime: 'video/x-msvideo', description: 'Audio Video Interleave by Microsoft' },
                'mkv': { hex: '1A 45 DF A3', ascii: '.E..', offset: 0, ext: ['.mkv', '.webm', '.mka'], mime: 'video/x-matroska', description: 'Matroska multimedia container' },
                'wav': { hex: '52 49 46 46 ?? ?? ?? ?? 57 41 56 45', ascii: 'RIFF....WAVE', offset: 0, ext: ['.wav'], mime: 'audio/wav', description: 'Waveform Audio File Format' },
                'flac': { hex: '66 4C 61 43', ascii: 'fLaC', offset: 0, ext: ['.flac'], mime: 'audio/flac', description: 'Free Lossless Audio Codec' },
                'ogg': { hex: '4F 67 67 53', ascii: 'OggS', offset: 0, ext: ['.ogg', '.oga', '.ogv'], mime: 'audio/ogg', description: 'Ogg multimedia container' },
                'exe': { hex: '4D 5A', ascii: 'MZ', offset: 0, ext: ['.exe', '.dll', '.sys', '.scr'], mime: 'application/x-msdownload', description: 'Windows Portable Executable (PE)' },
                'elf': { hex: '7F 45 4C 46', ascii: '.ELF', offset: 0, ext: ['(no extension)', '.so', '.o'], mime: 'application/x-executable', description: 'Linux/Unix Executable and Linkable Format' },
                'macho': { hex: 'FE ED FA CE (32-bit) or FE ED FA CF (64-bit) or CA FE BA BE (Universal)', ascii: '....', offset: 0, ext: ['(no extension)', '.dylib'], mime: 'application/x-mach-binary', description: 'macOS/iOS Mach-O executable' },
                'class': { hex: 'CA FE BA BE', ascii: '....', offset: 0, ext: ['.class'], mime: 'application/java-vm', description: 'Java compiled class file' },
                'sqlite': { hex: '53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00', ascii: 'SQLite format 3.', offset: 0, ext: ['.db', '.sqlite', '.sqlite3'], mime: 'application/x-sqlite3', description: 'SQLite database file' },
                'office': { hex: '50 4B 03 04', ascii: 'PK..', offset: 0, ext: ['.docx', '.xlsx', '.pptx', '.odt', '.ods'], mime: 'application/vnd.openxmlformats-officedocument', description: 'Microsoft Office Open XML (ZIP-based)' },
                'ole': { hex: 'D0 CF 11 E0 A1 B1 1A E1', ascii: '........', offset: 0, ext: ['.doc', '.xls', '.ppt', '.msg'], mime: 'application/msword', description: 'Microsoft OLE Compound Document (legacy Office)' },
                'rtf': { hex: '7B 5C 72 74 66', ascii: '{\\rtf', offset: 0, ext: ['.rtf'], mime: 'application/rtf', description: 'Rich Text Format document' },
                'xml': { hex: '3C 3F 78 6D 6C', ascii: '<?xml', offset: 0, ext: ['.xml', '.xsl', '.xslt'], mime: 'application/xml', description: 'Extensible Markup Language' },
                'json': { hex: '7B (object) or 5B (array)', ascii: '{ or [', offset: 0, ext: ['.json'], mime: 'application/json', description: 'JavaScript Object Notation (text-based, no fixed signature)' },
                'wasm': { hex: '00 61 73 6D', ascii: '.asm', offset: 0, ext: ['.wasm'], mime: 'application/wasm', description: 'WebAssembly binary format' },
            };

            if (mode === 'all') {
                let result = '📋 File Signature Reference\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
                Object.entries(signatures).forEach(([key, sig]) => {
                    result += `📁 ${key.toUpperCase()}\n`;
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
                        matches.push(`✅ ${key.toUpperCase()}\n   Signature: ${sig.hex}\n   Extensions: ${sig.ext.join(', ')}\n   ${sig.description}`);
                    }
                });

                if (matches.length === 0) {
                    return `🔍 No matching file signature found for: ${hexInput}\n\nTip: Try the first 4-16 bytes of the file header`;
                }

                return `🔍 File Signature Identification\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nInput: ${hexInput}\n\nMatches found:\n\n${matches.join('\n\n')}`;
            }

            // Default: lookup mode
            const sig = signatures[fileType];
            if (!sig) {
                return `Unknown file type: ${fileType}`;
            }

            return `📁 File Signature: ${fileType.toUpperCase()}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔢 Magic Bytes (Hex):
${sig.hex}

📝 ASCII Representation:
${sig.ascii}

📍 Offset: ${sig.offset} bytes from start

📄 File Extensions:
${sig.ext.join(', ')}

🌐 MIME Type:
${sig.mime}

ℹ️ Description:
${sig.description}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 Tip: Use "Identify from Hex" mode to detect file type from raw bytes`;
        }, { timeoutMs: 2000, label: 'File Signature Lookup' }),
    },
];
