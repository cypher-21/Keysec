/**
 * Forensics Toolkit - Tool definitions
 * Hex viewer, magic bytes, strings extractor, file hash, entropy, PE/ELF/Mach-O parsers, EXIF tools
 * 
 * Migrated from lib/tools-forensics.ts
 */

import { Tool } from '@/core/types';
import { N, S, wrapTool } from '@/core/helpers';
import { artifactResult, imageResult, reportResult } from '@/core/presentation';
import {
    FileInfo,
    parseHexBytes,
    detectFileType,
    scanStrings,
    type StringEncoding,
    calculateEntropy,
    calculateEntropyMap,
    extractEXIF,
    parsePEHeader,
    parseELFHeader,
    parseMachOHeader,
    analyzeLog,
    LOG_PATTERNS,
    generateYARARule,
} from './utils';
import { convertImageFormat, imageFilename, loadImage, extractColors, getImageInfo, formatBytes } from '@/toolkits/image/utils';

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

const asImageFile = (file: FileInfo) => new File([file.data], file.name, { type: file.type || 'image/png' });

interface ScanMatch { rawValue: string; format: string; boundingBox?: DOMRectReadOnly }

async function scanNative(image: HTMLImageElement, formats: string[]): Promise<ScanMatch[]> {
    const constructor = (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => {
        detect: (image: HTMLImageElement) => Promise<ScanMatch[]>;
    } }).BarcodeDetector;
    if (!constructor) return [];
    try {
        return await new constructor({ formats }).detect(image);
    } catch {
        return [];
    }
}

function scanResult(title: string, matches: ScanMatch[]) {
    const details = matches.map(({ rawValue, format, boundingBox }) => ({
        content: rawValue, format,
        ...(boundingBox && { position: [boundingBox.x, boundingBox.y], size: [boundingBox.width, boundingBox.height] }),
    }));
    const first = details[0];
    return artifactResult(details.length === 1 ? first.content : JSON.stringify(details, null, 2), title, {
        'Codes found': matches.length,
        Formats: [...new Set(matches.map(match => match.format))].join(', '),
        ...(details.length === 1 && first.position && first.size && {
            Position: first.position.map(Math.round).join(', '),
            Size: first.size.map(Math.round).join(' × '),
        }),
    });
}

