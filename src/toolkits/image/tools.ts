/**
 * Image Tools Toolkit - Tool definitions
 * All operations use the browser's Canvas API - 100% client-side
 */

import { Tool } from '@/core/types';
import { N, wrapTool } from '@/core/helpers';
import {
    convertImageFormat,
    resizeImage,
    compressImage,
    transformImage,
    extractColors,
    getImageInfo,
    toGrayscale,
    invertColors,
    formatBytes,
} from './utils';

const SEPARATOR = '---';

export const imageTools: Tool[] = [
    // ==================== IMAGE FORMAT CONVERTER ====================
    {
        id: 'image-format-converter',
        name: 'Image Format Converter',
        description: 'Convert images between PNG, JPEG, and WebP formats',
        category: 'image',
        keywords: ['image', 'convert', 'png', 'jpg', 'jpeg', 'webp', 'format'],
        recipeCompatible: false, // File input
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            {
                name: 'format', type: 'select', label: 'Output Format', defaultValue: 'png', options: [
                    { label: 'PNG', value: 'png' },
                    { label: 'JPEG', value: 'jpeg' },
                    { label: 'WebP', value: 'webp' },
                ]
            },
            { name: 'quality', type: 'number', label: 'Quality (1-100)', defaultValue: 92, min: 1, max: 100, validation: { required: true, type: 'number', min: 1, max: 100 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const format = String(inputs.format || 'png') as 'png' | 'jpeg' | 'webp';
            const quality = N(inputs.quality, 92) / 100;

            const result = await convertImageFormat(file, format, quality);

            return JSON.stringify({
                success: true,
                format: format.toUpperCase(),
                size: formatBytes(result.size),
                dataUrl: result.dataUrl,
                downloadName: file.name.replace(/\.[^.]+$/, `.${format === 'jpeg' ? 'jpg' : format}`),
            }, null, 2);
        }, { timeoutMs: 30000, label: 'Image Convert' }),
    },

    // ==================== IMAGE RESIZER ====================
    {
        id: 'image-resizer',
        name: 'Image Resizer',
        description: 'Resize images to custom dimensions',
        category: 'image',
        keywords: ['image', 'resize', 'scale', 'dimensions', 'width', 'height'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            { name: 'width', type: 'number', label: 'Width (px)', defaultValue: 800, min: 1, max: 10000, validation: { required: true, type: 'number', min: 1, max: 10000 } },
            { name: 'height', type: 'number', label: 'Height (px)', defaultValue: 600, min: 1, max: 10000, validation: { required: true, type: 'number', min: 1, max: 10000 } },
            { name: 'maintainAspect', type: 'checkbox', label: 'Maintain Aspect Ratio', defaultValue: true },
            {
                name: 'format', type: 'select', label: 'Output Format', defaultValue: 'png', options: [
                    { label: 'PNG', value: 'png' },
                    { label: 'JPEG', value: 'jpeg' },
                    { label: 'WebP', value: 'webp' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const width = N(inputs.width, 800);
            const height = N(inputs.height, 600);
            const maintainAspect = inputs.maintainAspect !== false;
            const format = String(inputs.format || 'png') as 'png' | 'jpeg' | 'webp';

            const result = await resizeImage(file, width, height, maintainAspect, format);

            return JSON.stringify({
                success: true,
                dimensions: `${result.width} × ${result.height}`,
                size: formatBytes(result.size),
                dataUrl: result.dataUrl,
                downloadName: file.name.replace(/\.[^.]+$/, `_resized.${format === 'jpeg' ? 'jpg' : format}`),
            }, null, 2);
        }, { timeoutMs: 30000, label: 'Image Resize' }),
    },

    // ==================== IMAGE COMPRESSOR ====================
    {
        id: 'image-compressor',
        name: 'Image Compressor',
        description: 'Reduce image file size by adjusting quality',
        category: 'image',
        keywords: ['image', 'compress', 'reduce', 'size', 'optimize', 'quality'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            { name: 'quality', type: 'number', label: 'Quality (1-100)', defaultValue: 70, min: 1, max: 100, validation: { required: true, type: 'number', min: 1, max: 100 } },
            { name: 'maxWidth', type: 'number', label: 'Max Width (optional)', placeholder: 'Leave empty for no limit', min: 100, max: 10000, validation: { type: 'number', min: 100, max: 10000 } },
            { name: 'maxHeight', type: 'number', label: 'Max Height (optional)', placeholder: 'Leave empty for no limit', min: 100, max: 10000, validation: { type: 'number', min: 100, max: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const quality = N(inputs.quality, 70) / 100;
            const maxWidth = inputs.maxWidth ? N(inputs.maxWidth, undefined) : undefined;
            const maxHeight = inputs.maxHeight ? N(inputs.maxHeight, undefined) : undefined;

            const result = await compressImage(file, quality, maxWidth, maxHeight);
            const savings = ((1 - result.ratio) * 100).toFixed(1);

            return JSON.stringify({
                success: true,
                originalSize: formatBytes(result.originalSize),
                compressedSize: formatBytes(result.compressedSize),
                savings: `${savings}% smaller`,
                dataUrl: result.dataUrl,
                downloadName: file.name.replace(/\.[^.]+$/, '_compressed.jpg'),
            }, null, 2);
        }, { timeoutMs: 30000, label: 'Image Compress' }),
    },

    // ==================== IMAGE FLIP/ROTATE ====================
    {
        id: 'image-transform',
        name: 'Image Flip/Rotate',
        description: 'Flip horizontally/vertically or rotate images by 90°, 180°, 270°',
        category: 'image',
        keywords: ['image', 'flip', 'rotate', 'mirror', 'transform', 'orientation'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            {
                name: 'operation', type: 'select', label: 'Operation', defaultValue: 'rotate-90', options: [
                    { label: 'Rotate 90° Clockwise', value: 'rotate-90' },
                    { label: 'Rotate 180°', value: 'rotate-180' },
                    { label: 'Rotate 270° Clockwise', value: 'rotate-270' },
                    { label: 'Flip Horizontal (Mirror)', value: 'flip-horizontal' },
                    { label: 'Flip Vertical', value: 'flip-vertical' },
                ]
            },
            {
                name: 'format', type: 'select', label: 'Output Format', defaultValue: 'png', options: [
                    { label: 'PNG', value: 'png' },
                    { label: 'JPEG', value: 'jpeg' },
                    { label: 'WebP', value: 'webp' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const operation = String(inputs.operation || 'rotate-90') as 'flip-horizontal' | 'flip-vertical' | 'rotate-90' | 'rotate-180' | 'rotate-270';
            const format = String(inputs.format || 'png') as 'png' | 'jpeg' | 'webp';

            const result = await transformImage(file, operation, format);

            return JSON.stringify({
                success: true,
                operation: operation.replace('-', ' '),
                dimensions: `${result.width} × ${result.height}`,
                dataUrl: result.dataUrl,
                downloadName: file.name.replace(/\.[^.]+$/, `_${operation}.${format === 'jpeg' ? 'jpg' : format}`),
            }, null, 2);
        }, { timeoutMs: 30000, label: 'Image Transform' }),
    },

    // ==================== COLOR PALETTE EXTRACTOR ====================
    {
        id: 'image-color-extractor',
        name: 'Color Palette Extractor',
        description: 'Extract dominant colors from an image',
        category: 'image',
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
            const result = await extractColors(file, numColors);

            const output: string[] = [];
            output.push(SEPARATOR);
            output.push('EXTRACTED COLOR PALETTE');
            output.push(SEPARATOR);
            output.push('');

            result.palette.forEach((color, i) => {
                output.push(`  ${i + 1}. ${color.hex}  |  ${color.rgb}`);
            });

            output.push('');
            output.push(SEPARATOR);
            output.push('HEX CODES');
            output.push(SEPARATOR);
            output.push('  ' + result.colors.join(', '));
            output.push('');
            output.push(SEPARATOR);

            return output.join('\n');
        }, { timeoutMs: 30000, label: 'Color Extract' }),
    },

    // ==================== IMAGE INFO ====================
    {
        id: 'image-info',
        name: 'Image Information',
        description: 'Get detailed information about an image (dimensions, size, type)',
        category: 'image',
        keywords: ['image', 'info', 'information', 'dimensions', 'size', 'metadata'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 50 * 1024 * 1024 },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const info = await getImageInfo(file);

            const output: string[] = [];
            output.push(SEPARATOR);
            output.push('IMAGE INFORMATION');
            output.push(SEPARATOR);
            output.push(`  File Name:     ${info.name}`);
            output.push(`  File Type:     ${info.type}`);
            output.push(`  File Size:     ${formatBytes(info.size)}`);
            output.push(`  Dimensions:    ${info.width} × ${info.height} pixels`);
            output.push(`  Aspect Ratio:  ${info.aspectRatio}`);
            output.push(`  Total Pixels:  ${(info.width * info.height).toLocaleString()}`);
            output.push('');
            output.push(SEPARATOR);

            return output.join('\n');
        }, { timeoutMs: 10000, label: 'Image Info' }),
    },

    // ==================== GRAYSCALE ====================
    {
        id: 'image-grayscale',
        name: 'Image to Grayscale',
        description: 'Convert a color image to grayscale/black-and-white',
        category: 'image',
        keywords: ['image', 'grayscale', 'black', 'white', 'desaturate', 'mono'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            {
                name: 'format', type: 'select', label: 'Output Format', defaultValue: 'png', options: [
                    { label: 'PNG', value: 'png' },
                    { label: 'JPEG', value: 'jpeg' },
                    { label: 'WebP', value: 'webp' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const format = String(inputs.format || 'png') as 'png' | 'jpeg' | 'webp';
            const result = await toGrayscale(file, format);

            return JSON.stringify({
                success: true,
                effect: 'Grayscale',
                dataUrl: result.dataUrl,
                downloadName: file.name.replace(/\.[^.]+$/, `_grayscale.${format === 'jpeg' ? 'jpg' : format}`),
            }, null, 2);
        }, { timeoutMs: 30000, label: 'Grayscale' }),
    },

    // ==================== INVERT COLORS ====================
    {
        id: 'image-invert',
        name: 'Invert Image Colors',
        description: 'Invert/negate all colors in an image',
        category: 'image',
        keywords: ['image', 'invert', 'negative', 'colors', 'reverse'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            {
                name: 'format', type: 'select', label: 'Output Format', defaultValue: 'png', options: [
                    { label: 'PNG', value: 'png' },
                    { label: 'JPEG', value: 'jpeg' },
                    { label: 'WebP', value: 'webp' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const format = String(inputs.format || 'png') as 'png' | 'jpeg' | 'webp';
            const result = await invertColors(file, format);

            return JSON.stringify({
                success: true,
                effect: 'Inverted',
                dataUrl: result.dataUrl,
                downloadName: file.name.replace(/\.[^.]+$/, `_inverted.${format === 'jpeg' ? 'jpg' : format}`),
            }, null, 2);
        }, { timeoutMs: 30000, label: 'Invert Colors' }),
    },
];
