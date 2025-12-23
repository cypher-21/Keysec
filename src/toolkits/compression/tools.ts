/**
 * Compression Toolkit - Tool definitions
 * Gzip and zlib compression/decompression
 * 
 * Note: Compression tools are derived from hash/encoding tools with IDs:
 * gzip-compress, gzip-decompress, zlib-deflate, zlib-inflate
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { Compress } from '@/lib/crypto/compress';

export const compressionTools: Tool[] = [
    {
        id: 'gzip-compress',
        name: 'Gzip Compress',
        description: 'Compress text using Gzip',
        category: 'compression',
        keywords: ['gzip', 'compress', 'gz', 'deflate'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.gzipCompress(S(inputs.text));
        }, { label: 'Gzip Compress' }),
    },
    {
        id: 'gzip-decompress',
        name: 'Gzip Decompress',
        description: 'Decompress Gzip data',
        category: 'compression',
        keywords: ['gzip', 'decompress', 'gz', 'inflate'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded gzip data...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.gzipDecompress(S(inputs.text));
        }, { label: 'Gzip Decompress' }),
    },
    {
        id: 'zlib-deflate',
        name: 'Zlib Deflate',
        description: 'Compress text using zlib deflate',
        category: 'compression',
        keywords: ['zlib', 'deflate', 'compress'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.zlibDeflate(S(inputs.text));
        }, { label: 'Zlib Deflate' }),
    },
    {
        id: 'zlib-inflate',
        name: 'Zlib Inflate',
        description: 'Decompress zlib data',
        category: 'compression',
        keywords: ['zlib', 'inflate', 'decompress'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded zlib data...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.zlibInflate(S(inputs.text));
        }, { label: 'Zlib Inflate' }),
    },
];
