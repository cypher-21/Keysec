/**
 * Networking utility functions for IP, URL, email, and HTTP operations
 */

export class NetworkingUtils {
    /**
     * Calculate CIDR subnet information
     */
    static calculateCIDR(cidr: string): {
        network: string;
        broadcast: string;
        subnetMask: string;
        wildcardMask: string;
        firstHost: string;
        lastHost: string;
        totalHosts: number;
        usableHosts: number;
        cidr: string;
    } {
        const [ipStr, prefixStr, extra] = cidr.split('/');
        const prefix = /^\d{1,2}$/.test(prefixStr ?? '') ? Number(prefixStr) : NaN;

        if (extra !== undefined || !this.isValidIPv4(ipStr) || Number.isNaN(prefix) || prefix < 0 || prefix > 32) {
            throw new Error('Invalid CIDR notation');
        }

        const ip = this.ipToNumber(ipStr);
        const mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
        const network = (ip & mask) >>> 0;
        const broadcast = (network | ~mask) >>> 0;
        const wildcardMask = (~mask) >>> 0;

        const totalHosts = Math.pow(2, 32 - prefix);
        const usableHosts = prefix === 32 ? 1 : (prefix === 31 ? 2 : totalHosts - 2);

        return {
            network: this.numberToIp(network),
            broadcast: this.numberToIp(broadcast),
            subnetMask: this.numberToIp(mask),
            wildcardMask: this.numberToIp(wildcardMask),
            firstHost: prefix === 31 || prefix === 32 ? this.numberToIp(network) : this.numberToIp(network + 1),
            lastHost: prefix === 31 || prefix === 32 ? this.numberToIp(broadcast) : this.numberToIp(broadcast - 1),
            totalHosts,
            usableHosts,
            cidr
        };
    }

    static listCIDR(cidr: string, limit: number) {
        const info = this.calculateCIDR(cidr);
        const first = this.ipToNumber(info.network);
        const count = Math.min(info.totalHosts, Math.floor(limit));
        return { info, addresses: Array.from({ length: count }, (_, offset) => this.numberToIp(first + offset)) };
    }

    /**
     * Check if string is valid IPv4 address
     */
    static isValidIPv4(ip: string): boolean {
        const parts = ip.split('.');
        if (parts.length !== 4) return false;

        return parts.every(part => {
            const num = parseInt(part, 10);
            return !isNaN(num) && num >= 0 && num <= 255 && part === num.toString();
        });
    }

    /**
     * Convert IPv4 to binary representation
     */
    static ipv4ToBinary(ip: string): string {
        return ip.split('.')
            .map(octet => parseInt(octet, 10).toString(2).padStart(8, '0'))
            .join('.');
    }

    /**
     * Convert IPv4 to decimal number
     */
    static ipv4ToDecimal(ip: string): number {
        return this.ipToNumber(ip);
    }

    /**
     * Check if IP is private (RFC 1918)
     */
    static isPrivateIP(ip: string): boolean {
        const [first, second] = ip.split('.').map(Number);
        return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
    }

    /**
     * Parse URL into components
     */
    static parseURL(urlStr: string): {
        protocol: string;
        hostname: string;
        port: string;
        pathname: string;
        search: string;
        hash: string;
        params: Record<string, string | string[]>;
    } {
        try {
            const url = parseHttpUrl(urlStr);
            const grouped = new Map<string, string[]>();
            url.searchParams.forEach((value, key) => {
                const values = grouped.get(key) ?? [];
                values.push(value);
                grouped.set(key, values);
            });
            const params = Object.fromEntries([...grouped].map(([key, values]) => [key, values.length === 1 ? values[0] : values]));

            return {
                protocol: url.protocol.replace(':', ''),
                hostname: url.hostname,
                port: url.port,
                pathname: url.pathname,
                search: url.search,
                hash: url.hash,
                params
            };
        } catch {
            throw new Error('Invalid URL format');
        }
    }

