/**
 * Parsers Toolkit - Tool definitions
 * JWT decode/encode and regex tester
 * 
 * Migrated from lib/tools.ts parserTools
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { ParseUtils } from '@/lib/parse';

export const parsersTools: Tool[] = [
    {
        id: 'jwt-decode',
        name: 'JWT Decode',
        description: 'Decode a JWT into header, payload, and signature',
        category: 'parsers',
        keywords: ['jwt', 'jws', 'decode', 'token'],
        inputs: [{ name: 'text', type: 'textarea', label: 'JWT', placeholder: 'Paste JWT (header.payload.signature)...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const jwt = S(inputs.text);
            const { header, payload, signature } = ParseUtils.jwtDecode(jwt);
            return `Header:\n${JSON.stringify(header, null, 2)}\n\nPayload:\n${JSON.stringify(payload, null, 2)}\n\nSignature:\n${signature}`;
        }, { timeoutMs: 5000, label: 'JWT Decode' }),
    },
    {
        id: 'jwt-encode',
        name: 'JWT Encode (HS256)',
        description: 'Create a signed JWT using HMAC-SHA256',
        category: 'parsers',
        keywords: ['jwt', 'encode', 'hs256', 'token', 'jws'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-encode',
    },
    {
        id: 'jwt-interactive',
        name: 'JWT Interactive Editor',
        description: 'Bidirectional JWT decoder & encoder - edit either JWT or JSON',
        category: 'parsers',
        keywords: ['jwt', 'decode', 'encode', 'interactive', 'token', 'editor'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-interactive',
    },
];
