import { artifactResult, reportResult } from '@/core/presentation';
/**
 * Networking Toolkit - Tool definitions
 * CIDR calculator, IP conversion, URL parsing, validators, and HTTP utilities
 * 
 * Migrated from lib/tools-extended.ts networkingTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { dnsRecordLine, NetworkingUtils, parseMacAddress } from './utils';
import { formatHttpRequest } from './http-request';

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
        primaryInput: 'hostname', inputKind: 'text',
        execution: 'worker',
        id: 'url-builder',
        name: 'URL Builder',
        description: 'Build URL from components',
        category: 'networking',
        keywords: ['url', 'build', 'construct', 'encode'],
        recipeCompatible: false,
        inputs: [
            { name: 'protocol', type: 'text', label: 'Protocol', defaultValue: 'https', placeholder: 'https' },
            { name: 'hostname', type: 'text', label: 'Hostname', placeholder: 'example.com or [2001:db8::1]', required: true, validation: { maxLength: 253 } },
            { name: 'port', type: 'text', label: 'Port (optional)', placeholder: '8080', validation: { pattern: '^([0-9]{1,4}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$', message: 'Port must be between 0 and 65535' } },
            { name: 'pathname', type: 'text', label: 'Path', placeholder: '/path', validation: { pattern: '^\\/.*', message: 'Path must start with /' } },
            { name: 'params', type: 'textarea', label: 'Query Params (JSON)', placeholder: '{"key": "value"}' },
            { name: 'hash', type: 'text', label: 'Hash', placeholder: '#section' }
        ],
        execute: async (inputs) => wrapTool(() => {
            let params: Record<string, string | string[]> = {};
            if (inputs.params) {
                let parsed: unknown;
                try {
                    parsed = JSON.parse(S(inputs.params));
                } catch {
                    throw new Error('Query parameters must be valid JSON');
                }
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Query parameters must be a JSON object');
                const scalar = (value: unknown) => {
                    if (!['string', 'boolean', 'number'].includes(typeof value) && value !== null) {
                        throw new Error('Query values must be scalars or arrays of scalars');
                    }
                    return value === null ? '' : String(value);
                };
                params = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [
                    key, Array.isArray(value) ? value.map(scalar) : scalar(value),
                ]));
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
            { name: 'headers', sensitive: true, type: 'textarea', label: 'Headers (one per line)', placeholder: 'Content-Type: application/json\nAuthorization: Bearer xxx' },
            { name: 'body', sensitive: true, type: 'textarea', label: 'Request Body', placeholder: '{"key": "value"}' },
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
            return formatHttpRequest(S(inputs.method, 'GET'), S(inputs.url), S(inputs.headers), S(inputs.body), S(inputs.format, 'raw'));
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
            let input = S(inputs.text).trim();
            const tail = input.slice(input.lastIndexOf(':') + 1);
            if (tail.includes('.')) {
                if (!input.includes(':') || !NetworkingUtils.isValidIPv4(tail)) throw new Error('Invalid IPv4 suffix');
                const [a, b, c, d] = tail.split('.').map(Number);
                input = input.slice(0, -tail.length) + `${(a * 256 + b).toString(16)}:${(c * 256 + d).toString(16)}`;
            }
            const halves = input.split('::');
            if (halves.length > 2) throw new Error('Only one IPv6 compression marker is allowed');
            const left = halves[0] ? halves[0].split(':') : [];
            const right = halves[1] ? halves[1].split(':') : [];
            const omitted = 8 - left.length - right.length;
            if (halves.length === 2 ? omitted < 1 : omitted !== 0) throw new Error('Invalid IPv6 group count');
            const groups = [...left, ...Array(omitted).fill('0'), ...right].map(group => {
                if (!/^[0-9a-f]{1,4}$/i.test(group)) throw new Error('Invalid IPv6 group');
                return Number.parseInt(group, 16);
            });

            let bestStart = 0;
            let bestLength = 1;
            for (let i = 0; i < groups.length;) {
                if (groups[i] !== 0) { i++; continue; }
                const start = i;
                while (groups[i] === 0) i++;
                if (i - start > bestLength) { bestStart = start; bestLength = i - start; }
            }
            const words = groups.map(group => group.toString(16));
            const mapped = groups.slice(0, 5).every(group => group === 0) && groups[5] === 0xffff;
            const address = mapped ? [groups[6] >> 8, groups[6] & 255, groups[7] >> 8, groups[7] & 255].join('.') : null;
            const compressed = address ? `::ffff:${address}` : bestLength > 1
                ? words.slice(0, bestStart).join(':') + '::' + words.slice(bestStart + bestLength).join(':')
                : words.join(':');
            const first = groups[0];
            const type = mapped ? 'IPv4-mapped'
                : compressed === '::' ? 'Unspecified'
                : compressed === '::1' ? 'Loopback'
                : (first & 0xffc0) === 0xfe80 ? 'Link-local'
                : (first & 0xfe00) === 0xfc00 ? 'Unique local'
                : (first & 0xff00) === 0xff00 ? 'Multicast'
                : first === 0x2001 && groups[1] === 0x0db8 ? 'Documentation'
                : 'Unicast';
            return reportResult('IPv6 address', {
                Expanded: words.map(word => word.padStart(4, '0')).join(':'),
                Compressed: compressed,
                Type: type,
                ...(address && { IPv4: address }),
            });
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
            return reportResult('IPv4 subnet', {
                Network: info.network,
                ...(info.totalHosts > 2 ? { Broadcast: info.broadcast } : { 'Last address': info.broadcast }),
                'Subnet mask': info.subnetMask,
                'Wildcard mask': info.wildcardMask,
                'First host': info.firstHost,
                'Last host': info.lastHost,
                'Total addresses': info.totalHosts,
                'Usable hosts': info.usableHosts,
                ...(info.totalHosts === 2 ? { Context: 'Point-to-point link' } : {}),
            });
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
                throw new Error('Enter a valid IPv4 address without leading zeros');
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
                throw new Error('Enter a valid IPv4 address without leading zeros');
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
            { name: 'text', type: 'text', label: 'MAC Address', placeholder: '00:1A:2B:3C:4D:5E or 001A2B3C4D5E', required: true, validation: { maxLength: 50 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const mac = parseMacAddress(S(inputs.text));
            if (mac.length !== 12) throw new Error('Vendor lookup requires a 48-bit MAC address');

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

            return reportResult('MAC address', {
                Address: formatted,
                Prefix: oui.match(/.{2}/g)?.join(':') || oui,
                Vendor: isLocal ? 'Locally assigned address' : vendor,
                'Address type': isLocal ? 'Locally administered' : 'Universally administered',
                Cast: isMulticast ? 'Multicast' : 'Unicast',
                Binary: mac.split('').map(char => parseInt(char, 16).toString(2).padStart(4, '0')).join(' '),
            });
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
            { name: 'mac', type: 'text', label: 'MAC Address to Convert', placeholder: '00:1A:2B:3C:4D:5E or dec:255', required: true, validation: { maxLength: 50 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const hex = parseMacAddress(S(inputs.mac), true);
            const bytes = (value: string) => value.match(/.{2}/g)!;
            const toggle = (value: string) => (parseInt(value.slice(0, 2), 16) ^ 2).toString(16).toUpperCase().padStart(2, '0') + value.slice(2);
            const bitReversed = bytes(hex).map(byte => {
                return parseInt(parseInt(byte, 16).toString(2).padStart(8, '0').split('').reverse().join(''), 2)
                    .toString(16).toUpperCase().padStart(2, '0');
            }).join(':');
            const fields: Record<string, string> = {
                Hexadecimal: bytes(hex).join(':'),
                'Bit-reversed': bitReversed,
                'Byte string': bytes(hex).join('-'),
                'Dot notation': hex.match(/.{4}/g)!.join('.').toLowerCase(),
                Decimal: BigInt('0x' + hex).toString(),
                'Base-16 integer': '0x' + hex,
            };
            if (hex.length === 12) {
                const modified = toggle(hex);
                fields['Modified EUI-64'] = bytes(modified.slice(0, 6) + 'FFFE' + modified.slice(6)).join(':');
            } else if (hex.slice(6, 10) === 'FFFE') {
                fields['Possible source EUI-48'] = bytes(toggle(hex.slice(0, 6) + hex.slice(10))).join(':');
            }
            return reportResult(hex.length === 12 ? '48-bit address' : '64-bit address', fields);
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

            if (!Number.isInteger(port) || port < 0 || port > 65535) {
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
                443: { name: 'HTTPS', proto: 'TCP/UDP', desc: 'HTTPS over TCP or QUIC over UDP' },
                445: { name: 'SMB', proto: 'TCP', desc: 'Server Message Block' },
                465: { name: 'Submissions', proto: 'TCP', desc: 'Mail submission over implicit TLS' },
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

            return reportResult(`Port ${port}`, {
                Range: range,
                ...(info ? { Service: info.name, Protocol: info.proto, Description: info.desc } :
                    { Service: port === 0 ? 'Reserved' : 'No entry in the built-in port reference' }),
            });
        }, { timeoutMs: 2000, label: 'Port Lookup' }),
    },
    {
        primaryInput: 'value', inputKind: 'text',
        execution: 'worker',
        id: 'dns-record-parser',
        name: 'DNS Record Simulator',
        description: 'Validate record values and format a DNS zone line locally',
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
            { name: 'domain', type: 'text', label: 'Domain (optional)', placeholder: 'example.com', defaultValue: 'example.com', validation: { maxLength: 254 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const type = S(inputs.type, 'A');
            const value = S(inputs.value).trim();
            const domain = S(inputs.domain).trim() || 'example.com';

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

            const record = dnsRecordLine(domain.trim(), type, value);
            const exp = explanations[type];
            return artifactResult(record, 'DNS record', { Purpose: exp.purpose, Format: exp.format, Example: exp.example });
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
        inputs: [{ name: 'text', type: 'text', label: 'Email Address', placeholder: 'user@example.com', required: true, validation: { maxLength: 254 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = NetworkingUtils.validateEmail(S(inputs.text).trim());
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
        inputs: [{ name: 'text', type: 'text', label: 'Domain Name', placeholder: 'example.com', required: true, validation: { maxLength: 262 } }],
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
            return reportResult('User-agent report', { Browser: parsed.browser, ...(parsed.version ? { Version: parsed.version } : {}), OS: parsed.os, Device: parsed.device });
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
            return reportResult(`${code} ${info.message}`, { Category: info.category, Description: info.description });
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
        inputs: [{ name: 'extension', type: 'text', label: 'File Extension', placeholder: 'jpg', required: true, validation: { pattern: '^\\.?[a-zA-Z0-9]+$', message: 'Enter an alphanumeric extension with an optional leading dot' } }],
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
                throw new Error('Enter a valid IPv4 address without leading zeros');
            }
            const isPrivate = NetworkingUtils.isPrivateIP(ip);
            if (ip.startsWith('127.')) return 'Loopback IPv4 address';
            return isPrivate ? 'Private IPv4 address (RFC 1918)' : 'Outside the RFC 1918 private ranges';
        }, { timeoutMs: 1000, label: 'IP Check' }),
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
            { name: 'verbose', type: 'checkbox', label: 'Show range summary', defaultValue: false },
        ],
        execute: async (inputs) => wrapTool(() => {
            const cidr = S(inputs.text).trim();
            const { info, addresses } = NetworkingUtils.listCIDR(cidr, N(inputs.limit, 65536));
            const output = addresses.join('\n');
            if (inputs.verbose !== true && addresses.length === info.totalHosts) return output;
            return artifactResult(output, 'IP address list', {
                ...(inputs.verbose === true && { CIDR: cidr }),
                'Total addresses': info.totalHosts,
                'Addresses included': addresses.length,
                'Addresses omitted': info.totalHosts - addresses.length,
            });
        }, { label: 'CIDR Expander' }),
    },

];