    /**
     * Build URL from components
     */
    static buildURL(components: {
        protocol?: string;
        hostname: string;
        port?: string;
        pathname?: string;
        params?: Record<string, string | string[]>;
        hash?: string;
    }): string {
        const protocol = (components.protocol || 'https').toLowerCase().replace(/:$/, '');
        const host = components.hostname.trim();
        if (!/^https?$/.test(protocol)) throw new Error('Protocol must be HTTP or HTTPS');
        if (!host || !/^(?:\[[0-9a-f:.]+\]|[^\s:/?#@%\\]+)$/i.test(host)) throw new Error('Enter a hostname or bracketed IPv6 address');
        const url = parseHttpUrl(`${protocol}://${host}`);
        const port = components.port?.trim();
        if (port) {
            if (!/^\d{1,5}$/.test(port) || Number(port) > 65535) throw new Error('Port must be between 0 and 65535');
            url.port = port;
        }
        if (components.pathname) url.pathname = components.pathname;
        for (const [key, value] of Object.entries(components.params ?? {})) {
            for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, item);
        }
        if (components.hash) url.hash = components.hash;
        return url.href.replace(/\/$/, match => components.pathname || url.search || url.hash ? match : '');
    }

    /**
     * Validate email address (RFC 5322 simplified)
     */
    static validateEmail(email: string): { valid: boolean; reason?: string } {
        const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

        if (!email || typeof email !== 'string') {
            return { valid: false, reason: 'Email is required' };
        }

        if (!emailRegex.test(email)) {
            return { valid: false, reason: 'Invalid email format' };
        }

        const [local, domain] = email.split('@');

        if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
            return { valid: false, reason: 'Dots must separate nonempty parts of the local name' };
        }
        if (email.length > 254) return { valid: false, reason: 'Address exceeds 254 characters' };

        if (local.length > 64) {
            return { valid: false, reason: 'Local part too long (max 64 characters)' };
        }

        if (domain.length > 255) {
            return { valid: false, reason: 'Domain too long (max 255 characters)' };
        }

        return { valid: true };
    }

    /**
     * Validate domain name
     */
    static validateDomain(domain: string): { valid: boolean; reason?: string } {
        if (!domain || typeof domain !== 'string') {
            return { valid: false, reason: 'Domain is required' };
        }

        // Remove protocol if present
        const cleanDomain = domain.trim().replace(/^https?:\/\//i, '').replace(/\.$/, '');

        const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

        if (!domainRegex.test(cleanDomain)) {
            return { valid: false, reason: 'Invalid domain format' };
        }

        if (cleanDomain.length > 253) {
            return { valid: false, reason: 'Domain too long (max 253 characters)' };
        }

        return { valid: true };
    }

    /**
     * Parse User-Agent string (simplified)
     */
    static parseUserAgent(ua: string): {
        browser: string;
        version: string;
        os: string;
        device: string;
    } {
        const result = {
            browser: 'Unknown',
            version: '',
            os: 'Unknown',
            device: 'Desktop'
        };

        const browsers = [
            ['Edge', /(?:EdgA?|EdgiOS|Edge)\/([\d.]+)/],
            ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
            ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
            ['Safari', /Version\/([\d.]+).*Safari/],
        ] as const;
        for (const [browser, pattern] of browsers) {
            const found = ua.match(pattern);
            if (found) {
                result.browser = browser;
                result.version = found[1];
                break;
            }
        }
        if (/Android/.test(ua)) {
            result.os = 'Android';
            result.device = /Mobile/.test(ua) ? 'Mobile' : 'Tablet';
        } else if (/iPhone|iPad|iPod/.test(ua)) {
            result.os = 'iOS';
            result.device = /iPad/.test(ua) ? 'Tablet' : 'Mobile';
        } else if (ua.includes('Windows')) result.os = 'Windows';
        else if (ua.includes('Mac OS X')) result.os = 'macOS';
        else if (ua.includes('Linux')) result.os = 'Linux';

        return result;
    }

    /**
     * Get HTTP status code information
     */
    static getStatusCodeInfo(code: number): {
        message: string;
        category: string;
        description: string;
    } {
        const statusCodes: Record<number, { message: string; description: string }> = {
            // 1xx Informational
            100: { message: 'Continue', description: 'The server has received the request headers and the client should proceed to send the request body' },
            101: { message: 'Switching Protocols', description: 'The server is switching protocols as requested by the client' },
            102: { message: 'Processing', description: 'The server is processing the request but no response is available yet (WebDAV)' },
            103: { message: 'Early Hints', description: 'Used to return some response headers before final HTTP message' },

            // 2xx Success
            200: { message: 'OK', description: 'The request succeeded. The meaning depends on the HTTP method used' },
            201: { message: 'Created', description: 'The request succeeded and a new resource was created as a result' },
            202: { message: 'Accepted', description: 'The request has been received but not yet acted upon. Non-committal response' },
            203: { message: 'Non-Authoritative Information', description: 'The returned metadata is from a local or third-party copy' },
            204: { message: 'No Content', description: 'The request succeeded but there is no content to send back' },
            205: { message: 'Reset Content', description: 'Tells the client to reset the document view' },
            206: { message: 'Partial Content', description: 'Only part of the resource is sent due to a range header from the client' },
            207: { message: 'Multi-Status', description: 'Conveys information about multiple resources (WebDAV)' },
            208: { message: 'Already Reported', description: 'Members of a DAV binding have already been enumerated (WebDAV)' },
            226: { message: 'IM Used', description: 'The server has fulfilled a GET request and applied instance manipulations' },

            // 3xx Redirection
            300: { message: 'Multiple Choices', description: 'The request has more than one possible response' },
            301: { message: 'Moved Permanently', description: 'The URL of the requested resource has been changed permanently' },
            302: { message: 'Found', description: 'The URI of the requested resource has been changed temporarily' },
            303: { message: 'See Other', description: 'The server sent this response to direct the client to get the resource at another URI' },
            304: { message: 'Not Modified', description: 'Used for caching. Response has not been modified, client can use cached version' },
            305: { message: 'Use Proxy', description: 'The requested resource must be accessed through the proxy (deprecated)' },
            307: { message: 'Temporary Redirect', description: 'Same as 302 but the HTTP method must not change when re-requesting' },
            308: { message: 'Permanent Redirect', description: 'Same as 301 but the HTTP method must not change when re-requesting' },

            // 4xx Client Errors
            400: { message: 'Bad Request', description: 'The server cannot process the request due to client error (malformed syntax)' },
            401: { message: 'Unauthorized', description: 'Authentication is required and has failed or has not been provided' },
            402: { message: 'Payment Required', description: 'Reserved for future use. Originally for digital payment systems' },
            403: { message: 'Forbidden', description: 'The client does not have access rights to the content' },
            404: { message: 'Not Found', description: 'The server cannot find the requested resource' },
            405: { message: 'Method Not Allowed', description: 'The request method is not supported for the requested resource' },
            406: { message: 'Not Acceptable', description: 'The server cannot produce a response matching acceptable values' },
            407: { message: 'Proxy Authentication Required', description: 'Authentication is required with the proxy' },
            408: { message: 'Request Timeout', description: 'The server timed out waiting for the request' },
            409: { message: 'Conflict', description: 'The request conflicts with the current state of the server' },
            410: { message: 'Gone', description: 'The requested content has been permanently deleted from the server' },
            411: { message: 'Length Required', description: 'The Content-Length header field is required but not defined' },
            412: { message: 'Precondition Failed', description: 'The server does not meet a precondition in the request headers' },
            413: { message: 'Payload Too Large', description: 'The request entity is larger than limits defined by the server' },
            414: { message: 'URI Too Long', description: 'The URI requested by the client is longer than the server can interpret' },
            415: { message: 'Unsupported Media Type', description: 'The media format of the requested data is not supported by the server' },
            416: { message: 'Range Not Satisfiable', description: 'The range specified by the Range header cannot be fulfilled' },
            417: { message: 'Expectation Failed', description: 'The expectation indicated by the Expect header cannot be met' },
            418: { message: 'Unused', description: 'Historically used for the April Fools teapot response' },
            421: { message: 'Misdirected Request', description: 'The request was directed at a server that cannot produce a response' },
            422: { message: 'Unprocessable Content', description: 'The server understands the content type and syntax but cannot process the instructions' },
            423: { message: 'Locked', description: 'The resource that is being accessed is locked (WebDAV)' },
            424: { message: 'Failed Dependency', description: 'The request failed due to failure of a previous request (WebDAV)' },
            425: { message: 'Too Early', description: 'The server is unwilling to risk processing a request that might be replayed' },
            426: { message: 'Upgrade Required', description: 'The client should upgrade to a different protocol' },
            428: { message: 'Precondition Required', description: 'The server requires the request to be conditional' },
            429: { message: 'Too Many Requests', description: 'The user has sent too many requests in a given time (rate limiting)' },
            431: { message: 'Request Header Fields Too Large', description: 'The server refuses to process due to header fields being too large' },
            451: { message: 'Unavailable For Legal Reasons', description: 'The user requested a resource that cannot be legally provided' },

            // 5xx Server Errors
            500: { message: 'Internal Server Error', description: 'The server has encountered a situation it does not know how to handle' },
            501: { message: 'Not Implemented', description: 'The request method is not supported by the server and cannot be handled' },
            502: { message: 'Bad Gateway', description: 'The server received an invalid response while working as a gateway' },
            503: { message: 'Service Unavailable', description: 'The server is not ready to handle the request (maintenance or overload)' },
            504: { message: 'Gateway Timeout', description: 'The server acting as a gateway did not get a response in time' },
            505: { message: 'HTTP Version Not Supported', description: 'The HTTP version used in the request is not supported by the server' },
            506: { message: 'Variant Also Negotiates', description: 'The server has an internal configuration error' },
            507: { message: 'Insufficient Storage', description: 'The server cannot store the representation needed to complete the request (WebDAV)' },
            508: { message: 'Loop Detected', description: 'The server detected an infinite loop while processing the request (WebDAV)' },
            510: { message: 'Not Extended', description: 'Further extensions to the request are required for the server to fulfill it' },
            511: { message: 'Network Authentication Required', description: 'The client needs to authenticate to gain network access' },
        };

        const info = statusCodes[code] || { message: 'Unknown', description: 'No entry in the built-in status reference' };

        let category = 'Unknown';
        if (code >= 100 && code < 200) category = 'Informational';
        else if (code >= 200 && code < 300) category = 'Success';
        else if (code >= 300 && code < 400) category = 'Redirection';
        else if (code >= 400 && code < 500) category = 'Client Error';
        else if (code >= 500 && code < 600) category = 'Server Error';

        return {
            message: info.message,
            category,
            description: info.description
        };
    }

    /**
     * Get MIME type for file extension
     */
    static getContentTypeInfo(extension: string): string {
        const mimeTypes: Record<string, string> = {
            'html': 'text/html',
            'css': 'text/css',
            'js': 'text/javascript',
            'json': 'application/json',
            'xml': 'application/xml',
            'txt': 'text/plain',
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'gif': 'image/gif',
            'svg': 'image/svg+xml',
            'webp': 'image/webp',
            'pdf': 'application/pdf',
            'zip': 'application/zip',
            'mp3': 'audio/mpeg',
            'mp4': 'video/mp4',
            'webm': 'video/webm',
        };

        const cleanExt = extension.toLowerCase().replace(/^\./, '');
        return Object.hasOwn(mimeTypes, cleanExt) ? mimeTypes[cleanExt] : 'application/octet-stream';
    }

    // Helper methods
    private static ipToNumber(ip: string): number {
        return ip.split('.')
            .reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
    }

    private static numberToIp(num: number): string {
        return [
            (num >>> 24) & 255,
            (num >>> 16) & 255,
            (num >>> 8) & 255,
            num & 255
        ].join('.');
    }
}


export function parseHttpUrl(source: string): URL {
    try {
        const value = source.trim();
        if (!/^https?:\/\//i.test(value) || /[\u0000-\u0020\u007f]/.test(value)) throw new Error();
        return new URL(value);
    } catch {
        throw new Error('Enter a valid HTTP or HTTPS URL');
    }
}

export function parseMacAddress(input: string, allowInteger = false): string {
    const address = input.trim().toUpperCase();
    let hex = address;
    if (/^(?:[0-9A-F]{2}:){5}(?:[0-9A-F]{2}:){0,2}[0-9A-F]{2}$/.test(address) ||
        /^(?:[0-9A-F]{2}-){5}(?:[0-9A-F]{2}-){0,2}[0-9A-F]{2}$/.test(address) ||
        /^(?:[0-9A-F]{4}\.){2,3}[0-9A-F]{4}$/.test(address)) {
        hex = address.replace(/[:.-]/g, '');
    } else if (address.startsWith('0X')) {
        hex = address.slice(2);
    } else if (allowInteger && (/^DEC:\d+$/.test(address) || (/^\d+$/.test(address) && ![12, 16].includes(address.length)))) {
        const integer = BigInt(address.replace(/^DEC:/, ''));
        hex = integer.toString(16).toUpperCase().padStart(integer <= 0xFFFFFFFFFFFFn ? 12 : 16, '0');
    }
    if (!/^(?:[0-9A-F]{12}|[0-9A-F]{16})$/.test(hex)) throw new Error('Enter a valid 48-bit or 64-bit MAC address');
    return hex;
}

function isDnsName(input: string): boolean {
    const name = input.replace(/\.$/, '');
    return name.length > 0 && name.length <= 253 &&
        name.split('.').every(label => /^[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?$/i.test(label));
}

export function dnsRecordLine(owner: string, type: string, input: string): string {
    if (!isDnsName(owner)) throw new Error('Enter a valid DNS owner name');
    if (!input || /[\x00-\x1f\x7f]/.test(input)) throw new Error('Enter a single-line DNS record value');
    const parts = input.split(/\s+/);
    const unsigned = (part: string, max: number) => /^\d+$/.test(part) && Number(part) <= max;
    let value = input;
    let valid: boolean;
    switch (type) {
        case 'A': valid = NetworkingUtils.isValidIPv4(input); break;
        case 'AAAA':
            valid = /^[0-9a-f:.]+$/i.test(input) && input.includes(':') && URL.canParse(`http://[${input}]`);
            break;
        case 'CNAME':
        case 'NS':
        case 'PTR': valid = isDnsName(input); break;
        case 'MX': valid = parts.length === 2 && unsigned(parts[0], 65535) && (isDnsName(parts[1]) || parts[1] === '.'); break;
        case 'SRV': valid = parts.length === 4 && parts.slice(0, 3).every(part => unsigned(part, 65535)) && (isDnsName(parts[3]) || parts[3] === '.'); break;
        case 'SOA': valid = parts.length === 7 && parts.slice(0, 2).every(isDnsName) && parts.slice(2).every(part => unsigned(part, 4294967295)); break;
        case 'TXT':
            value = /^"(?:[^"\\]|\\.)*"$/.test(input) ? input : `"${input.replace(/[\\"]/g, '\\$&')}"`;
            valid = new TextEncoder().encode(value.slice(1, -1)).length <= 255;
            break;
        default: valid = false;
    }
    if (!valid) throw new Error(`Invalid value for a ${type} record`);
    const targetIndex = ['CNAME', 'NS', 'PTR'].includes(type) ? 0 : type === 'MX' ? 1 : type === 'SRV' ? 3 : -1;
    if (targetIndex >= 0 || type === 'SOA') {
        const indices = type === 'SOA' ? [0, 1] : [targetIndex];
        for (const index of indices) if (!parts[index].endsWith('.')) parts[index] += '.';
        value = parts.join(' ');
    }
    return `${owner.replace(/\.$/, '')}.	IN	${type}	${value}`;
}
