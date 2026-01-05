/**
 * Compression Toolkit - Tool definitions
 * Gzip and zlib compression/decompression
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { Compress } from './utils';


export const compressionTools: Tool[] = [
    {
        id: 'gzip-compress',
        name: 'Gzip Compress',
        description: 'Compress text using Gzip (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['gzip', 'compress', 'gz', 'deflate'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.gzipCompress(S(inputs.text));
        }, { label: 'Gzip Compress' }),
    },
    {
        id: 'gzip-decompress',
        name: 'Gzip Decompress',
        description: 'Decompress Gzip data (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['gzip', 'decompress', 'gz', 'inflate'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded gzip data...', required: true, validation: { maxLength: 15000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.gzipDecompress(S(inputs.text));
        }, { label: 'Gzip Decompress' }),
    },
    {
        id: 'zlib-deflate',
        name: 'Zlib Deflate',
        description: 'Compress text using zlib deflate (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['zlib', 'deflate', 'compress'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 10000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.zlibDeflate(S(inputs.text));
        }, { label: 'Zlib Deflate' }),
    },
    {
        id: 'zlib-inflate',
        name: 'Zlib Inflate',
        description: 'Decompress zlib data (Chromium-based browsers required)',
        category: 'compression',
        keywords: ['zlib', 'inflate', 'decompress'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Compressed Data (Base64)', placeholder: 'Enter Base64-encoded zlib data...', required: true, validation: { maxLength: 15000000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Compress.zlibInflate(S(inputs.text));
        }, { label: 'Zlib Inflate' }),
    },
];

