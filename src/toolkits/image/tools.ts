import { artifactResult, reportResult, imageResult } from '@/core/presentation';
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
    applyImageEffect,
    imageFilename,
    type ImageFormat,
    formatBytes,
} from './utils';



export const imageTools: Tool[] = [
    // ==================== IMAGE FORMAT CONVERTER ====================
    {
        execution: 'main',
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
            { name: 'quality', type: 'number', label: 'Quality (1-100)', placeholder: 'Used for JPEG and WebP', defaultValue: 92, min: 1, max: 100, validation: { required: true, type: 'number', min: 1, max: 100 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const format = String(inputs.format || 'png') as ImageFormat;
            const quality = N(inputs.quality, 92) / 100;

            const result = await convertImageFormat(file, format, quality);

            return imageResult({
                Format: format.toUpperCase(),
                Dimensions: `${result.width} × ${result.height}`,
                'File size': formatBytes(result.size),
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, format),
            });
        }, { timeoutMs: 30000, label: 'Image Convert' }),
    },

    // ==================== IMAGE RESIZER ====================
    {
        execution: 'main',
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
            const format = String(inputs.format || 'png') as ImageFormat;

            const result = await resizeImage(file, width, height, maintainAspect, format);

            return imageResult({
                Dimensions: `${result.width} × ${result.height}`,
                'File size': formatBytes(result.size),
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, format, `_resized`),
            });
        }, { timeoutMs: 30000, label: 'Image Resize' }),
    },

    // ==================== IMAGE COMPRESSOR ====================
    {
        execution: 'main',
        id: 'image-compressor',
        name: 'Image Compressor',
        description: 'Re-encode as JPEG with adjustable quality and optional size limits',
        category: 'image',
        keywords: ['image', 'compress', 'reduce', 'size', 'optimize', 'quality'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'file', label: 'Image File', required: true, accept: 'image/*', maxSize: 20 * 1024 * 1024 },
            { name: 'quality', type: 'number', label: 'JPEG Quality (1-100)', defaultValue: 70, min: 1, max: 100, validation: { required: true, type: 'number', min: 1, max: 100 } },
            { name: 'maxWidth', type: 'number', label: 'Max Width (optional)', placeholder: 'Leave empty for no limit', min: 1, max: 10000, validation: { type: 'number', min: 1, max: 10000 } },
            { name: 'maxHeight', type: 'number', label: 'Max Height (optional)', placeholder: 'Leave empty for no limit', min: 1, max: 10000, validation: { type: 'number', min: 1, max: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const file = inputs.file as File;
            if (!file) throw new Error('Please select an image file');

            const quality = N(inputs.quality, 70) / 100;
            const maxWidth = inputs.maxWidth ? N(inputs.maxWidth, undefined) : undefined;
            const maxHeight = inputs.maxHeight ? N(inputs.maxHeight, undefined) : undefined;

            const result = await compressImage(file, quality, maxWidth, maxHeight);
            const difference = result.size - file.size;
            const change = Math.abs(difference / file.size * 100).toFixed(1);
            return imageResult({
                'Original size': formatBytes(file.size),
                'JPEG size': formatBytes(result.size),
                Dimensions: `${result.width} × ${result.height}`,
                'Size change': difference === 0 ? 'No byte change' : `${change}% ${difference < 0 ? 'smaller' : 'larger'}`,
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, 'jpeg', '_compressed'),
            });
        }, { timeoutMs: 30000, label: 'Image Compress' }),
    },

    // ==================== IMAGE FLIP/ROTATE ====================
    {
        execution: 'main',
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
            const format = String(inputs.format || 'png') as ImageFormat;

            const result = await transformImage(file, operation, format);

            return imageResult({
                operation: operation.replace('-', ' '),
                Dimensions: `${result.width} × ${result.height}`,
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, format, `_${operation}`),
            });
        }, { timeoutMs: 30000, label: 'Image Transform' }),
    },

    // ==================== COLOR PALETTE EXTRACTOR ====================
    {
        execution: 'main',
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
            const palette = await extractColors(file, numColors);
            if (!palette.length) throw new Error('The image has no sufficiently opaque pixels to sample');
            return artifactResult(palette.map(color => color.hex.toUpperCase()).join('\n'), 'Color palette',
                Object.fromEntries(palette.map((color, i) => [`Color ${i + 1}`, `${color.hex.toUpperCase()} · ${color.rgb}`])));
        }, { timeoutMs: 30000, label: 'Color Extract' }),
    },

    // ==================== IMAGE INFO ====================
    {
        execution: 'main',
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

            return reportResult('Image information', {
              'File name': info.name, 'Declared file type': info.type || 'Unknown', 'File size': formatBytes(info.size),
              Dimensions: `${info.width} × ${info.height} pixels`, 'Aspect ratio': info.aspectRatio,
              'Total pixels': info.width * info.height,
            });
        }, { timeoutMs: 10000, label: 'Image Info' }),
    },

    // ==================== GRAYSCALE ====================
    {
        execution: 'main',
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

            const format = String(inputs.format || 'png') as ImageFormat;
            const result = await applyImageEffect(file, 'grayscale', format);

            return imageResult({
                effect: 'Grayscale',
                Dimensions: `${result.width} × ${result.height}`,
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, format, `_grayscale`),
            });
        }, { timeoutMs: 30000, label: 'Grayscale' }),
    },

    // ==================== INVERT COLORS ====================
    {
        execution: 'main',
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

            const format = String(inputs.format || 'png') as ImageFormat;
            const result = await applyImageEffect(file, 'invert', format);

            return imageResult({
                effect: 'Inverted',
                Dimensions: `${result.width} × ${result.height}`,
                dataUrl: result.dataUrl,
                downloadName: imageFilename(file.name, format, `_inverted`),
            });
        }, { timeoutMs: 30000, label: 'Invert Colors' }),
    },
];
