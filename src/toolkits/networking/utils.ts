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
        const [ipStr, prefixStr] = cidr.split('/');
        const prefix = parseInt(prefixStr, 10);

        if (!this.isValidIPv4(ipStr) || isNaN(prefix) || prefix < 0 || prefix > 32) {
            throw new Error('Invalid CIDR notation');
        }

        const ip = this.ipToNumber(ipStr);
        const mask = (0xFFFFFFFF << (32 - prefix)) >>> 0;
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
        const num = this.ipToNumber(ip);

        // 10.0.0.0/8
        if ((num & 0xFF000000) === 0x0A000000) return true;

        // 172.16.0.0/12
        if ((num & 0xFFF00000) === 0xAC100000) return true;

        // 192.168.0.0/16
        if ((num & 0xFFFF0000) === 0xC0A80000) return true;

        // 127.0.0.0/8 (loopback)
        if ((num & 0xFF000000) === 0x7F000000) return true;

        return false;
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
        params: Record<string, string>;
    } {
        try {
            const url = new URL(urlStr);
            const params: Record<string, string> = {};

            url.searchParams.forEach((value, key) => {
                params[key] = value;
            });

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
        params?: Record<string, string>;
        hash?: string;
    }): string {
        const protocol = components.protocol || 'https';
        let url = `${protocol}://${components.hostname}`;

        if (components.port) {
            url += `:${components.port}`;
        }

        if (components.pathname) {
            url += components.pathname.startsWith('/') ? components.pathname : `/${components.pathname}`;
        }

        if (components.params && Object.keys(components.params).length > 0) {
            const searchParams = new URLSearchParams(components.params);
            url += `?${searchParams.toString()}`;
        }

        if (components.hash) {
            url += components.hash.startsWith('#') ? components.hash : `#${components.hash}`;
        }

        return url;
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
        const cleanDomain = domain.replace(/^https?:\/\//, '');

        const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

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

        // Browser detection
        if (ua.includes('Chrome') && !ua.includes('Edg')) {
            result.browser = 'Chrome';
            const match = ua.match(/Chrome\/(\d+\.\d+)/);
            if (match) result.version = match[1];
        } else if (ua.includes('Firefox')) {
            result.browser = 'Firefox';
            const match = ua.match(/Firefox\/(\d+\.\d+)/);
            if (match) result.version = match[1];
        } else if (ua.includes('Safari') && !ua.includes('Chrome')) {
            result.browser = 'Safari';
            const match = ua.match(/Version\/(\d+\.\d+)/);
            if (match) result.version = match[1];
        } else if (ua.includes('Edg')) {
            result.browser = 'Edge';
            const match = ua.match(/Edg\/(\d+\.\d+)/);
            if (match) result.version = match[1];
        }

        // OS detection
        if (ua.includes('Windows')) {
            result.os = 'Windows';
        } else if (ua.includes('Mac OS X')) {
            result.os = 'macOS';
        } else if (ua.includes('Linux')) {
            result.os = 'Linux';
        } else if (ua.includes('Android')) {
            result.os = 'Android';
            result.device = 'Mobile';
        } else if (ua.includes('iPhone') || ua.includes('iPad')) {
            result.os = 'iOS';
            result.device = ua.includes('iPad') ? 'Tablet' : 'Mobile';
        }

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
            200: { message: 'OK', description: 'The request succeeded' },
            201: { message: 'Created', description: 'The request succeeded and a new resource was created' },
            204: { message: 'No Content', description: 'The request succeeded but returns no content' },
            301: { message: 'Moved Permanently', description: 'The resource has been permanently moved' },
            302: { message: 'Found', description: 'The resource has been temporarily moved' },
            304: { message: 'Not Modified', description: 'The resource has not been modified' },
            400: { message: 'Bad Request', description: 'The server cannot process the request' },
            401: { message: 'Unauthorized', description: 'Authentication is required' },
            403: { message: 'Forbidden', description: 'The server refuses to authorize the request' },
            404: { message: 'Not Found', description: 'The requested resource was not found' },
            500: { message: 'Internal Server Error', description: 'The server encountered an error' },
            502: { message: 'Bad Gateway', description: 'The server received an invalid response' },
            503: { message: 'Service Unavailable', description: 'The server is temporarily unavailable' },
        };

        const info = statusCodes[code] || { message: 'Unknown', description: 'Unknown status code' };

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
            'js': 'application/javascript',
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
        return mimeTypes[cleanExt] || 'application/octet-stream';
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
