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
        inputs: [{ name: 'code', type: 'number', label: 'Status Code', placeholder: '404', required: true, min: 100, max: 599, validation: { type: 'number', min: 100, max: 599 } }],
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
    // ==================== MAC ADDRESS LOOKUP ====================
    {
        id: 'mac-lookup',
        name: 'MAC Address Lookup',
        description: 'Identify vendor from MAC address',
        category: 'networking',
        keywords: ['mac', 'address', 'vendor', 'oui', 'lookup', 'manufacturer'],
        inputs: [
            { name: 'mac', type: 'text', label: 'MAC Address', placeholder: '00:1A:2B:3C:4D:5E or 001A2B3C4D5E', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            let mac = S(inputs.mac).toUpperCase().replace(/[^0-9A-F]/g, '');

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

            return `📡 MAC Address Lookup\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

MAC Address: ${formatted}
OUI: ${oui.match(/.{2}/g)?.join(':') || oui}

Vendor: ${vendor}

Type: ${isLocal ? '🏠 Locally Administered' : '🌐 Universally Administered'}
Cast: ${isMulticast ? '📢 Multicast' : '👤 Unicast'}

Binary: ${mac.split('').map(c => parseInt(c, 16).toString(2).padStart(4, '0')).join(' ')}`;
        }, { timeoutMs: 2000, label: 'MAC Lookup' }),
    },
    // ==================== IPv6 VALIDATOR ====================
    {
        id: 'ipv6-validator',
        name: 'IPv6 Validator/Converter',
        description: 'Validate and expand/compress IPv6 addresses',
        category: 'networking',
        keywords: ['ipv6', 'ip', 'validate', 'expand', 'compress', 'convert'],
        inputs: [
            { name: 'ip', type: 'text', label: 'IPv6 Address', placeholder: '2001:db8::1 or ::ffff:192.168.1.1', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const input = S(inputs.ip).trim();

            // Validate and parse IPv6
            let expandedGroups: string[] = [];
            let original = input;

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

            return `✅ Valid IPv6 Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Input:      ${original}
Expanded:   ${expanded}
Compressed: ${compressed}

Type: ${addressType}
${ipv4Mapped ? `IPv4: ${ipv4Mapped}` : ''}
Bits: 128`;
        }, { timeoutMs: 2000, label: 'IPv6 Validator' }),
    },
    // ==================== PORT NUMBER LOOKUP ====================
    {
        id: 'port-lookup',
        name: 'Port Number Lookup',
        description: 'Look up common port numbers and services',
        category: 'networking',
        keywords: ['port', 'lookup', 'service', 'tcp', 'udp', 'protocol'],
        inputs: [
            { name: 'port', type: 'number', label: 'Port Number', placeholder: '443', required: true, min: 0, max: 65535 },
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
                return `🔌 Port ${port}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Service: ${info.name}
Protocol: ${info.proto}
Description: ${info.desc}

Range: ${range}`;
            } else {
                return `🔌 Port ${port}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Service: Unknown/Custom
Protocol: TCP/UDP
Description: No standard service assigned

Range: ${range}`;
            }
        }, { timeoutMs: 2000, label: 'Port Lookup' }),
    },
    // ==================== DNS RECORD SIMULATOR ====================
    {
        id: 'dns-record-parser',
        name: 'DNS Record Simulator',
        description: 'Parse and explain DNS record formats',
        category: 'networking',
        keywords: ['dns', 'record', 'parse', 'a', 'aaaa', 'mx', 'txt', 'cname'],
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
            { name: 'value', type: 'text', label: 'Record Value', placeholder: 'e.g. 192.168.1.1', required: true },
            { name: 'domain', type: 'text', label: 'Domain (optional)', placeholder: 'example.com', defaultValue: 'example.com' },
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

            return `📋 DNS Record: ${type}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Domain: ${domain}
Type: ${type}
Value: ${value}

Purpose: ${exp.purpose}
Format: ${exp.format}

Zone File Format:
${domain}.    IN    ${type}    ${value}

Example Value: ${exp.example}`;
        }, { timeoutMs: 2000, label: 'DNS Record' }),
    },
    // ==================== SSL/TLS VERSION CHECKER ====================
    {
        id: 'tls-version-checker',
        name: 'SSL/TLS Version Checker',
        description: 'Explain TLS versions and their security status',
        category: 'networking',
        keywords: ['ssl', 'tls', 'version', 'security', 'https', 'certificate'],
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
                'ssl2': { name: 'SSL 2.0', year: 1995, status: '❌ DEPRECATED', security: 'BROKEN - Severely compromised', ciphers: 'Weak (40-128 bit)', recommendation: 'NEVER USE - Remove immediately' },
                'ssl3': { name: 'SSL 3.0', year: 1996, status: '❌ DEPRECATED', security: 'BROKEN - POODLE vulnerability', ciphers: 'Weak (RC4, DES)', recommendation: 'NEVER USE - Disabled by default in all browsers' },
                'tls10': { name: 'TLS 1.0', year: 1999, status: '⚠️ DEPRECATED', security: 'WEAK - BEAST, CRIME vulnerabilities', ciphers: 'Legacy (RC4, 3DES, AES-CBC)', recommendation: 'Avoid - Most browsers dropped support in 2020' },
                'tls11': { name: 'TLS 1.1', year: 2006, status: '⚠️ DEPRECATED', security: 'WEAK - Better than TLS 1.0 but outdated', ciphers: 'Legacy (3DES, AES-CBC)', recommendation: 'Avoid - Dropped by major browsers in 2020' },
                'tls12': { name: 'TLS 1.2', year: 2008, status: '✅ SUPPORTED', security: 'SECURE - When configured properly', ciphers: 'Modern (AES-GCM, ChaCha20)', recommendation: 'Acceptable - Use with strong cipher suites only' },
                'tls13': { name: 'TLS 1.3', year: 2018, status: '✅ RECOMMENDED', security: 'MOST SECURE - Current standard', ciphers: 'Modern only (AES-GCM, ChaCha20-Poly1305)', recommendation: 'Use this! Faster handshake, perfect forward secrecy' },
            };

            const v = versions[version];

            return `🔒 ${v.name}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Released: ${v.year}
Status: ${v.status}

Security: ${v.security}
Ciphers: ${v.ciphers}

📋 Recommendation:
${v.recommendation}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 Tip: Always use TLS 1.2+ in production
📊 TLS 1.3 is ~100-300ms faster than TLS 1.2`;
        }, { timeoutMs: 2000, label: 'TLS Version' }),
    },
    // ==================== PING/LATENCY ESTIMATOR ====================
    {
        id: 'latency-calculator',
        name: 'Ping/Latency Calculator',
        description: 'Calculate round-trip time and network latency',
        category: 'networking',
        keywords: ['ping', 'latency', 'rtt', 'delay', 'network', 'ms'],
        inputs: [
            { name: 'distance', type: 'number', label: 'Distance (km)', placeholder: '1000', required: true, min: 0 },
            {
                name: 'medium', type: 'select', label: 'Medium', defaultValue: 'fiber', options: [
                    { label: 'Fiber Optic', value: 'fiber' },
                    { label: 'Copper (Ethernet)', value: 'copper' },
                    { label: 'Satellite (LEO)', value: 'leo' },
                    { label: 'Satellite (GEO)', value: 'geo' },
                    { label: 'Wireless (WiFi/4G)', value: 'wireless' },
                ]
            },
            { name: 'hops', type: 'number', label: 'Network Hops', placeholder: '10', defaultValue: 10, min: 1, max: 50 },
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
            if (rtt < 20) quality = '🎮 Excellent for gaming';
            else if (rtt < 50) quality = '✅ Good for real-time apps';
            else if (rtt < 100) quality = '👍 Acceptable for most uses';
            else if (rtt < 200) quality = '⚠️ Noticeable delay';
            else if (rtt < 500) quality = '⚠️ High latency, VoIP issues';
            else quality = '❌ Very high latency';

            return `📡 Latency Calculator\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Input:
• Distance: ${distance.toLocaleString()} km
• Medium: ${medium}
• Hops: ${hops}

Results:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Propagation Delay: ${propagationMs.toFixed(2)} ms
Hop Processing: ${hopDelayMs.toFixed(2)} ms
${base > 0 ? `Medium Overhead: ${base} ms\n` : ''}
One-Way Latency: ${oneWay.toFixed(2)} ms
Round-Trip Time: ${rtt.toFixed(2)} ms

Quality: ${quality}`;
        }, { timeoutMs: 2000, label: 'Latency Calc' }),
    },
    // ==================== NETWORK SPEED CONVERTER ====================
    {
        id: 'network-speed-converter',
        name: 'Network Speed Converter',
        description: 'Convert between network speed units (Mbps, MBps, Gbps)',
        category: 'networking',
        keywords: ['speed', 'bandwidth', 'mbps', 'gbps', 'convert', 'network'],
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true },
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

            const format = (val: number): string => {
                if (val >= 1000000000) return (val / 1000000000).toFixed(3);
                if (val >= 1000000) return (val / 1000000).toFixed(3);
                if (val >= 1000) return (val / 1000).toFixed(3);
                return val.toFixed(3);
            };

            const bpsBytes = bps / 8;

            // Calculate download times for 1GB file
            const onegb = 8 * 1024 * 1024 * 1024; // bits
            const downloadSeconds = onegb / bps;
            const downloadTime = downloadSeconds < 60
                ? `${downloadSeconds.toFixed(1)} seconds`
                : downloadSeconds < 3600
                    ? `${(downloadSeconds / 60).toFixed(1)} minutes`
                    : `${(downloadSeconds / 3600).toFixed(1)} hours`;

            return `🚀 Network Speed Converter\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Input: ${value} ${from}

Bit Rates:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
bps:  ${bps.toLocaleString()}
Kbps: ${(bps / 1000).toFixed(3)}
Mbps: ${(bps / 1000000).toFixed(3)}
Gbps: ${(bps / 1000000000).toFixed(6)}

Byte Rates:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Bps:  ${bpsBytes.toLocaleString()}
KBps: ${(bpsBytes / 1000).toFixed(3)}
MBps: ${(bpsBytes / 1000000).toFixed(3)}
GBps: ${(bpsBytes / 1000000000).toFixed(6)}

⏱️ Time to download 1 GB: ${downloadTime}`;
        }, { timeoutMs: 2000, label: 'Speed Convert' }),
    },
];
