/**
 * Compression Toolkit - Tool definitions
 * Gzip, zlib, LZ compression/decompression
 */

import { Tool, ToolInput } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { Compress } from './utils';


const outputMode: ToolInput = {
    name: 'outputMode', type: 'select', label: 'Output', defaultValue: 'text',
    options: [{ label: 'UTF-8 text', value: 'text' }, { label: 'Raw bytes', value: 'bytes' }],
};

export const compressionTools: Tool[] = [
    // ==================== GZIP COMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'gzip-compress',
        name: 'Gzip Compress',
        description: 'Compress UTF-8 text to Base64-encoded Gzip.',
        category: 'compression',
        keywords: ['gzip', 'compress', 'gz', 'deflate'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.compressText(S(inputs.text), 'gzip');
        }, { label: 'Gzip Compress' }),
    },

    // ==================== GZIP DECOMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'gzip-decompress',
        name: 'Gzip Decompress',
        description: 'Decompress Base64-encoded Gzip to UTF-8 text or raw bytes.',
        category: 'compression',
        keywords: ['gzip', 'decompress', 'gz', 'inflate'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded gzip data...', required: true, validation: { maxLength: 15000000 } },
            outputMode,
        ],
        execute: async (inputs) => wrapTool(async () => {
            const input = S(inputs.text);
            if (inputs.outputMode === 'bytes') return { success: true, output: await Compress.decompressBytes(input, 'gzip') };
            return Compress.decompressText(input, 'gzip');
        }, { label: 'Gzip Decompress' }),
    },

    // ==================== ZLIB DEFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'zlib-deflate',
        name: 'Zlib Deflate',
        description: 'Compress UTF-8 text to Base64-encoded zlib-wrapped Deflate.',
        category: 'compression',
        keywords: ['zlib', 'deflate', 'compress'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.compressText(S(inputs.text), 'deflate');
        }, { label: 'Zlib Deflate' }),
    },

    // ==================== ZLIB INFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'zlib-inflate',
        name: 'Zlib Inflate',
        description: 'Decompress Base64-encoded zlib-wrapped Deflate to UTF-8 text or raw bytes.',
        category: 'compression',
        keywords: ['zlib', 'inflate', 'decompress'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded zlib data...', required: true, validation: { maxLength: 15000000 } },
            outputMode,
        ],
        execute: async (inputs) => wrapTool(async () => {
            const input = S(inputs.text);
            if (inputs.outputMode === 'bytes') return { success: true, output: await Compress.decompressBytes(input, 'deflate') };
            return Compress.decompressText(input, 'deflate');
        }, { label: 'Zlib Inflate' }),
    },

    // ==================== LZ COMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'lz-compress',
        name: 'LZ Compress',
        description: 'Compress UTF-8 text to the Base64-encoded KeySec LZW format.',
        category: 'compression',
        keywords: ['lz', 'lzw', 'compress'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 5000000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            return Compress.lzCompress(S(inputs.text));
        }, { label: 'LZ Compress' }),
    },

    // ==================== LZ DECOMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'lz-decompress',
        name: 'LZ Decompress',
        description: 'Decode current and legacy KeySec LZW streams from Base64.',
        category: 'compression',
        keywords: ['lz', 'lzw', 'decompress'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded LZ data...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            return Compress.lzDecompress(S(inputs.text));
        }, { label: 'LZ Decompress' }),
    },

    // ==================== RAW DEFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'raw-deflate',
        name: 'Raw Deflate',
        description: 'Compress UTF-8 text to Base64-encoded raw Deflate.',
        category: 'compression',
        keywords: ['deflate', 'raw', 'compress', 'ctf'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.compressText(S(inputs.text), 'deflate-raw');
        }, { label: 'Raw Deflate' }),
    },

    // ==================== RAW INFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'raw-inflate',
        name: 'Raw Inflate',
        description: 'Decompress Base64-encoded raw Deflate to UTF-8 text or raw bytes.',
        category: 'compression',
        keywords: ['inflate', 'raw', 'decompress', 'ctf'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded raw deflate data...', required: true, validation: { maxLength: 15000000 } },
            outputMode,
        ],
        execute: async (inputs) => wrapTool(async () => {
            const input = S(inputs.text);
            if (inputs.outputMode === 'bytes') return { success: true, output: await Compress.decompressBytes(input, 'deflate-raw') };
            return Compress.decompressText(input, 'deflate-raw');
        }, { label: 'Raw Inflate' }),
    },

    // ==================== BROTLI COMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'brotli-compress',
        name: 'Brotli Compress',
        description: 'Compress UTF-8 text to Base64-encoded Brotli.',
        category: 'compression',
        keywords: ['brotli', 'br', 'compress', 'web'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.compressText(S(inputs.text), 'brotli');
        }, { label: 'Brotli Compress' }),
    },

    // ==================== BROTLI DECOMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'brotli-decompress',
        name: 'Brotli Decompress',
        description: 'Decompress Base64-encoded Brotli to UTF-8 text or raw bytes.',
        category: 'compression',
        keywords: ['brotli', 'br', 'decompress', 'web'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded Brotli data...', required: true, validation: { maxLength: 15000000 } },
            outputMode,
        ],
        execute: async (inputs) => wrapTool(async () => {
            const input = S(inputs.text);
            if (inputs.outputMode === 'bytes') return { success: true, output: await Compress.decompressBytes(input, 'brotli') };
            return Compress.decompressText(input, 'brotli');
        }, { label: 'Brotli Decompress' }),
    },
];

