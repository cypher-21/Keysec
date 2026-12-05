/**
 * Compression Toolkit - Tool definitions
 * Gzip, zlib, LZ compression/decompression
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { Compress } from './utils';


export const compressionTools: Tool[] = [
    // ==================== GZIP COMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'gzip-compress',
        name: 'Gzip Compress',
        description: 'Compress text using Gzip (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['gzip', 'compress', 'gz', 'deflate'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.gzipCompress(S(inputs.text));
        }, { label: 'Gzip Compress' }),
    },

    // ==================== GZIP DECOMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'gzip-decompress',
        name: 'Gzip Decompress',
        description: 'Decompress Gzip data (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['gzip', 'decompress', 'gz', 'inflate'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded gzip data...', required: true, validation: { maxLength: 15000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.gzipDecompress(S(inputs.text));
        }, { label: 'Gzip Decompress' }),
    },

    // ==================== ZLIB DEFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'zlib-deflate',
        name: 'Zlib Deflate',
        description: 'Compress text using zlib deflate (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['zlib', 'deflate', 'compress'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.zlibDeflate(S(inputs.text));
        }, { label: 'Zlib Deflate' }),
    },

    // ==================== ZLIB INFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'zlib-inflate',
        name: 'Zlib Inflate',
        description: 'Decompress zlib data (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['zlib', 'inflate', 'decompress'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded zlib data...', required: true, validation: { maxLength: 15000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.zlibInflate(S(inputs.text));
        }, { label: 'Zlib Inflate' }),
    },

    // ==================== LZ COMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'lz-compress',
        name: 'LZ Compress',
        description: 'Compress text using LZW algorithm (works in all browsers)',
        category: 'compression',
        keywords: ['lz', 'lzw', 'compress', 'lz-string'],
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
        description: 'Decompress LZW-compressed data (works in all browsers)',
        category: 'compression',
        keywords: ['lz', 'lzw', 'decompress', 'lz-string'],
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
        description: 'Compress using raw deflate without headers (useful for CTF)',
        category: 'compression',
        keywords: ['deflate', 'raw', 'compress', 'ctf'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.deflateRaw(S(inputs.text));
        }, { label: 'Raw Deflate' }),
    },

    // ==================== RAW INFLATE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'raw-inflate',
        name: 'Raw Inflate',
        description: 'Decompress raw deflate data without headers (useful for CTF)',
        category: 'compression',
        keywords: ['inflate', 'raw', 'decompress', 'ctf'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded raw deflate data...', required: true, validation: { maxLength: 15000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.inflateRaw(S(inputs.text));
        }, { label: 'Raw Inflate' }),
    },

    // ==================== BROTLI COMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'brotli-compress',
        name: 'Brotli Compress',
        description: 'Compress text using native Brotli where supported; no format substitution',
        category: 'compression',
        keywords: ['brotli', 'br', 'compress', 'web'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.brotliCompress(S(inputs.text));
        }, { label: 'Brotli Compress' }),
    },

    // ==================== BROTLI DECOMPRESS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'brotli-decompress',
        name: 'Brotli Decompress',
        description: 'Decompress Brotli data (used by many web servers)',
        category: 'compression',
        keywords: ['brotli', 'br', 'decompress', 'web'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded Brotli data...', required: true, validation: { maxLength: 15000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.brotliDecompress(S(inputs.text));
        }, { label: 'Brotli Decompress' }),
    },
];

