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
    // ==================== URL TOOLS (Most Popular) ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'url-parser',
        name: 'URL Parser',
        description: 'Parse URL into components',
        category: 'networking',
        keywords: ['url', 'parse', 'components', 'decode'],
        recipeCompatible: false,
        inputs: [{ name: 'text', type: 'textarea', label: 'URL', placeholder: 'https://example.com/path?key=value', required: true, validation: { pattern: '^https?:\\/\\/.+', message: 'Must be a valid URL starting with http:// or https://' } }],
        execute: async (inputs) => wrapTool(() => {
            const parsed = NetworkingUtils.parseURL(S(inputs.text));
            return JSON.stringify(parsed, null, 2);
        }, { timeoutMs: 2000, label: 'URL Parse' }),
    },
    {
        primaryInput: 'protocol', inputKind: 'text',
        execution: 'worker',
        id: 'url-builder',
        name: 'URL Builder',
        description: 'Build URL from components',
        category: 'networking',
        keywords: ['url', 'build', 'construct', 'encode'],
        recipeCompatible: false,
        inputs: [
            { name: 'protocol', type: 'text', label: 'Protocol', defaultValue: 'https', placeholder: 'https' },
            { name: 'hostname', type: 'text', label: 'Hostname', placeholder: 'example.com', required: true, validation: { pattern: '^[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', message: 'Invalid hostname format' } },
            { name: 'port', type: 'text', label: 'Port (optional)', placeholder: '8080', validation: { pattern: '^([0-9]{1,4}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$', message: 'Port must be between 0 and 65535' } },
            { name: 'pathname', type: 'text', label: 'Path', placeholder: '/path', validation: { pattern: '^\\/.*', message: 'Path must start with /' } },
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
        primaryInput: 'url', inputKind: 'text',
        execution: 'worker',
        id: 'http-request-builder',
        name: 'HTTP Request Builder',
        description: 'Build raw HTTP requests with custom headers and body',
        category: 'networking',
        keywords: ['http', 'request', 'build', 'raw', 'headers', 'post', 'get', 'api'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'method',
                type: 'select',
                label: 'Method',
                defaultValue: 'GET',
                options: [
                    { label: 'GET', value: 'GET' },
                    { label: 'POST', value: 'POST' },
                    { label: 'PUT', value: 'PUT' },
                    { label: 'DELETE', value: 'DELETE' },
                    { label: 'PATCH', value: 'PATCH' },
                    { label: 'OPTIONS', value: 'OPTIONS' },
                    { label: 'HEAD', value: 'HEAD' },
                ],
            },
            { name: 'url', type: 'text', label: 'URL', placeholder: 'https://example.com/api/users', required: true, validation: { pattern: '^https?:\\/\\/.+', message: 'Must be a valid URL' } },
            { name: 'headers', type: 'textarea', label: 'Headers (one per line)', placeholder: 'Content-Type: application/json\nAuthorization: Bearer xxx' },
            { name: 'body', type: 'textarea', label: 'Request Body', placeholder: '{"key": "value"}' },
            {
                name: 'format',
                type: 'select',
                label: 'Output Format',
                defaultValue: 'raw',
                options: [
                    { label: 'Raw HTTP', value: 'raw' },
                    { label: 'cURL', value: 'curl' },
                    { label: 'Fetch API', value: 'fetch' },
                    { label: 'All Formats', value: 'all' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const method = S(inputs.method, 'GET');
            const urlStr = S(inputs.url);
            const headersStr = S(inputs.headers);
            const body = S(inputs.body);
            const format = S(inputs.format, 'raw');

            if (!urlStr) throw new Error('URL is required');

            let parsedUrl: URL;
            try {
                parsedUrl = new URL(urlStr);
            } catch {
                throw new Error('Invalid URL format');
            }

            // Parse headers
            const headers: Array<[string, string]> = [];
            if (headersStr) {
                for (const line of headersStr.split('\n')) {
                    const colonIdx = line.indexOf(':');
                    if (colonIdx > 0) {
                        headers.push([line.substring(0, colonIdx).trim(), line.substring(colonIdx + 1).trim()]);
                    }
                }
            }

            // Build Raw HTTP
            const buildRaw = () => {
                let raw = `${method} ${parsedUrl.pathname}${parsedUrl.search} HTTP/1.1\r\n`;
                raw += `Host: ${parsedUrl.host}\r\n`;

                for (const [key, value] of headers) {
                    raw += `${key}: ${value}\r\n`;
                }

                if (body && !headers.some(h => h[0].toLowerCase() === 'content-length')) {
                    raw += `Content-Length: ${new TextEncoder().encode(body).length}\r\n`;
                }

                raw += '\r\n';
                if (body) raw += body;

                return raw;
            };

            // Build cURL
            const buildCurl = () => {
                let curl = `curl -X ${method}`;

                for (const [key, value] of headers) {
                    curl += ` \\\n  -H '${key}: ${value}'`;
                }

                if (body) {
                    curl += ` \\\n  -d '${body.replace(/'/g, "\\'")}'`;
                }

                curl += ` \\\n  '${urlStr}'`;

                return curl;
            };

            // Build Fetch
            const buildFetch = () => {
                const headersObj: Record<string, string> = {};
                for (const [key, value] of headers) {
                    headersObj[key] = value;
                }

                const options: Record<string, unknown> = {
                    method,
                };

                if (Object.keys(headersObj).length > 0) {
                    options.headers = headersObj;
                }

                if (body) {
                    options.body = body;
                }

                return `fetch('${urlStr}', ${JSON.stringify(options, null, 2)})
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Error:', error));`;
            };

            let output = `HTTP Request Builder\n\n`;
            output += `Method: ${method}\n`;
            output += `URL: ${urlStr}\n\n`;

            if (format === 'raw' || format === 'all') {
                output += 'Raw HTTP:\n';
                output += buildRaw() + '\n\n';
            }

            if (format === 'curl' || format === 'all') {
                output += 'cURL:\n';
                output += buildCurl() + '\n\n';
            }

            if (format === 'fetch' || format === 'all') {
                output += 'Fetch API:\n';
                output += buildFetch() + '\n';
            }

            return output;
        }, { label: 'HTTP Builder' }),
    },
    // ==================== IP & NETWORK TOOLS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ipv6-validator',
        name: 'IPv6 Validator/Converter',
        description: 'Validate and expand/compress IPv6 addresses',
        category: 'networking',
        keywords: ['ipv6', 'ip', 'validate', 'expand', 'compress', 'convert'],
        inputs: [
            { name: 'text', type: 'text', label: 'IPv6 Address', placeholder: '2001:db8::1 or ::ffff:192.168.1.1', required: true, validation: { pattern: '^[0-9a-fA-F:.]+$', message: 'Invalid IPv6 characters' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const input = S(inputs.text).trim();

            // Validate and parse IPv6
            let expandedGroups: string[] = [];
            const original = input;

            // Check for IPv4-mapped IPv6
            const ipv4Match = input.match(/^(.*::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i);
            let ipv4Mapped = '';
            if (ipv4Match && ipv4Match[2]) {
                ipv4Mapped = ipv4Match[2];
            }

            // Expand :: notation
            if (input.includes('::')) {
                const parts = input.split('::');
                if (parts.length > 2) throw new Error('Invalid IPv6: Multiple "::" found');

                const left = parts[0] ? parts[0].split(':') : [];
                const right = parts[1] ? parts[1].split(':') : [];
                const missing = 8 - left.length - right.length;

                if (missing < 0) throw new Error('Invalid IPv6: Too many groups');

                expandedGroups = [...left, ...Array(missing).fill('0'), ...right];
            } else {
                expandedGroups = input.split(':');
            }

            if (expandedGroups.length !== 8) {
                throw new Error(`Invalid IPv6: Expected 8 groups, got ${expandedGroups.length}`);
            }

            // Validate each group
            for (const group of expandedGroups) {
                if (!/^[0-9a-fA-F]{1,4}$/.test(group) && group !== '0') {
                    throw new Error(`Invalid IPv6 group: "${group}"`);
                }
            }

            // Expand to full form
            const expanded = expandedGroups.map(g => g.padStart(4, '0')).join(':').toLowerCase();

            // Compress to short form
            let compressed = expandedGroups.map(g => g.replace(/^0+/, '') || '0').join(':');
            // Find longest run of zeros
            const zeroRuns = compressed.match(/(^|:)(0:)+0(:|$)/g) || [];
            if (zeroRuns.length > 0) {
                const longest = zeroRuns.reduce((a, b) => a.length > b.length ? a : b);
                compressed = compressed.replace(longest, '::');
                compressed = compressed.replace(/::+/g, '::');
            }

            // Determine type
            let addressType = 'Global Unicast';
            if (expanded.startsWith('fe80')) addressType = 'Link-Local';
            else if (expanded.startsWith('fc') || expanded.startsWith('fd')) addressType = 'Unique Local';
            else if (expanded.startsWith('ff')) addressType = 'Multicast';
            else if (expanded === '0000:0000:0000:0000:0000:0000:0000:0001') addressType = 'Loopback (::1)';
            else if (expanded === '0000:0000:0000:0000:0000:0000:0000:0000') addressType = 'Unspecified (::)';
            else if (expanded.startsWith('0000:0000:0000:0000:0000:ffff')) addressType = 'IPv4-Mapped';
            else if (expanded.startsWith('2001:0db8')) addressType = 'Documentation';

            return `  Valid IPv6 Address\n\nInput:      ${original}\nExpanded:   ${expanded}\nCompressed: ${compressed}\n\nType: ${addressType}\n${ipv4Mapped ? `IPv4: ${ipv4Mapped}` : ''}\nBits: 128`;
        }, { timeoutMs: 2000, label: 'IPv6 Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'cidr-calculator',
        name: 'CIDR Calculator',
        description: 'Calculate subnet information from CIDR notation',
        category: 'networking',
        keywords: ['cidr', 'subnet', 'calculator', 'ip', 'network'],
        inputs: [{ name: 'text', type: 'text', label: 'CIDR', placeholder: '192.168.1.0/24', required: true, validation: { pattern: '^([0-9]{1,3}\\.){3}[0-9]{1,3}\\/([0-9]|[1-2][0-9]|3[0-2])$', message: 'Invalid CIDR format (e.g. 192.168.1.0/24)' } }],
        execute: async (inputs) => wrapTool(() => {
            const info = NetworkingUtils.calculateCIDR(S(inputs.text));
            return `Network: ${info.network}\nBroadcast: ${info.broadcast}\nSubnet Mask: ${info.subnetMask}\nWildcard Mask: ${info.wildcardMask}\nFirst Host: ${info.firstHost}\nLast Host: ${info.lastHost}\nTotal Hosts: ${info.totalHosts}\nUsable Hosts: ${info.usableHosts}\nCIDR: ${info.cidr}`;
        }, { timeoutMs: 2000, label: 'CIDR Calc' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ip-to-binary',
        name: 'IP to Binary',
        description: 'Convert IPv4 address to binary',
        category: 'networking',
        keywords: ['ip', 'binary', 'convert'],
        inputs: [{ name: 'text', type: 'text', label: 'IPv4 Address', placeholder: '192.168.1.1', required: true, validation: { pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$', message: 'Invalid IPv4 address' } }],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.text);
            if (!NetworkingUtils.isValidIPv4(ip)) {
                return 'Enter a valid IPv4 address, e.g., 192.168.1.1';
            }
            return NetworkingUtils.ipv4ToBinary(ip);
        }, { timeoutMs: 1000, label: 'IP to Binary' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ip-to-decimal',
        name: 'IP to Decimal',
        description: 'Convert IPv4 address to decimal',
        category: 'networking',
        keywords: ['ip', 'decimal', 'convert'],
        inputs: [{ name: 'text', type: 'text', label: 'IPv4 Address', placeholder: '192.168.1.1', required: true, validation: { pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$', message: 'Invalid IPv4 address' } }],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.text);
            if (!NetworkingUtils.isValidIPv4(ip)) {
                return 'Enter a valid IPv4 address, e.g., 192.168.1.1';
            }
            return NetworkingUtils.ipv4ToDecimal(ip).toString();
        }, { timeoutMs: 1000, label: 'IP to Decimal' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'mac-lookup',
        name: 'MAC Address Lookup',
        description: 'Identify vendor from MAC address',
        category: 'networking',
        keywords: ['mac', 'address', 'vendor', 'oui', 'lookup', 'manufacturer'],
        informational: true,
        inputs: [
            { name: 'text', type: 'text', label: 'MAC Address', placeholder: '00:1A:2B:3C:4D:5E or 001A2B3C4D5E', required: true, validation: { pattern: '^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})|([0-9A-Fa-f]{12})$', message: 'Invalid MAC address format' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const mac = S(inputs.text).toUpperCase().replace(/[^0-9A-F]/g, '');

            if (mac.length !== 12) {
                throw new Error('Invalid MAC address. Must be 12 hex characters.');
            }

            // Format MAC address
            const formatted = mac.match(/.{2}/g)?.join(':') || mac;
            const oui = mac.slice(0, 6);

            // Common OUI database (subset)
            const vendors: Record<string, string> = {
                '000C29': 'VMware, Inc.',
                '001A2B': 'Ayecom Technology Co., Ltd.',
                '00005E': 'IANA',
                '001B63': 'Apple, Inc.',
                '3C5AB4': 'Google, Inc.',
                'DC2C6E': 'Google, Inc.',
                '00155D': 'Microsoft Corporation',
                '000D3A': 'Microsoft Corporation',
                '001DD8': 'Microsoft Corporation',
                '002248': 'Microsoft Corporation',
                '0050F2': 'Microsoft Corporation',
                '3C970E': 'Intel Corporate',
                '000E0C': 'Intel Corporation',
                'F8B156': 'Dell Inc.',
                '001E4F': 'Dell Inc.',
                '001372': 'Dell Inc.',
                '14187F': 'Samsung Electronics Co.,Ltd',
                '002490': 'Samsung Electronics Co.,Ltd',
                'F0795A': 'Samsung Electronics Co.,Ltd',
                'D89E3F': 'Apple, Inc.',
                'F0D1A9': 'Apple, Inc.',
                '70ECE4': 'Apple, Inc.',
                'A4B197': 'Apple, Inc.',
                'FCFBFB': 'Cisco Systems, Inc',
                '00259C': 'Cisco Systems, Inc',
                '001A30': 'Cisco Systems, Inc',
                'E839DF': 'ARRIS Group, Inc.',
                '001438': 'Hewlett Packard',
                '001560': 'Hewlett Packard',
                '001E0B': 'Hewlett Packard',
                '001CC4': 'Hewlett Packard',
                '00249E': 'TP-LINK TECHNOLOGIES CO.,LTD.',
                '54A050': 'ASUSTek COMPUTER INC.',
                '2C56DC': 'ASUSTek COMPUTER INC.',
                '1C1B0D': 'Giga-Byte Technology Co.,Ltd.',
                'FC4519': 'Amazon Technologies Inc.',
                'AC63BE': 'Amazon Technologies Inc.',
                '740D4B': 'Nvidia',
                'B06EBF': 'TP-LINK TECHNOLOGIES CO.,LTD.',
                '00249B': 'Action Star Enterprise Co., Ltd.',
            };

            const vendor = vendors[oui] || 'Unknown Vendor';
            const isMulticast = (parseInt(mac[1], 16) & 1) === 1;
            const isLocal = (parseInt(mac[1], 16) & 2) === 2;

            return ` MAC Address Lookup\n\nMAC Address: ${formatted}\nOUI: ${oui.match(/.{2}/g)?.join(':') || oui}\n\nVendor: ${vendor}\n\nType: ${isLocal ? 'Locally Administered' : 'Universally Administered'}\nCast: ${isMulticast ? 'Multicast' : 'Unicast'}\n\nBinary: ${mac.split('').map(c => parseInt(c, 16).toString(2).padStart(4, '0')).join(' ')}`;
        }, { timeoutMs: 2000, label: 'MAC Lookup' }),
    },
    // ==================== MAC ADDRESS CONVERTER ====================
    {
        primaryInput: 'mac', inputKind: 'text',
        execution: 'worker',
        id: 'mac-converter',
        name: 'MAC Address Converter',
        description: 'Convert a MAC address between integer, hexadecimal, dot notation and more',
        category: 'networking',
        keywords: ['mac', 'address', 'convert', 'eui48', 'eui64', 'hex', 'dot', 'notation', 'bit-reversed', 'integer'],
        inputs: [
            { name: 'mac', type: 'text', label: 'MAC Address to Convert', placeholder: '00:1A:2B:3C:4D:5E', required: true, validation: { maxLength: 50 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const rawInput = S(inputs.mac).trim();

            // Parse MAC address from various formats
            // Remove common separators and normalize
            let cleaned = rawInput.replace(/[:\-.\s]/g, '').toUpperCase();

            // If input looks like a decimal integer, convert it
            if (/^\d+$/.test(cleaned) && cleaned.length > 12) {
                const bigVal = BigInt(cleaned);
                cleaned = bigVal.toString(16).toUpperCase().padStart(12, '0');
            }

            // If input looks like a hex string prefixed with 0x
            if (cleaned.startsWith('0X')) {
                cleaned = cleaned.slice(2);
            }

            // Validate: must be 12 hex chars (EUI-48) or 16 hex chars (EUI-64)
            if (!/^[0-9A-F]{12}$/.test(cleaned) && !/^[0-9A-F]{16}$/.test(cleaned)) {
                throw new Error('Invalid MAC address. Accepted formats: 00:1A:2B:3C:4D:5E, 00-1A-2B-3C-4D-5E, 001A.2B3C.4D5E, 001A2B3C4D5E, or integer');
            }

            // If 16 hex chars (EUI-64), extract the EUI-48 portion
            const isInputEui64 = cleaned.length === 16;
            const eui48Hex = isInputEui64
                ? cleaned.slice(0, 6) + cleaned.slice(10, 16) // Remove FF:FE in the middle
                : cleaned;

            // Helper: format hex bytes with separator
            const formatBytes = (hex: string, sep: string) => {
                return hex.match(/.{2}/g)!.join(sep);
            };

            // Helper: Cisco dot notation (groups of 4 hex chars)
            const dotNotation = (hex: string) => {
                return hex.match(/.{4}/g)!.join('.').toLowerCase();
            };

            // Helper: bit-reverse each byte (LSB first, for Token Ring / FDDI)
            const bitReverse = (hex: string) => {
                return hex.match(/.{2}/g)!.map(byte => {
                    const num = parseInt(byte, 16);
                    let reversed = 0;
                    for (let i = 0; i < 8; i++) {
                        reversed = (reversed << 1) | ((num >> i) & 1);
                    }
                    return reversed.toString(16).toUpperCase().padStart(2, '0');
                }).join(':');
            };

            // Helper: convert hex to BigInt
            const hexToBigInt = (hex: string) => BigInt('0x' + hex);

            // Build EUI-64 from EUI-48 (insert FF:FE in the middle and toggle U/L bit)
            const eui48Bytes = eui48Hex.match(/.{2}/g)!;
            const firstByteToggled = (parseInt(eui48Bytes[0], 16) ^ 0x02).toString(16).toUpperCase().padStart(2, '0');
            const eui64Hex = firstByteToggled + eui48Bytes[1] + eui48Bytes[2] + 'FFFE' + eui48Bytes[3] + eui48Bytes[4] + eui48Bytes[5];

            // EUI-48 values
            const eui48Colon = formatBytes(eui48Hex, ':');
            const eui48BitReversed = bitReverse(eui48Hex);
            const eui48ByteStr = formatBytes(eui48Hex, '-');
            const eui48Dot = dotNotation(eui48Hex);
            const eui48Int = hexToBigInt(eui48Hex).toString();
            const eui48Base16 = '0x' + eui48Hex;

            // EUI-64 values
            const eui64Colon = formatBytes(eui64Hex, ':');
            const eui64BitReversed = bitReverse(eui64Hex);
            const eui64ByteStr = formatBytes(eui64Hex, '-');
            const eui64Dot = dotNotation(eui64Hex);
            const eui64Int = hexToBigInt(eui64Hex).toString();
            const eui64Base16 = '0x' + eui64Hex;

            // Contained addresses from EUI-64
            const containedMac48 = eui48Colon;
            const containedEui48 = eui48Colon;
            // U/L toggled EUI-48
            const firstByteULToggled = (parseInt(eui48Bytes[0], 16) ^ 0x02).toString(16).toUpperCase().padStart(2, '0');
            const containedEui48Toggled = firstByteULToggled + ':' + eui48Bytes.slice(1).join(':');

            let output = `MAC Address Converter\n\nInput: ${rawInput}\n\nEUI-48\nHexadecimal:      ${eui48Colon}\nBit-reversed:     ${eui48BitReversed}\nByte String:      ${eui48ByteStr}\nDot Notation:     ${eui48Dot}\nInteger:          ${eui48Int}\nBase-16 Integer:  ${eui48Base16}\n\nEUI-64\nHexadecimal:              ${eui64Colon}\nBit-reversed:             ${eui64BitReversed}\nByte String:              ${eui64ByteStr}\nDot Notation:             ${eui64Dot}\nInteger:                  ${eui64Int}\nBase-16 Integer:          ${eui64Base16}\nContained MAC-48:         ${containedMac48}\nContained EUI-48:         ${containedEui48}\nContained EUI-48 (U/L):   ${containedEui48Toggled}`;

            return output;
        }, { timeoutMs: 2000, label: 'MAC Converter' }),
    },
    {
        execution: 'worker',
        id: 'port-lookup',
        name: 'Port Number Lookup',
        description: 'Look up common port numbers and services',
        category: 'networking',
        keywords: ['port', 'lookup', 'service', 'tcp', 'udp', 'protocol'],
        informational: true,
        inputs: [
            { name: 'port', type: 'number', label: 'Port Number', placeholder: '443', required: true, min: 0, max: 65535, validation: { required: true, type: 'number', min: 0, max: 65535, pattern: '^([0-9]{1,4}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$', message: 'Port must be between 0 and 65535' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const port = N(inputs.port);

            if (port < 0 || port > 65535) {
                throw new Error('Port must be between 0 and 65535');
            }

            const ports: Record<number, { name: string; proto: string; desc: string }> = {
                20: { name: 'FTP-DATA', proto: 'TCP', desc: 'FTP data transfer' },
                21: { name: 'FTP', proto: 'TCP', desc: 'FTP control (command)' },
                22: { name: 'SSH', proto: 'TCP', desc: 'Secure Shell' },
                23: { name: 'Telnet', proto: 'TCP', desc: 'Unencrypted text communications' },
                25: { name: 'SMTP', proto: 'TCP', desc: 'Simple Mail Transfer Protocol' },
                53: { name: 'DNS', proto: 'TCP/UDP', desc: 'Domain Name System' },
                67: { name: 'DHCP', proto: 'UDP', desc: 'DHCP Server' },
                68: { name: 'DHCP', proto: 'UDP', desc: 'DHCP Client' },
                69: { name: 'TFTP', proto: 'UDP', desc: 'Trivial File Transfer Protocol' },
                80: { name: 'HTTP', proto: 'TCP', desc: 'Hypertext Transfer Protocol' },
                110: { name: 'POP3', proto: 'TCP', desc: 'Post Office Protocol v3' },
                123: { name: 'NTP', proto: 'UDP', desc: 'Network Time Protocol' },
                143: { name: 'IMAP', proto: 'TCP', desc: 'Internet Message Access Protocol' },
                161: { name: 'SNMP', proto: 'UDP', desc: 'Simple Network Management Protocol' },
                194: { name: 'IRC', proto: 'TCP', desc: 'Internet Relay Chat' },
                443: { name: 'HTTPS', proto: 'TCP', desc: 'HTTP over TLS/SSL' },
                445: { name: 'SMB', proto: 'TCP', desc: 'Server Message Block' },
                465: { name: 'SMTPS', proto: 'TCP', desc: 'SMTP over SSL (deprecated)' },
                514: { name: 'Syslog', proto: 'UDP', desc: 'System Logging' },
                587: { name: 'SMTP', proto: 'TCP', desc: 'SMTP submission (with STARTTLS)' },
                993: { name: 'IMAPS', proto: 'TCP', desc: 'IMAP over SSL' },
                995: { name: 'POP3S', proto: 'TCP', desc: 'POP3 over SSL' },
                1433: { name: 'MSSQL', proto: 'TCP', desc: 'Microsoft SQL Server' },
                1521: { name: 'Oracle', proto: 'TCP', desc: 'Oracle Database' },
                3306: { name: 'MySQL', proto: 'TCP', desc: 'MySQL Database' },
                3389: { name: 'RDP', proto: 'TCP/UDP', desc: 'Remote Desktop Protocol' },
                5432: { name: 'PostgreSQL', proto: 'TCP', desc: 'PostgreSQL Database' },
                5900: { name: 'VNC', proto: 'TCP', desc: 'Virtual Network Computing' },
                6379: { name: 'Redis', proto: 'TCP', desc: 'Redis Database' },
                8080: { name: 'HTTP-ALT', proto: 'TCP', desc: 'HTTP alternate (proxy)' },
                8443: { name: 'HTTPS-ALT', proto: 'TCP', desc: 'HTTPS alternate' },
                27017: { name: 'MongoDB', proto: 'TCP', desc: 'MongoDB Database' },
            };

            const info = ports[port];
            let range = '';
            if (port >= 0 && port <= 1023) range = 'Well-Known (0-1023)';
            else if (port >= 1024 && port <= 49151) range = 'Registered (1024-49151)';
            else range = 'Dynamic/Private (49152-65535)';

            if (info) {
                return `Port ${port}\n\nService: ${info.name}\nProtocol: ${info.proto}\nDescription: ${info.desc}\n\nRange: ${range}`;
            } else {
                return `Port ${port}\n\nService: Unknown/Custom\nProtocol: TCP/UDP\nDescription: No standard service assigned\n\nRange: ${range}`;
            }
        }, { timeoutMs: 2000, label: 'Port Lookup' }),
    },
    {
        primaryInput: 'value', inputKind: 'text',
        execution: 'worker',
        id: 'dns-record-parser',
        name: 'DNS Record Simulator',
        description: 'Parse and explain DNS record formats',
        category: 'networking',
        keywords: ['dns', 'record', 'parse', 'a', 'aaaa', 'mx', 'txt', 'cname'],
        informational: true,
        inputs: [
            {
                name: 'type', type: 'select', label: 'Record Type', defaultValue: 'A', options: [
                    { label: 'A (IPv4 Address)', value: 'A' },
                    { label: 'AAAA (IPv6 Address)', value: 'AAAA' },
                    { label: 'CNAME (Canonical Name)', value: 'CNAME' },
                    { label: 'MX (Mail Exchange)', value: 'MX' },
                    { label: 'TXT (Text)', value: 'TXT' },
                    { label: 'NS (Name Server)', value: 'NS' },
                    { label: 'SOA (Start of Authority)', value: 'SOA' },
                    { label: 'SRV (Service)', value: 'SRV' },
                    { label: 'PTR (Pointer)', value: 'PTR' },
                ]
            },
            { name: 'value', type: 'text', label: 'Record Value', placeholder: 'e.g. 192.168.1.1', required: true, validation: { pattern: '^.+$', message: 'Value is required' } },
            { name: 'domain', type: 'text', label: 'Domain (optional)', placeholder: 'example.com', defaultValue: 'example.com', validation: { pattern: '^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$', message: 'Invalid domain format' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const type = S(inputs.type, 'A');
            const value = S(inputs.value).trim();
            const domain = S(inputs.domain, 'example.com');

            const explanations: Record<string, { purpose: string; format: string; example: string }> = {
                'A': { purpose: 'Maps domain to IPv4 address', format: 'IPv4 address', example: '192.168.1.1' },
                'AAAA': { purpose: 'Maps domain to IPv6 address', format: 'IPv6 address', example: '2001:db8::1' },
                'CNAME': { purpose: 'Alias for another domain', format: 'Fully qualified domain name', example: 'www.example.com' },
                'MX': { purpose: 'Mail server for domain', format: 'priority hostname', example: '10 mail.example.com' },
                'TXT': { purpose: 'Arbitrary text (SPF, DKIM, etc.)', format: 'Quoted text string', example: '"v=spf1 include:_spf.google.com ~all"' },
                'NS': { purpose: 'Authoritative name server', format: 'Name server hostname', example: 'ns1.example.com' },
                'SOA': { purpose: 'Start of authority, zone info', format: 'primary-ns email serial refresh retry expire minimum', example: 'ns1.example.com admin.example.com 2024010101 3600 600 604800 86400' },
                'SRV': { purpose: 'Service location', format: 'priority weight port target', example: '10 5 5060 sip.example.com' },
                'PTR': { purpose: 'Reverse DNS pointer', format: 'Domain name', example: 'server.example.com' },
            };

            const exp = explanations[type];

            return `DNS Record: ${type}\n\nDomain: ${domain}\nType: ${type}\nValue: ${value}\n\nPurpose: ${exp.purpose}\nFormat: ${exp.format}\n\nZone File Format:\n${domain}.    IN    ${type}    ${value}\n\nExample Value: ${exp.example}`;
        }, { timeoutMs: 2000, label: 'DNS Record' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'email-validator',
        name: 'Email Validator',
        description: 'Validate email address (RFC 5322)',
        category: 'networking',
        keywords: ['email', 'validate', 'check', 'rfc'],
        inputs: [{ name: 'text', type: 'text', label: 'Email Address', placeholder: 'user@example.com', required: true, validation: { pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', message: 'Invalid email format' } }],
        execute: async (inputs) => wrapTool(() => {
            const result = NetworkingUtils.validateEmail(S(inputs.text));
            return result.valid ? 'Valid email address' : `Invalid: ${result.reason}`;
        }, { timeoutMs: 1000, label: 'Email Validate' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'domain-validator',
        name: 'Domain Validator',
        description: 'Validate domain name',
        category: 'networking',
        keywords: ['domain', 'validate', 'check', 'dns'],
        inputs: [{ name: 'text', type: 'text', label: 'Domain Name', placeholder: 'example.com', required: true, validation: { pattern: '^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$', message: 'Invalid domain format' } }],
        execute: async (inputs) => wrapTool(() => {
            const result = NetworkingUtils.validateDomain(S(inputs.text));
            return result.valid ? 'Valid domain name' : `Invalid: ${result.reason}`;
        }, { timeoutMs: 1000, label: 'Domain Validate' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'user-agent-parser',
        name: 'User-Agent Parser',
        description: 'Parse User-Agent string',
        category: 'networking',
        keywords: ['user', 'agent', 'parse', 'browser', 'os'],
        inputs: [{ name: 'text', type: 'textarea', label: 'User-Agent', placeholder: 'Mozilla/5.0...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const parsed = NetworkingUtils.parseUserAgent(S(inputs.text));
            return `Browser: ${parsed.browser} ${parsed.version}\nOS: ${parsed.os}\nDevice: ${parsed.device}`;
        }, { timeoutMs: 2000, label: 'UA Parse' }),
    },
    {
        execution: 'worker',
        id: 'http-status-lookup',
        name: 'HTTP Status Code Lookup',
        description: 'Look up HTTP status code information',
        category: 'networking',
        keywords: ['http', 'status', 'code', 'lookup'],
        informational: true,
        inputs: [{ name: 'code', type: 'number', label: 'Status Code', placeholder: '404', required: true, min: 100, max: 599, validation: { required: true, type: 'number', min: 100, max: 599, pattern: '^[1-5][0-9]{2}$', message: 'Must be a valid 3-digit HTTP status code (100-599)' } }],
        execute: async (inputs) => wrapTool(() => {
            const code = N(inputs.code);
            const info = NetworkingUtils.getStatusCodeInfo(code);
            return `${code} ${info.message}\n\nCategory: ${info.category}\nDescription: ${info.description}`;
        }, { timeoutMs: 1000, label: 'Status Lookup' }),
    },
    {
        primaryInput: 'extension', inputKind: 'text',
        execution: 'worker',
        id: 'content-type-lookup',
        name: 'Content-Type Lookup',
        description: 'Get MIME type for file extension',
        category: 'networking',
        keywords: ['content', 'type', 'mime', 'extension'],
        informational: true,
        inputs: [{ name: 'extension', type: 'text', label: 'File Extension', placeholder: 'jpg', required: true, validation: { pattern: '^[a-zA-Z0-9]+$', message: 'Alphanumeric extension only (no dots)' } }],
        execute: async (inputs) => wrapTool(() => NetworkingUtils.getContentTypeInfo(S(inputs.extension)), { timeoutMs: 1000, label: 'Content-Type' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'private-ip-check',
        name: 'Private IP Checker',
        description: 'Check if IP address is private',
        category: 'networking',
        keywords: ['ip', 'private', 'public', 'check'],
        inputs: [{ name: 'text', type: 'text', label: 'IPv4 Address', placeholder: '192.168.1.1', required: true, validation: { pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$', message: 'Invalid IPv4 address' } }],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.text);
            if (!NetworkingUtils.isValidIPv4(ip)) {
                return 'Enter a valid IPv4 address to check';
            }
            const isPrivate = NetworkingUtils.isPrivateIP(ip);
            return isPrivate ? 'Private IP Address' : 'Public IP Address';
        }, { timeoutMs: 1000, label: 'IP Check' }),
    },
    {
        execution: 'worker',
        id: 'latency-calculator',
        name: 'Ping/Latency Calculator',
        description: 'Calculate round-trip time and network latency',
        category: 'networking',
        keywords: ['ping', 'latency', 'rtt', 'delay', 'network', 'ms'],
        informational: true,
        inputs: [
            { name: 'distance', type: 'number', label: 'Distance (km)', placeholder: '1000', required: true, min: 0, max: 1000000000, validation: { required: true, type: 'number', min: 0, max: 1000000000, pattern: '^[0-9]+(\\.[0-9]+)?$', message: 'Must be a positive number' } },
            {
                name: 'medium', type: 'select', label: 'Medium', defaultValue: 'fiber', options: [
                    { label: 'Fiber Optic', value: 'fiber' },
                    { label: 'Copper (Ethernet)', value: 'copper' },
                    { label: 'Satellite (LEO)', value: 'leo' },
                    { label: 'Satellite (GEO)', value: 'geo' },
                    { label: 'Wireless (WiFi/4G)', value: 'wireless' },
                ]
            },
            { name: 'hops', type: 'number', label: 'Network Hops', placeholder: '10', defaultValue: 10, min: 1, max: 50, validation: { required: true, type: 'number', min: 1, max: 50, pattern: '^[1-9][0-9]*$', message: 'Must be an integer between 1 and 50' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const distance = N(inputs.distance, 1000);
            const medium = S(inputs.medium, 'fiber');
            const hops = N(inputs.hops, 10);

            // Speed of light in medium (km/s)
            const speeds: Record<string, number> = {
                'fiber': 200000,  // ~2/3 speed of light
                'copper': 230000, // ~77% speed of light
                'leo': 300000,    // Near light speed (but add satellite delay)
                'geo': 300000,    // Near light speed (but add satellite delay)
                'wireless': 300000, // Radio waves at light speed
            };

            const addedLatency: Record<string, number> = {
                'fiber': 0,
                'copper': 0,
                'leo': 20,    // LEO satellite constellation delay
                'geo': 500,   // GEO satellite is ~36,000km up (4x trip)
                'wireless': 5, // Wireless overhead
            };

            const speed = speeds[medium];
            const base = addedLatency[medium];

            // Calculate propagation delay (one way)
            const propagationMs = (distance / speed) * 1000;

            // Add per-hop processing delay (~0.5-2ms per hop)
            const hopDelayMs = hops * 1.5;

            // Total one-way
            const oneWay = propagationMs + base + hopDelayMs;

            // RTT
            const rtt = oneWay * 2;

            // Quality assessment
            let quality = '';
            if (rtt < 20) quality = 'Excellent for gaming';
            else if (rtt < 50) quality = 'Good for real-time apps';
            else if (rtt < 100) quality = 'Acceptable for most uses';
            else if (rtt < 200) quality = 'Noticeable delay';
            else if (rtt < 500) quality = 'High latency, VoIP issues';
            else quality = 'Very high latency';

            return `Latency Calculator\n\nInput:\n• Distance: ${distance.toLocaleString()} km\n• Medium: ${medium}\n• Hops: ${hops}\n\nResults:\nPropagation Delay: ${propagationMs.toFixed(2)} ms\nHop Processing: ${hopDelayMs.toFixed(2)} ms\n${base > 0 ? `Medium Overhead: ${base} ms\n` : ''}One-Way Latency: ${oneWay.toFixed(2)} ms\nRound-Trip Time: ${rtt.toFixed(2)} ms\n\nQuality: ${quality}`;
        }, { timeoutMs: 2000, label: 'Latency Calc' }),
    },
    {
        execution: 'worker',
        id: 'network-speed-converter',
        name: 'Network Speed Converter',
        description: 'Convert between network speed units (Mbps, MBps, Gbps)',
        category: 'networking',
        keywords: ['speed', 'bandwidth', 'mbps', 'gbps', 'convert', 'network'],
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: 0, max: 1e15, validation: { required: true, type: 'number', min: 0, max: 1e15, pattern: '^[0-9]+(\\.[0-9]+)?$', message: 'Must be a valid positive number' } },
            {
                name: 'from', type: 'select', label: 'From Unit', defaultValue: 'mbps', options: [
                    { label: 'bps (bits/sec)', value: 'bps' },
                    { label: 'Kbps (kilobits/sec)', value: 'kbps' },
                    { label: 'Mbps (megabits/sec)', value: 'mbps' },
                    { label: 'Gbps (gigabits/sec)', value: 'gbps' },
                    { label: 'Bps (bytes/sec)', value: 'Bps' },
                    { label: 'KBps (kilobytes/sec)', value: 'KBps' },
                    { label: 'MBps (megabytes/sec)', value: 'MBps' },
                    { label: 'GBps (gigabytes/sec)', value: 'GBps' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, 100);
            const from = S(inputs.from, 'mbps');

            // Convert to bits per second
            const toBps: Record<string, number> = {
                'bps': 1,
                'kbps': 1000,
                'mbps': 1000000,
                'gbps': 1000000000,
                'Bps': 8,
                'KBps': 8000,
                'MBps': 8000000,
                'GBps': 8000000000,
            };

            const bps = value * toBps[from];
            const bpsBytes = bps / 8;

            // Calculate download times for 1GB file
            const onegb = 8 * 1024 * 1024 * 1024; // bits
            const downloadSeconds = onegb / bps;
            const downloadTime = downloadSeconds < 60
                ? `${downloadSeconds.toFixed(1)} seconds`
                : downloadSeconds < 3600
                    ? `${(downloadSeconds / 60).toFixed(1)} minutes`
                    : `${(downloadSeconds / 3600).toFixed(1)} hours`;

            return `Network Speed Converter\n\nInput: ${value} ${from}\n\nBit Rates:\nbps:  ${bps.toLocaleString()}\nKbps: ${(bps / 1000).toFixed(3)}\nMbps: ${(bps / 1000000).toFixed(3)}\nGbps: ${(bps / 1000000000).toFixed(6)}\n\nByte Rates:\nBps:  ${bpsBytes.toLocaleString()}\nKBps: ${(bpsBytes / 1000).toFixed(3)}\nMBps: ${(bpsBytes / 1000000).toFixed(3)}\nGBps: ${(bpsBytes / 1000000000).toFixed(6)}\n\nTime to download 1 GB: ${downloadTime}`;
        }, { timeoutMs: 2000, label: 'Speed Convert' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'cidr-expander',
        name: 'CIDR to IP List',
        description: 'Expand CIDR notation to list of individual IP addresses',
        category: 'networking',
        keywords: ['cidr', 'ip', 'expand', 'list', 'range', 'subnet', 'pentest'],
        inputs: [
            { name: 'text', type: 'text', label: 'CIDR Notation', placeholder: '192.168.1.0/24', required: true, validation: { pattern: '^([0-9]{1,3}\\.){3}[0-9]{1,3}\\/([0-9]|[1-2][0-9]|3[0-2])$', message: 'Invalid CIDR format' } },
            { name: 'limit', type: 'number', label: 'Max IPs to Show', defaultValue: 65536, min: 1, max: 1000000, validation: { required: true, type: 'number', min: 1, max: 1000000 } },
            { name: 'verbose', type: 'checkbox', label: 'Show Header & Summary', defaultValue: false },
        ],
        execute: async (inputs) => wrapTool(() => {
            const cidr = S(inputs.text).trim();
            const limit = N(inputs.limit, 65536);
            const verbose = inputs.verbose === true;

            const match = cidr.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
            if (!match) {
                throw new Error('Invalid CIDR format. Use format like 192.168.1.0/24');
            }

            const octets = [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseInt(match[4])];
            const prefix = parseInt(match[5]);

            if (octets.some(o => o > 255) || prefix > 32) {
                throw new Error('Invalid IP address or prefix length');
            }

            // Calculate network size
            const hostBits = 32 - prefix;
            const numHosts = Math.pow(2, hostBits);

            // Convert IP to integer
            const ipInt = (octets[0] << 24) + (octets[1] << 16) + (octets[2] << 8) + octets[3];
            const networkMask = ~((1 << hostBits) - 1) >>> 0;
            const networkAddr = (ipInt & networkMask) >>> 0;

            // Generate IPs
            const ips: string[] = [];
            const showCount = Math.min(numHosts, limit);

            for (let i = 0; i < showCount; i++) {
                const addr = (networkAddr + i) >>> 0;
                const ip = [
                    (addr >>> 24) & 255,
                    (addr >>> 16) & 255,
                    (addr >>> 8) & 255,
                    addr & 255
                ].join('.');
                ips.push(ip);
            }

            if (!verbose) {
                // Simple list output
                let output = ips.join('\n');
                if (numHosts > limit) {
                    output += `\n... ${numHosts - limit} more IPs hidden (limit reached)`;
                }
                return output;
            }

            let output = `CIDR Expansion: ${cidr}\n\n`;
            output += `Total IPs: ${numHosts.toLocaleString()}\n`;
            output += `Showing: ${showCount.toLocaleString()}\n\n`;
            output += 'IP Addresses:\n';
            output += ips.join('\n');

            if (numHosts > limit) {
                output += `\n\n... and ${(numHosts - limit).toLocaleString()} more (limit reached)`;
            }

            return output;
        }, { label: 'CIDR Expander' }),
    },

    {
        execution: 'worker',
        id: 'tls-version-checker',
        name: 'SSL/TLS Version Checker',
        description: 'Explain TLS versions and their security status',
        category: 'networking',
        keywords: ['ssl', 'tls', 'version', 'security', 'https', 'certificate'],
        informational: true,
        inputs: [
            {
                name: 'version', type: 'select', label: 'Version', defaultValue: 'tls13', options: [
                    { label: 'SSL 2.0', value: 'ssl2' },
                    { label: 'SSL 3.0', value: 'ssl3' },
                    { label: 'TLS 1.0', value: 'tls10' },
                    { label: 'TLS 1.1', value: 'tls11' },
                    { label: 'TLS 1.2', value: 'tls12' },
                    { label: 'TLS 1.3', value: 'tls13' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const version = S(inputs.version, 'tls13');

            const versions: Record<string, { name: string; year: number; status: string; security: string; ciphers: string; recommendation: string }> = {
                'ssl2': { name: 'SSL 2.0', year: 1995, status: '   DEPRECATED', security: 'BROKEN - Severely compromised', ciphers: 'Weak (40-128 bit)', recommendation: 'NEVER USE - Remove immediately' },
                'ssl3': { name: 'SSL 3.0', year: 1996, status: '   DEPRECATED', security: 'BROKEN - POODLE vulnerability', ciphers: 'Weak (RC4, DES)', recommendation: 'NEVER USE - Disabled by default in all browsers' },
                'tls10': { name: 'TLS 1.0', year: 1999, status: '  DEPRECATED', security: 'WEAK - BEAST, CRIME vulnerabilities', ciphers: 'Legacy (RC4, 3DES, AES-CBC)', recommendation: 'Avoid - Most browsers dropped support in 2020' },
                'tls11': { name: 'TLS 1.1', year: 2006, status: '  DEPRECATED', security: 'WEAK - Better than TLS 1.0 but outdated', ciphers: 'Legacy (3DES, AES-CBC)', recommendation: 'Avoid - Dropped by major browsers in 2020' },
                'tls12': { name: 'TLS 1.2', year: 2008, status: '  SUPPORTED', security: 'SECURE - When configured properly', ciphers: 'Modern (AES-GCM, ChaCha20)', recommendation: 'Acceptable - Use with strong cipher suites only' },
                'tls13': { name: 'TLS 1.3', year: 2018, status: '  RECOMMENDED', security: 'MOST SECURE - Current standard', ciphers: 'Modern only (AES-GCM, ChaCha20-Poly1305)', recommendation: 'Use this! Faster handshake, perfect forward secrecy' },
            };

            const v = versions[version];

            return `${v.name}\n\nReleased: ${v.year}\nStatus: ${v.status}\n\nSecurity: ${v.security}\nCiphers: ${v.ciphers}\n\nRecommendation:\n${v.recommendation}\n\nTip: Always use TLS 1.2+ in production\nTLS 1.3 is ~100-300ms faster than TLS 1.2`;
        }, { timeoutMs: 2000, label: 'TLS Version' }),
    },
];