export const forensicsTools: Tool[] = [
    {
        execution: 'worker',
        id: 'hex-editor',
        name: 'Hex Editor & Viewer',
        description: 'View, search, edit, and export binary files',
        category: 'forensics',
        keywords: ['hex', 'editor', 'viewer', 'binary', 'byte', 'inspector', 'patch', 'search', 'forensics'],
        recipeCompatible: false,
        customComponent: 'hex-editor',
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
    },
    {
        execution: 'worker',
        id: 'magic-bytes-detector',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'Magic Bytes Detector',
        description: 'Identify file type by checking magic byte signatures',
        category: 'forensics',
        keywords: ['magic', 'bytes', 'file', 'type', 'signature', 'forensics'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'File to analyze', required: true, maxSize: 50 * 1024 * 1024 },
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
        execution: 'worker',
        id: 'strings-extractor',
        name: 'Strings Extractor',
        description: 'Extract printable ASCII characters stored as ASCII, UTF-16LE, or UTF-16BE',
        category: 'forensics',
        keywords: ['strings', 'extract', 'ascii', 'text', 'binary', 'forensics'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Binary file', required: true, maxSize: 20 * 1024 * 1024 },
            { name: 'minLength', type: 'number', label: 'Minimum string length', defaultValue: 4, min: 1, max: 100, validation: { min: 1, max: 100, type: 'number' } },
            { name: 'encoding', type: 'select', label: 'Encoding', defaultValue: 'ascii', options: [
                { label: 'ASCII', value: 'ascii' },
                { label: 'UTF-16 little-endian (ASCII range)', value: 'utf-16le' },
                { label: 'UTF-16 big-endian (ASCII range)', value: 'utf-16be' },
            ] },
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
                const minLength = N(inputs.minLength, 4);
                const limit = N(inputs.maxStrings, 1000);
                const delimiter = S(inputs.outputDelimiter, '\n');
                const encoding = S(inputs.encoding, 'ascii') as StringEncoding;
                const { strings, total } = scanStrings(file.data, minLength, limit, encoding);
                return artifactResult(strings.map(entry => entry.value).join(delimiter), 'Extracted strings', {
                    File: file.name, Matches: total, Included: strings.length, 'Minimum length': minLength,
                });
            }, { timeoutMs: 15000, label: 'String Extraction' });
        },
    },
    {
        execution: 'worker',
        id: 'file-hash-calculator',
        outputFormat: 'code', outputLanguage: 'json',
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
                const file = inputs.file;
                if (!(file instanceof File)) throw new Error('Select a file to hash.');
                const { createMD5, createSHA1, createSHA256, createSHA512 } = await import('hash-wasm');
                const algorithms = await Promise.all([createMD5(), createSHA1(), createSHA256(), createSHA512()]);
                for (const algorithm of algorithms) algorithm.init();
                const chunkSize = 1024 * 1024;
                for (let offset = 0; offset < file.size; offset += chunkSize) {
                    const chunk = new Uint8Array(await file.slice(offset, offset + chunkSize).arrayBuffer());
                    for (const algorithm of algorithms) algorithm.update(chunk);
                }
                const names = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'];
                return JSON.stringify({
                    fileName: file.name,
                    fileSize: file.size,
                    hashes: Object.fromEntries(algorithms.map((algorithm, i) => [names[i], algorithm.digest()])),
                }, null, 2);
            }, { timeoutMs: 30000, label: 'File Hashing' });
        },
    },
    {
        execution: 'worker',
        id: 'entropy-visualizer',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'File Entropy by Chunk',
        description: 'Measure Shannon entropy across file chunks and the whole file',
        category: 'forensics',
        heavy: true,
        keywords: ['entropy', 'heatmap', 'compression', 'encryption', 'analysis'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'File to analyze', required: true, maxSize: 10 * 1024 * 1024 },
            { name: 'chunkSize', type: 'number', label: 'Chunk size (bytes)', defaultValue: 256, min: 64, max: 4096, validation: { min: 64, max: 4096, type: 'number' } },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const chunkSize = N(inputs.chunkSize, 256);
                const entropyMap = calculateEntropyMap(file.data, chunkSize);

                const avgEntropy = file.data.byteLength
                    ? entropyMap.reduce((sum, entry) => sum + entry.entropy * entry.length, 0) / file.data.byteLength
                    : 0;

                return JSON.stringify({
                    file: {
                        name: file.name,
                        size: file.size,
                        type: file.type || 'application/octet-stream'
                    },
                    analysis: {
                        chunkSize: chunkSize,
                        totalChunks: entropyMap.length,
                        weightedChunkEntropy: Number(avgEntropy.toFixed(4)),
                        wholeFileEntropy: Number(calculateEntropy(new Uint8Array(file.data)).toFixed(4))
                    },
                    entropyMap: entropyMap.map(e => ({
                        offset: `0x${e.offset.toString(16).padStart(8, '0')}`,
                        bytes: e.length,
                        entropy: Number(e.entropy.toFixed(4))
                    }))
                }, null, 2);
            }, { timeoutMs: 20000, label: 'Entropy Analysis' });
        },
    },
    {
        execution: 'worker',
        id: 'pe-parser',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'PE File Parser',
        description: 'Parse Windows Portable Executable (PE) structure and headers',
        category: 'forensics',
        keywords: ['pe', 'exe', 'dll', 'windows', 'executable', 'portable'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'PE file (.exe, .dll)', required: true, accept: '.exe,.dll', maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const parsed = parsePEHeader(file.data);
                return artifactResult(JSON.stringify(parsed, null, 2), 'PE File Analysis', { Size: `${file.size} bytes` });
            }, { timeoutMs: 5000, label: 'PE Parsing' });
        },
    },
    {
        execution: 'worker',
        id: 'elf-parser',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'ELF File Parser',
        description: 'Parse Linux ELF (Executable and Linkable Format) headers',
        category: 'forensics',
        keywords: ['elf', 'linux', 'executable', 'binary', 'unix'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'ELF file', required: true, maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const parsed = parseELFHeader(file.data);
                return artifactResult(JSON.stringify(parsed, null, 2), 'ELF File Analysis', { Size: `${file.size} bytes` });
            }, { timeoutMs: 5000, label: 'ELF Parsing' });
        },
    },
    {
        execution: 'worker',
        id: 'macho-parser',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'Mach-O Parser',
        description: 'Parse macOS Mach-O executable headers and architecture',
        category: 'forensics',
        keywords: ['macho', 'mach-o', 'macos', 'executable', 'darwin'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Mach-O file', required: true, maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const file = getFile(inputs.file);
                const parsed = parseMachOHeader(file.data);
                return artifactResult(JSON.stringify(parsed, null, 2), 'Mach-O File Analysis', { Size: `${file.size} bytes` });
            }, { timeoutMs: 5000, label: 'Mach-O Parsing' });
        },
    },
    {
        execution: 'worker',
        id: 'exif-extractor',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'EXIF Metadata Extractor',
        description: 'Extract camera, GPS, and timestamp metadata from images (JPEG, PNG, WEBP)',
        category: 'forensics',
        keywords: ['exif', 'metadata', 'image', 'photo', 'gps', 'camera'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = getFile(inputs.file);
                const result = await extractEXIF(file.data);
                const fields: Record<string, string | number> = {
                    Format: result.fileType,
                    'EXIF tags': Object.keys(result.exif).length,
                };
                const model = result.exif.Model?.description;
                const captured = result.exif.DateTimeOriginal?.description;
                if (model) fields.Camera = model;
                if (captured) fields.Captured = captured;
                if (result.gps?.Latitude !== undefined && result.gps.Longitude !== undefined) {
                    fields.Coordinates = `${result.gps.Latitude}, ${result.gps.Longitude}`;
                }
                for (const [tag, value] of Object.entries(result.exif)) {
                    if (tag !== 'Model' && tag !== 'DateTimeOriginal' && value && 'description' in value) {
                        fields[tag] = String(value.description);
                    }
                }
                return { ...reportResult('EXIF metadata', fields), output: JSON.stringify(result, null, 2) };
            }, { timeoutMs: 5000, label: 'EXIF Extraction' });
        },
    },
    {
        execution: 'main',
        id: 'exif-remover',
        name: 'EXIF Metadata Remover',
        description: 'Strip metadata from images for privacy (re-encodes image)',
        category: 'forensics',
        keywords: ['exif', 'metadata', 'remove', 'privacy', 'strip', 'image'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = asImageFile(getFile(inputs.file));
            const result = await convertImageFormat(file, 'png');
            return imageResult({
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, 'png', '_no-metadata'),
                Dimensions: `${result.width} × ${result.height}`,
                'PNG bytes': result.size,
                Result: 'Re-encoded pixels without source metadata',
            });
        }, { timeoutMs: 15000, label: 'EXIF Removal' }),
    },
    {
        execution: 'main',
        id: 'qr-reader',
        name: 'QR Code Reader',
        description: 'Scan and decode QR codes from uploaded images (cross-browser compatible)',
        category: 'forensics',
        keywords: ['qr', 'code', 'scan', 'decode', 'reader', 'barcode'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Image with QR code', required: true, accept: 'image/*', maxSize: 10 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const image = await loadImage(asImageFile(getFile(inputs.file)));
                const native = await scanNative(image, ['qr_code']);
                if (native.length) return scanResult('QR code', native);

                const canvas = document.createElement('canvas');
                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;
                const context = canvas.getContext('2d');
                if (!context) throw new Error('Canvas rendering is unavailable');
                context.drawImage(image, 0, 0);
                const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
                const jsQR = (await import('jsqr')).default;
                const code = jsQR(imageData.data, imageData.width, imageData.height);

                if (!code) return reportResult('No QR code found', { Tip: 'Try a sharper image or crop closer to the code.' });
                const corners = Object.entries(code.location).filter(([name]) => name.endsWith('Corner')).map(([, point]) => point);
                const xs = corners.map(point => point.x);
                const ys = corners.map(point => point.y);
                const x = Math.min(...xs);
                const y = Math.min(...ys);
                return scanResult('QR code', [{
                    rawValue: code.data, format: 'qr_code',
                    boundingBox: new DOMRectReadOnly(x, y, Math.max(...xs) - x, Math.max(...ys) - y),
                }]);
            }, { timeoutMs: 10000, label: 'QR Reading' });
        },
    },
    {
        execution: 'main',
        id: 'barcode-reader',
        name: 'Barcode Reader',
        description: 'Decode barcodes (Code128, EAN, UPC, QR, etc.) from images (cross-browser compatible)',
        category: 'forensics',
        keywords: ['barcode', 'code128', 'ean', 'upc', 'scan', 'decode'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Image with barcode', required: true, accept: 'image/*', maxSize: 10 * 1024 * 1024 },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const file = asImageFile(getFile(inputs.file));
                const image = await loadImage(file);
                const formats = ['code_128', 'code_39', 'code_93', 'ean_8', 'ean_13', 'upc_a', 'upc_e', 'itf', 'codabar', 'data_matrix', 'aztec', 'pdf417', 'qr_code'];
                const native = await scanNative(image, formats);
                if (native.length) return scanResult('Barcode', native);

                const { Html5Qrcode } = await import('html5-qrcode');
                const container = document.createElement('div');
                container.id = 'barcode-scan-' + crypto.randomUUID();
                container.hidden = true;
                document.body.appendChild(container);
                try {
                    const scanner = new Html5Qrcode(container.id);
                    try {
                        const result = await scanner.scanFileV2(file, false);
                        return scanResult('Barcode', [{
                            rawValue: result.decodedText,
                            format: result.result.format?.formatName ?? 'Auto-detected',
                        }]);
                    } catch {
                        // The fallback scanner reports missing barcodes by rejection.
                    } finally {
                        scanner.clear();
                    }
                } finally {
                    container.remove();
                }
                return reportResult('No barcode found', { Tip: 'Try a sharper image or crop closer to the code.' });
            }, { timeoutMs: 15000, label: 'Barcode Reading' });
        },
    },
    {
        execution: 'main',
        id: 'image-to-ascii',
        name: 'Image to ASCII Art',
        description: 'Convert uploaded images into ASCII art using brightness mapping',
        category: 'forensics',
        keywords: ['ascii', 'art', 'image', 'convert', 'text'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer', name: 'file', type: 'file', label: 'Image file', required: true, accept: 'image/*', maxSize: 5 * 1024 * 1024 },
            { name: 'width', type: 'number', label: 'ASCII width (chars)', defaultValue: 80, min: 20, max: 200, validation: { min: 20, max: 200, type: 'number' } },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const width = N(inputs.width, 80);
                if (!Number.isInteger(width)) throw new Error('ASCII width must be a whole number');
                const image = await loadImage(asImageFile(getFile(inputs.file)));
                const height = Math.max(1, Math.floor(width * image.naturalHeight / image.naturalWidth * 0.5));
                if (width * height > 1_000_000) throw new Error('Image proportions would produce more than one million characters');
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const context = canvas.getContext('2d');
                if (!context) throw new Error('Canvas rendering is unavailable');
                context.drawImage(image, 0, 0, width, height);
                const { data } = context.getImageData(0, 0, width, height);
                const shades = ' .:-=+*#%@';
                const rows: string[] = [];
                for (let y = 0; y < height; y++) {
                    let row = '';
                    for (let x = 0; x < width; x++) {
                        const index = (y * width + x) * 4;
                        const brightness = (data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114) * data[index + 3] / 255;
                        row += shades[Math.floor(brightness / 255 * (shades.length - 1))];
                    }
                    rows.push(row);
                }
                return artifactResult(rows.join('\n') + '\n', 'ASCII art', {
                    'Image dimensions': `${image.naturalWidth} × ${image.naturalHeight}`,
                    'Art dimensions': `${width} × ${height}`,
                });
            }, { timeoutMs: 15000, label: 'ASCII Conversion' });
        },
    },
    {
        primaryInput: 'hexInput', inputKind: 'text',
        execution: 'worker',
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
            { name: 'hexInput', type: 'text', label: 'Hex Input (for Identify mode)', placeholder: '89 50 4E 47 0D 0A 1A 0A', validation: { maxLength: 120000 } },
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

            if (mode === 'all') return JSON.stringify(signatures, null, 2);
            if (mode === 'identify') {
                const bytes = parseHexBytes(hexInput);
                const input = Array.from(bytes, byte => byte.toString(16).padStart(2, '0').toUpperCase());
                const matches = Object.entries(signatures).flatMap(([type, signature]) => {
                    const matchingOffsets: number[] = [];
                    for (const alternate of signature.hex.split(/ or /)) {
                        const offset = Number(alternate.match(/at offset (\d+)/)?.[1] ?? signature.offset);
                        const pattern = alternate.split('(')[0].trim().split(/\s+/);
                        if (input.length >= offset + pattern.length && pattern.every((token, position) =>
                            token === '??' || token === input[offset + position])) matchingOffsets.push(offset);
                    }
                    return matchingOffsets.length ? [{ type, offsets: [...new Set(matchingOffsets)], signature: signature.hex }] : [];
                });
                const detected = detectFileType(bytes.buffer);
                return artifactResult(JSON.stringify({ detected, matches }, null, 2), 'Signature identification', {
                    'Header match': detected.type,
                    'Reference matches': matches.length,
                });
            }
            const signature = signatures[fileType];
            if (!signature) throw new Error('Choose a supported file type');
            return artifactResult(signature.hex, `${fileType.toUpperCase()} signature`, {
                ASCII: signature.ascii,
                Offset: signature.offset,
                Extensions: signature.ext.join(', '),
                MIME: signature.mime,
                Description: signature.description,
            });
        }, { timeoutMs: 2000, label: 'File Signature Lookup' }),
    },

    // ==================== COLOR PALETTE EXTRACTOR (moved from Image toolkit) ====================
    {
        execution: 'main',
        id: 'image-color-extractor',
        name: 'Color Palette Extractor',
        description: 'Extract dominant colors from an image',
        category: 'forensics',
        keywords: ['image', 'color', 'palette', 'extract', 'dominant', 'picker'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            { name: 'numColors', type: 'number', label: 'Number of Colors', defaultValue: 6, min: 2, max: 16, validation: { required: true, type: 'number', min: 2, max: 16 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const numColors = N(inputs.numColors, 6);
            const palette = await extractColors(file, numColors);
            if (!palette.length) throw new Error('The image has no sufficiently opaque pixels to sample');
            return artifactResult(palette.map(color => color.hex.toUpperCase()).join('\n'), 'Color palette',
                Object.fromEntries(palette.map((color, i) => [`Color ${i + 1}`, `${color.hex.toUpperCase()} · ${color.rgb}`])));
        }, { timeoutMs: 30000, label: 'Color Extract' }),
    },

    // ==================== IMAGE INFO (moved from Image toolkit) ====================
    {
        execution: 'main',
        id: 'image-info',
        name: 'Image Information',
        description: 'Get detailed information about an image (dimensions, size, type)',
        category: 'forensics',
        keywords: ['image', 'info', 'information', 'dimensions', 'size', 'metadata'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const info = await getImageInfo(file);

            return reportResult('Image information', {
              'File name': info.name, 'Declared file type': info.type || 'Unknown', 'File size': formatBytes(info.size),
              Dimensions: `${info.width} × ${info.height} pixels`, 'Aspect ratio': info.aspectRatio,
              'Total pixels': info.width * info.height,
            });
        }, { timeoutMs: 10000, label: 'Image Info' }),
    },

    // ==================== LOG ANALYZER (moved from AI toolkit) ====================
    {
        primaryInput: 'log', inputKind: 'text',
        execution: 'worker',
        id: 'log-analyzer',
        outputFormat: 'code',
        outputLanguage: 'json',
        name: 'Log Analyzer',
        description: 'Analyze logs using regex patterns (extract IPs, timestamps, errors, URLs)',
        category: 'forensics',
        keywords: ['log', 'analyze', 'regex', 'pattern', 'parse', 'error', 'ip', 'timestamp'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'log',
                type: 'textarea',
                label: 'Log Text',
                placeholder: 'Paste your log file contents here...',
                required: true,
                validation: { maxLength: 500000 }
            },
            {
                name: 'patterns',
                type: 'select',
                label: 'Analysis Type',
                defaultValue: 'all',
                options: [
                    { label: 'All Patterns', value: 'all' },
                    { label: 'IPv4 Addresses Only', value: 'ipv4' },
                    { label: 'Timestamps Only', value: 'timestamp' },
                    { label: 'HTTP Status Codes', value: 'httpStatus' },
                    { label: 'URLs Only', value: 'url' },
                    { label: 'Emails Only', value: 'email' },
                    { label: 'Error Keywords', value: 'errorKeyword' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const log = S(inputs.log);
            const patternType = S(inputs.patterns, 'all');

            const results = analyzeLog(log, patternType === 'all' ? 'all' : [LOG_PATTERNS[patternType]]);

            return artifactResult(JSON.stringify(results, null, 2), 'Log analysis', {
                Matches: results.reduce((sum, result) => sum + result.count, 0),
                'Omitted matches': results.reduce((sum, result) => sum + result.omittedMatches, 0),
            });
        }, {
            timeoutMs: 8000,
            label: 'Log Analysis',
        }),
    },

    // ==================== YARA RULE HELPER (moved from AI toolkit) ====================
    {
        primaryInput: 'ruleName', inputKind: 'text',
        execution: 'worker',
        id: 'yara-helper',
        outputFormat: 'code',
        name: 'YARA Rule Helper',
        description: 'Draft YARA detection rules from strings, hex bytes, and a condition',
        category: 'forensics',
        keywords: ['yara', 'rule', 'malware', 'scan', 'pattern', 'security', 'detection'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'ruleName',
                type: 'text',
                label: 'Rule Name',
                placeholder: 'MalwareDetector',
                required: true,
                validation: { maxLength: 128, required: true, type: 'string', pattern: '^[a-zA-Z_][a-zA-Z0-9_]*$' }
            },
            {
                name: 'description',
                type: 'text',
                label: 'Description',
                placeholder: 'Detects suspicious behavior...',
                validation: { maxLength: 500 }
            },
            {
                name: 'author',
                type: 'text',
                label: 'Author',
                defaultValue: 'Security Team',
                validation: { maxLength: 100 }
            },
            {
                name: 'stringPatterns',
                type: 'textarea',
                label: 'String Patterns (one per line)',
                placeholder: 'malware.exe\nsuspicious_function\nC:\\Windows\\Temp',
                validation: { maxLength: 50000 }
            },
            {
                name: 'hexPatterns',
                type: 'textarea',
                label: 'Hex Patterns (one per line)',
                placeholder: '4D 5A ?? 00\nFF154C',
                validation: { maxLength: 50000 }
            },
            {
                name: 'condition',
                type: 'text',
                label: 'Condition',
                defaultValue: 'any of them',
                placeholder: 'any of them',
                validation: { maxLength: 200 }
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const ruleName = S(inputs.ruleName);
            const description = S(inputs.description);
            const author = S(inputs.author, 'Security Team');
            const stringPatternsRaw = S(inputs.stringPatterns);
            const hexPatternsRaw = S(inputs.hexPatterns);
            const condition = S(inputs.condition, 'any of them');

            const stringPatterns = stringPatternsRaw
                .split('\n')
                .map(s => s.trim())
                .filter(s => s.length > 0);

            const hexPatterns = hexPatternsRaw
                .split('\n')
                .map(s => s.trim())
                .filter(s => s.length > 0);

            if (stringPatterns.length === 0 && hexPatterns.length === 0) {
                throw new Error('At least one string or hex pattern is required');
            }

            const rule = generateYARARule({
                ruleName,
                description,
                author,
                stringPatterns,
                hexPatterns,
                condition,
            });

            return rule;
        }, {
            timeoutMs: 3000,
            label: 'YARA Generate',
        }),
    },
];
