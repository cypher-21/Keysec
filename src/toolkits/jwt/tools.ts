/**
 * JWT Toolkit - Tool definitions
 * JWT decode/encode tools
 * 
 * Migrated from parsers toolkit
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { ParseUtils } from '@/lib/parse';

export const jwtTools: Tool[] = [
    {
        id: 'jwt-decode',
        name: 'JWT Decode',
        description: 'Decode a JWT into header, payload, and signature',
        category: 'jwt',
        keywords: ['jwt', 'jws', 'decode', 'token'],
        inputs: [{ name: 'text', type: 'textarea', label: 'JWT', placeholder: 'Paste JWT (header.payload.signature)...', required: true, validation: { maxLength: 10000 } }],
        execute: async (inputs) => wrapTool(() => {
            const jwt = S(inputs.text);
            const { header, payload, signature } = ParseUtils.jwtDecode(jwt);
            return JSON.stringify({ header, payload, signature }, null, 2);
        }, { timeoutMs: 5000, label: 'JWT Decode' }),
    },
    {
        id: 'jwt-encode',
        name: 'JWT Encode (HS256)',
        description: 'Create a signed JWT using HMAC-SHA256',
        category: 'jwt',
        keywords: ['jwt', 'encode', 'hs256', 'token', 'jws'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-encode',
        recipeCompatible: false,
    },
    {
        id: 'jwt-interactive',
        name: 'JWT Interactive Editor',
        description: 'Bidirectional JWT decoder & encoder - edit either JWT or JSON',
        category: 'jwt',
        keywords: ['jwt', 'decode', 'encode', 'interactive', 'token', 'editor'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-interactive',
        recipeCompatible: false,
    },
];
