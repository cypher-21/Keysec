/**
 * Networking Toolkit - Tool definitions
 * CIDR calculator, IP conversion, URL parsing, validators, and HTTP utilities
 * 
 * Migrated from lib/tools-extended.ts networkingTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { NetworkingUtils } from './utils';

export const networkingTools: Tool[] = [
    {
        id: 'cidr-calculator',
        name: 'CIDR Calculator',
        description: 'Calculate subnet information from CIDR notation',
        category: 'networking',
        keywords: ['cidr', 'subnet', 'calculator', 'ip', 'network'],
        inputs: [{ name: 'cidr', type: 'text', label: 'CIDR', placeholder: '192.168.1.0/24', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const info = NetworkingUtils.calculateCIDR(S(inputs.cidr));
            return `Network: ${info.network}
Broadcast: ${info.broadcast}
Subnet Mask: ${info.subnetMask}
Wildcard Mask: ${info.wildcardMask}
First Host: ${info.firstHost}
Last Host: ${info.lastHost}
Total Hosts: ${info.totalHosts}
Usable Hosts: ${info.usableHosts}
CIDR: ${info.cidr}`;
        }, { timeoutMs: 2000, label: 'CIDR Calc' }),
    },
    {
        id: 'ip-to-binary',
        name: 'IP to Binary',
        description: 'Convert IPv4 address to binary',
        category: 'networking',
        keywords: ['ip', 'binary', 'convert'],
        inputs: [{ name: 'ip', type: 'text', label: 'IPv4 Address', placeholder: '192.168.1.1', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.ip);
            if (!NetworkingUtils.isValidIPv4(ip)) {
                return 'Enter a valid IPv4 address, e.g., 192.168.1.1';
            }
            return NetworkingUtils.ipv4ToBinary(ip);
        }, { timeoutMs: 1000, label: 'IP to Binary' }),
    },
    {
        id: 'ip-to-decimal',
        name: 'IP to Decimal',
        description: 'Convert IPv4 address to decimal',
        category: 'networking',
        keywords: ['ip', 'decimal', 'convert'],
        inputs: [{ name: 'ip', type: 'text', label: 'IPv4 Address', placeholder: '192.168.1.1', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.ip);
            if (!NetworkingUtils.isValidIPv4(ip)) {
                return 'Enter a valid IPv4 address, e.g., 192.168.1.1';
            }
            return NetworkingUtils.ipv4ToDecimal(ip).toString();
        }, { timeoutMs: 1000, label: 'IP to Decimal' }),
    },
    {
        id: 'private-ip-check',
        name: 'Private IP Checker',
        description: 'Check if IP address is private',
        category: 'networking',
        keywords: ['ip', 'private', 'public', 'check'],
        inputs: [{ name: 'ip', type: 'text', label: 'IPv4 Address', placeholder: '192.168.1.1', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.ip);
            if (!NetworkingUtils.isValidIPv4(ip)) {
                return 'Enter a valid IPv4 address to check';
            }
            const isPrivate = NetworkingUtils.isPrivateIP(ip);
            return isPrivate ? '🔒 Private IP Address' : '🌐 Public IP Address';
        }, { timeoutMs: 1000, label: 'IP Check' }),
    },
    {
        id: 'url-parser',
        name: 'URL Parser',
        description: 'Parse URL into components',
        category: 'networking',
        keywords: ['url', 'parse', 'components', 'decode'],
        inputs: [{ name: 'url', type: 'textarea', label: 'URL', placeholder: 'https://example.com/path?key=value', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const parsed = NetworkingUtils.parseURL(S(inputs.url));
            return JSON.stringify(parsed, null, 2);
        }, { timeoutMs: 2000, label: 'URL Parse' }),
    },
    {
        id: 'url-builder',
        name: 'URL Builder',
        description: 'Build URL from components',
        category: 'networking',
        keywords: ['url', 'build', 'construct', 'encode'],
        inputs: [
            { name: 'protocol', type: 'text', label: 'Protocol', defaultValue: 'https', placeholder: 'https' },
            { name: 'hostname', type: 'text', label: 'Hostname', placeholder: 'example.com', required: true },
            { name: 'port', type: 'text', label: 'Port (optional)', placeholder: '8080' },
            { name: 'pathname', type: 'text', label: 'Path', placeholder: '/path' },
            { name: 'params', type: 'textarea', label: 'Query Params (JSON)', placeholder: '{"key": "value"}' },
            { name: 'hash', type: 'text', label: 'Hash', placeholder: '#section' }
        ],
        execute: async (inputs) => wrapTool(() => {
            let params: Record<string, string> = {};
            if (inputs.params) {
                try {
                    const parsed = JSON.parse(S(inputs.params));
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                        params = Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, String(v)]));
                    } else {
                        return 'Query Params must be a JSON object, e.g., {"key": "value"}';
                    }
                } catch {
                    return 'Invalid JSON for Query Params. Example: {"key": "value"}';
                }
            }
            return NetworkingUtils.buildURL({
                protocol: S(inputs.protocol, 'https'),
                hostname: S(inputs.hostname),
                port: inputs.port ? S(inputs.port) : undefined,
                pathname: inputs.pathname ? S(inputs.pathname) : undefined,
                params,
                hash: inputs.hash ? S(inputs.hash) : undefined,
            });
        }, { timeoutMs: 2000, label: 'URL Build' }),
    },
    {
        id: 'email-validator',
        name: 'Email Validator',
        description: 'Validate email address (RFC 5322)',
        category: 'networking',
        keywords: ['email', 'validate', 'check', 'rfc'],
        inputs: [{ name: 'email', type: 'text', label: 'Email Address', placeholder: 'user@example.com', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const result = NetworkingUtils.validateEmail(S(inputs.email));
            return result.valid ? '✅ Valid email address' : `❌ Invalid: ${result.reason}`;
        }, { timeoutMs: 1000, label: 'Email Validate' }),
    },
    {
        id: 'domain-validator',
        name: 'Domain Validator',
        description: 'Validate domain name',
        category: 'networking',
        keywords: ['domain', 'validate', 'check', 'dns'],
        inputs: [{ name: 'domain', type: 'text', label: 'Domain Name', placeholder: 'example.com', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const result = NetworkingUtils.validateDomain(S(inputs.domain));
            return result.valid ? '✅ Valid domain name' : `❌ Invalid: ${result.reason}`;
        }, { timeoutMs: 1000, label: 'Domain Validate' }),
    },
    {
        id: 'user-agent-parser',
        name: 'User-Agent Parser',
        description: 'Parse User-Agent string',
        category: 'networking',
        keywords: ['user', 'agent', 'parse', 'browser', 'os'],
        inputs: [{ name: 'ua', type: 'textarea', label: 'User-Agent', placeholder: 'Mozilla/5.0...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const parsed = NetworkingUtils.parseUserAgent(S(inputs.ua));
            return `Browser: ${parsed.browser} ${parsed.version}\nOS: ${parsed.os}\nDevice: ${parsed.device}`;
        }, { timeoutMs: 2000, label: 'UA Parse' }),
    },
    {
        id: 'http-status-lookup',
        name: 'HTTP Status Code Lookup',
        description: 'Look up HTTP status code information',
        category: 'networking',
        keywords: ['http', 'status', 'code', 'lookup'],
        inputs: [{ name: 'code', type: 'number', label: 'Status Code', placeholder: '404', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const code = N(inputs.code);
            const info = NetworkingUtils.getStatusCodeInfo(code);
            return `${code} ${info.message}\n\nCategory: ${info.category}\nDescription: ${info.description}`;
        }, { timeoutMs: 1000, label: 'Status Lookup' }),
    },
    {
        id: 'content-type-lookup',
        name: 'Content-Type Lookup',
        description: 'Get MIME type for file extension',
        category: 'networking',
        keywords: ['content', 'type', 'mime', 'extension'],
        inputs: [{ name: 'extension', type: 'text', label: 'File Extension', placeholder: 'jpg', required: true }],
        execute: async (inputs) => wrapTool(() => NetworkingUtils.getContentTypeInfo(S(inputs.extension)), { timeoutMs: 1000, label: 'Content-Type' }),
    },
];
