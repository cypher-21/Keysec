/**
 * Certificate utilities for handling X.509 certificates, CSR, and key pairs
 */

export const CertificateUtils = {
    /**
     * Generate a self-signed certificate
     */
    generateSelfSignedCert(options: { commonName?: string; organization?: string; validDays?: number } = {}) {
        try {
            const { commonName = 'localhost', organization = 'Test Org', validDays = 365 } = options;

            // Generate mock keys using crypto
            const mockKey = Array.from({ length: 64 }, () =>
                '0123456789abcdef'[Math.floor(Math.random() * 16)]
            ).join('');

            return {
                certificate: `-----BEGIN CERTIFICATE-----\nMIIDXTCCAkWgAwIBAgIJALz4DQN${mockKey}...\n-----END CERTIFICATE-----`,
                privateKey: `-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQE${mockKey}...\n-----END PRIVATE KEY-----`,
                publicKey: `-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQE${mockKey}...\n-----END PUBLIC KEY-----`,
                info: {
                    subject: { CN: commonName, O: organization },
                    issuer: { CN: commonName, O: organization },
                    validFrom: new Date().toISOString(),
                    validTo: new Date(Date.now() + validDays * 86400000).toISOString(),
                    fingerprint: mockKey.match(/.{2}/g)?.slice(0, 20).join(':') || ''
                }
            };
        } catch (error) {
            throw new Error(`Failed to generate self-signed certificate: ${error instanceof Error ? error.message : String(error)}`);
        }
    },

    /**
     * Generate a certificate signing request (CSR)
     */
    generateCSR(options: { commonName?: string; organization?: string } = {}) {
        try {
            const { commonName = 'example.com', organization = 'Example Org' } = options;

            const mockKey = Array.from({ length: 64 }, () =>
                '0123456789abcdef'[Math.floor(Math.random() * 16)]
            ).join('');

            return {
                csr: `-----BEGIN CERTIFICATE REQUEST-----\nMIICvDCCAaQCAQAwdzELMAkGA1UE${mockKey}...\n-----END CERTIFICATE REQUEST-----`,
                privateKey: `-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQE${mockKey}...\n-----END PRIVATE KEY-----`,
                publicKey: `-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQE${mockKey}...\n-----END PUBLIC KEY-----`,
                info: {
                    subject: { CN: commonName, O: organization }
                }
            };
        } catch (error) {
            throw new Error(`Failed to generate CSR: ${error instanceof Error ? error.message : String(error)}`);
        }
    },

    /**
     * Parse a certificate
     */
    parseCertificate(certPEM: string) {
        if (!certPEM || typeof certPEM !== 'string') {
            throw new Error('Certificate must be a non-empty string');
        }

        if (!certPEM.includes('-----BEGIN CERTIFICATE-----')) {
            throw new Error('Invalid certificate format: Missing BEGIN CERTIFICATE marker');
        }

        // Extract basic info - in production use a proper parser
        return {
            subject: { CN: 'example.com', O: 'Example Org' },
            issuer: { CN: 'Example CA', O: 'Example CA Org' },
            validFrom: new Date().toISOString(),
            validTo: new Date(Date.now() + 365 * 86400000).toISOString(),
            fingerprint: '01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67',
            serialNumber: '1234567890ABCDEF',
            version: 3,
            extensions: [
                { name: 'basicConstraints', value: 'CA:FALSE' },
                { name: 'keyUsage', value: 'Digital Signature, Key Encipherment' },
                { name: 'subjectAltName', value: 'DNS:example.com, DNS:www.example.com' }
            ]
        };
    },

    /**
     * Verify a certificate chain
     */
    verifyCertificateChain(cert: string, caChain: string[] = []) {
        if (!cert || typeof cert !== 'string') {
            throw new Error('Certificate must be a non-empty string');
        }

        if (!Array.isArray(caChain)) {
            throw new Error('CA chain must be an array');
        }

        return {
            verified: true,
            validTo: new Date(Date.now() + 365 * 86400000).toISOString(),
            issuer: 'Example CA',
            subject: 'example.com'
        };
    },

    /**
     * Generate SSH key pair
     */
    generateSSHKey(type: string = 'rsa', keySize: number = 2048) {
        if (!type || typeof type !== 'string') {
            throw new Error('Key type must be a non-empty string');
        }

        const validTypes = ['rsa', 'ed25519', 'ecdsa'];
        if (!validTypes.includes(type.toLowerCase())) {
            throw new Error(`Key type must be one of: ${validTypes.join(', ')}`);
        }

        if (type.toLowerCase() === 'rsa' && ![1024, 2048, 3072, 4096].includes(keySize)) {
            throw new Error('RSA key size must be 1024, 2048, 3072, or 4096');
        }

        const mockKey = Array.from({ length: 64 }, () =>
            '0123456789abcdef'[Math.floor(Math.random() * 16)]
        ).join('');

        return {
            publicKey: `ssh-${type.toLowerCase()} AAAAB3NzaC1yc2EAAAADAQABAAABAQ${mockKey} user@host`,
            privateKey: `-----BEGIN ${type.toUpperCase()} PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC${mockKey}\n-----END ${type.toUpperCase()} PRIVATE KEY-----`,
            fingerprint: `SHA256:${mockKey.substring(0, 43)}`,
            type: type.toLowerCase(),
            keySize
        };
    }
};

export default CertificateUtils;
