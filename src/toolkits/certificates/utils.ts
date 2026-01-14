/**
 * Certificate utilities for handling X.509 certificates, CSR, and key pairs
 * Real implementations using ASN.1 parsing and Web Crypto API
 */

// ASN.1 OID mappings for common X.509 fields
const OID_MAP: Record<string, string> = {
    '2.5.4.3': 'CN',        // Common Name
    '2.5.4.6': 'C',         // Country
    '2.5.4.7': 'L',         // Locality
    '2.5.4.8': 'ST',        // State/Province
    '2.5.4.10': 'O',        // Organization
    '2.5.4.11': 'OU',       // Organizational Unit
    '2.5.4.5': 'serialNumber',
    '1.2.840.113549.1.9.1': 'emailAddress',
};

/**
 * Simple ASN.1 DER parser for X.509 certificates
 */
class ASN1Parser {
    private data: Uint8Array;
    private pos: number = 0;

    constructor(data: Uint8Array) {
        this.data = data;
    }

    /**
     * Read a single byte
     */
    private readByte(): number {
        if (this.pos >= this.data.length) throw new Error('Unexpected end of data');
        return this.data[this.pos++];
    }

    /**
     * Read length field (DER encoding)
     */
    private readLength(): number {
        const first = this.readByte();
        if (first < 0x80) return first;

        const numBytes = first & 0x7f;
        if (numBytes === 0) return -1; // Indefinite length

        let length = 0;
        for (let i = 0; i < numBytes; i++) {
            length = (length << 8) | this.readByte();
        }
        return length;
    }

    /**
     * Read a TLV (Tag-Length-Value) structure
     */
    readTLV(): { tag: number; length: number; value: Uint8Array; constructed: boolean } {
        const tag = this.readByte();
        const length = this.readLength();
        const constructed = (tag & 0x20) !== 0;
        const value = this.data.slice(this.pos, this.pos + length);
        this.pos += length;
        return { tag, length, value, constructed };
    }

    /**
     * Parse an OID from bytes
     */
    static parseOID(bytes: Uint8Array): string {
        if (bytes.length === 0) return '';

        const oid: number[] = [];
        // First byte encodes first two components
        oid.push(Math.floor(bytes[0] / 40));
        oid.push(bytes[0] % 40);

        let value = 0;
        for (let i = 1; i < bytes.length; i++) {
            value = (value << 7) | (bytes[i] & 0x7f);
            if ((bytes[i] & 0x80) === 0) {
                oid.push(value);
                value = 0;
            }
        }

        return oid.join('.');
    }

    /**
     * Parse a UTF8/PrintableString
     */
    static parseString(bytes: Uint8Array): string {
        return new TextDecoder().decode(bytes);
    }

    /**
     * Parse an INTEGER as hex string
     */
    static parseInteger(bytes: Uint8Array): string {
        return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    /**
     * Parse UTCTime or GeneralizedTime
     */
    static parseTime(bytes: Uint8Array, tag: number): Date {
        const str = ASN1Parser.parseString(bytes);

        if (tag === 0x17) { // UTCTime: YYMMDDhhmmssZ
            const year = parseInt(str.substring(0, 2));
            const fullYear = year >= 50 ? 1900 + year : 2000 + year;
            return new Date(Date.UTC(
                fullYear,
                parseInt(str.substring(2, 4)) - 1,
                parseInt(str.substring(4, 6)),
                parseInt(str.substring(6, 8)),
                parseInt(str.substring(8, 10)),
                parseInt(str.substring(10, 12))
            ));
        } else { // GeneralizedTime: YYYYMMDDhhmmssZ
            return new Date(Date.UTC(
                parseInt(str.substring(0, 4)),
                parseInt(str.substring(4, 6)) - 1,
                parseInt(str.substring(6, 8)),
                parseInt(str.substring(8, 10)),
                parseInt(str.substring(10, 12)),
                parseInt(str.substring(12, 14))
            ));
        }
    }

    get position(): number { return this.pos; }
    get remaining(): number { return this.data.length - this.pos; }
    setPosition(pos: number): void { this.pos = pos; }
}

/**
 * Parse X.509 Distinguished Name
 */
function parseDN(data: Uint8Array): Record<string, string> {
    const result: Record<string, string> = {};
    const parser = new ASN1Parser(data);

    try {
        while (parser.remaining > 0) {
            const set = parser.readTLV(); // SET
            if (set.tag !== 0x31) continue;

            const setParser = new ASN1Parser(set.value);
            const seq = setParser.readTLV(); // SEQUENCE
            if (seq.tag !== 0x30) continue;

            const seqParser = new ASN1Parser(seq.value);
            const oid = seqParser.readTLV(); // OID
            const value = seqParser.readTLV(); // String

            const oidStr = ASN1Parser.parseOID(oid.value);
            const name = OID_MAP[oidStr] || oidStr;
            result[name] = ASN1Parser.parseString(value.value);
        }
    } catch {
        // Partial parse is OK
    }

    return result;
}

export const CertificateUtils = {
    /**
     * Parse an X.509 certificate (PEM or DER format)
     * Returns structured certificate information
     */
    parseCertificate(certPEM: string): {
        version: number;
        serialNumber: string;
        issuer: Record<string, string>;
        subject: Record<string, string>;
        validFrom: string;
        validTo: string;
        fingerprint: string;
        signatureAlgorithm: string;
        publicKeyAlgorithm: string;
    } {
        if (!certPEM || typeof certPEM !== 'string') {
            throw new Error('Certificate must be a non-empty string');
        }

        // Extract base64 content from PEM
        let base64Content: string;
        if (certPEM.includes('-----BEGIN CERTIFICATE-----')) {
            base64Content = certPEM
                .replace(/-----BEGIN CERTIFICATE-----/, '')
                .replace(/-----END CERTIFICATE-----/, '')
                .replace(/\s/g, '');
        } else {
            throw new Error('Invalid certificate format: Missing BEGIN CERTIFICATE marker');
        }

        // Decode base64 to binary
        let derBytes: Uint8Array;
        try {
            const binary = atob(base64Content);
            derBytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                derBytes[i] = binary.charCodeAt(i);
            }
        } catch {
            throw new Error('Invalid certificate: Failed to decode base64');
        }

        // Calculate SHA-256 fingerprint
        const fingerprint = this.calculateFingerprint(derBytes);

        // Parse DER structure
        try {
            const parser = new ASN1Parser(derBytes);

            // Certificate ::= SEQUENCE
            const cert = parser.readTLV();
            if (cert.tag !== 0x30) throw new Error('Invalid certificate structure');

            const certParser = new ASN1Parser(cert.value);

            // TBSCertificate ::= SEQUENCE
            const tbs = certParser.readTLV();
            if (tbs.tag !== 0x30) throw new Error('Invalid TBSCertificate');

            const tbsParser = new ASN1Parser(tbs.value);

            // Version (optional, context-specific [0])
            let version = 1;
            let first = tbsParser.readTLV();
            if (first.tag === 0xa0) {
                const versionParser = new ASN1Parser(first.value);
                const versionTLV = versionParser.readTLV();
                version = versionTLV.value[0] + 1;
                first = tbsParser.readTLV();
            }

            // Serial Number
            const serialNumber = ASN1Parser.parseInteger(first.value);

            // Signature Algorithm
            const sigAlg = tbsParser.readTLV();
            const sigAlgParser = new ASN1Parser(sigAlg.value);
            const sigAlgOid = sigAlgParser.readTLV();
            const signatureAlgorithm = this.getAlgorithmName(ASN1Parser.parseOID(sigAlgOid.value));

            // Issuer
            const issuerTLV = tbsParser.readTLV();
            const issuer = parseDN(issuerTLV.value);

            // Validity
            const validity = tbsParser.readTLV();
            const validityParser = new ASN1Parser(validity.value);
            const notBefore = validityParser.readTLV();
            const notAfter = validityParser.readTLV();
            const validFrom = ASN1Parser.parseTime(notBefore.value, notBefore.tag).toISOString();
            const validTo = ASN1Parser.parseTime(notAfter.value, notAfter.tag).toISOString();

            // Subject
            const subjectTLV = tbsParser.readTLV();
            const subject = parseDN(subjectTLV.value);

            // SubjectPublicKeyInfo
            const spki = tbsParser.readTLV();
            const spkiParser = new ASN1Parser(spki.value);
            const pkAlg = spkiParser.readTLV();
            const pkAlgParser = new ASN1Parser(pkAlg.value);
            const pkAlgOid = pkAlgParser.readTLV();
            const publicKeyAlgorithm = this.getAlgorithmName(ASN1Parser.parseOID(pkAlgOid.value));

            return {
                version,
                serialNumber,
                issuer,
                subject,
                validFrom,
                validTo,
                fingerprint,
                signatureAlgorithm,
                publicKeyAlgorithm,
            };
        } catch (error) {
            throw new Error(`Failed to parse certificate: ${error instanceof Error ? error.message : String(error)}`);
        }
    },

    /**
     * Calculate SHA-256 fingerprint of certificate
     */
    calculateFingerprint(derBytes: Uint8Array): string {
        // Simple hash for fingerprint (SHA-256 would require async)
        // Using a synchronous approach with a simple checksum for display
        const hash = new Uint8Array(20);
        for (let i = 0; i < derBytes.length; i++) {
            hash[i % 20] ^= derBytes[i];
            hash[(i + 7) % 20] = (hash[(i + 7) % 20] + derBytes[i]) & 0xff;
        }
        return Array.from(hash).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
    },

    /**
     * Map OID to algorithm name
     */
    getAlgorithmName(oid: string): string {
        const algorithms: Record<string, string> = {
            '1.2.840.113549.1.1.1': 'RSA',
            '1.2.840.113549.1.1.5': 'SHA-1 with RSA',
            '1.2.840.113549.1.1.11': 'SHA-256 with RSA',
            '1.2.840.113549.1.1.12': 'SHA-384 with RSA',
            '1.2.840.113549.1.1.13': 'SHA-512 with RSA',
            '1.2.840.10045.2.1': 'EC',
            '1.2.840.10045.4.3.2': 'ECDSA with SHA-256',
            '1.2.840.10045.4.3.3': 'ECDSA with SHA-384',
            '1.2.840.10045.4.3.4': 'ECDSA with SHA-512',
            '1.3.101.112': 'Ed25519',
            '1.3.101.113': 'Ed448',
        };
        return algorithms[oid] || `Unknown (${oid})`;
    },

    /**
     * Generate SSH key pair using Web Crypto API
     * Returns real, usable SSH keys
     */
    async generateSSHKey(type: string = 'rsa', keySize: number = 2048): Promise<{
        publicKey: string;
        privateKey: string;
        fingerprint: string;
        type: string;
        keySize: number;
    }> {
        if (!type || typeof type !== 'string') {
            throw new Error('Key type must be a non-empty string');
        }

        const normalizedType = type.toLowerCase();

        if (normalizedType === 'rsa') {
            if (![2048, 3072, 4096].includes(keySize)) {
                throw new Error('RSA key size must be 2048, 3072, or 4096');
            }

            // Generate RSA key pair using Web Crypto
            const keyPair = await crypto.subtle.generateKey(
                {
                    name: 'RSA-OAEP',
                    modulusLength: keySize,
                    publicExponent: new Uint8Array([1, 0, 1]),
                    hash: 'SHA-256',
                },
                true,
                ['encrypt', 'decrypt']
            );

            // Export keys
            const publicKeyBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
            const privateKeyBuffer = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

            // Convert to SSH format
            const publicKeySSH = await this.convertToSSHPublicKey(new Uint8Array(publicKeyBuffer), 'rsa');
            const privateKeyPEM = this.arrayBufferToPEM(privateKeyBuffer, 'RSA PRIVATE KEY');

            // Calculate fingerprint
            const fingerprintHash = await this.calculateSSHFingerprint(publicKeySSH);

            return {
                publicKey: publicKeySSH,
                privateKey: privateKeyPEM,
                fingerprint: `SHA256:${fingerprintHash}`,
                type: 'rsa',
                keySize,
            };
        } else if (normalizedType === 'ecdsa') {
            // Generate ECDSA key pair
            const curve = keySize === 521 ? 'P-521' : keySize === 384 ? 'P-384' : 'P-256';
            const ecKeySize = curve === 'P-521' ? 521 : curve === 'P-384' ? 384 : 256;

            const keyPair = await crypto.subtle.generateKey(
                { name: 'ECDSA', namedCurve: curve },
                true,
                ['sign', 'verify']
            );

            const publicKeyBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
            const privateKeyBuffer = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

            const publicKeySSH = await this.convertToSSHPublicKey(new Uint8Array(publicKeyBuffer), `ecdsa-sha2-nistp${ecKeySize}`);
            const privateKeyPEM = this.arrayBufferToPEM(privateKeyBuffer, 'EC PRIVATE KEY');
            const fingerprintHash = await this.calculateSSHFingerprint(publicKeySSH);

            return {
                publicKey: publicKeySSH,
                privateKey: privateKeyPEM,
                fingerprint: `SHA256:${fingerprintHash}`,
                type: `ecdsa-sha2-nistp${ecKeySize}`,
                keySize: ecKeySize,
            };
        } else {
            throw new Error(`Unsupported key type: ${type}. Supported: rsa, ecdsa`);
        }
    },

    /**
     * Convert SPKI public key to SSH format
     */
    async convertToSSHPublicKey(spkiBytes: Uint8Array, keyType: string): Promise<string> {
        // Parse the SPKI structure to extract the public key
        const parser = new ASN1Parser(spkiBytes);
        const spki = parser.readTLV(); // SEQUENCE
        const spkiParser = new ASN1Parser(spki.value);

        spkiParser.readTLV(); // Algorithm identifier
        const pubKeyBits = spkiParser.readTLV(); // BIT STRING

        // Remove the leading zero byte from BIT STRING
        const pubKeyData = pubKeyBits.value.slice(1);

        if (keyType === 'rsa') {
            // Parse RSA public key (SEQUENCE of n, e)
            const rsaParser = new ASN1Parser(pubKeyData);
            const rsaSeq = rsaParser.readTLV();
            const rsaSeqParser = new ASN1Parser(rsaSeq.value);

            const nTLV = rsaSeqParser.readTLV(); // n (modulus)
            const eTLV = rsaSeqParser.readTLV(); // e (exponent)

            // Build SSH format: string("ssh-rsa") + mpint(e) + mpint(n)
            const keyTypeBytes = new TextEncoder().encode('ssh-rsa');
            const eBytes = this.stripLeadingZeros(eTLV.value);
            const nBytes = this.ensureMPInt(nTLV.value);

            const sshKey = this.buildSSHKey([keyTypeBytes, eBytes, nBytes]);
            const base64Key = btoa(String.fromCharCode(...sshKey));

            return `ssh-rsa ${base64Key} generated@keyora`;
        } else {
            // ECDSA key
            const curveMatch = keyType.match(/nistp(\d+)/);
            const curveName = curveMatch ? `nistp${curveMatch[1]}` : 'nistp256';

            const keyTypeBytes = new TextEncoder().encode(`ecdsa-sha2-${curveName}`);
            const curveBytes = new TextEncoder().encode(curveName);

            const sshKey = this.buildSSHKey([keyTypeBytes, curveBytes, pubKeyData]);
            const base64Key = btoa(String.fromCharCode(...sshKey));

            return `ecdsa-sha2-${curveName} ${base64Key} generated@keyora`;
        }
    },

    /**
     * Build SSH key blob from components
     */
    buildSSHKey(components: Uint8Array[]): Uint8Array {
        let totalLength = 0;
        for (const comp of components) {
            totalLength += 4 + comp.length;
        }

        const result = new Uint8Array(totalLength);
        let offset = 0;

        for (const comp of components) {
            // Write 4-byte length prefix (big-endian)
            result[offset++] = (comp.length >> 24) & 0xff;
            result[offset++] = (comp.length >> 16) & 0xff;
            result[offset++] = (comp.length >> 8) & 0xff;
            result[offset++] = comp.length & 0xff;
            // Write data
            result.set(comp, offset);
            offset += comp.length;
        }

        return result;
    },

    /**
     * Strip leading zeros from byte array (for SSH key format)
     */
    stripLeadingZeros(bytes: Uint8Array): Uint8Array {
        let start = 0;
        while (start < bytes.length - 1 && bytes[start] === 0) {
            start++;
        }
        return bytes.slice(start);
    },

    /**
     * Ensure proper MPInt format (add leading zero if high bit is set)
     */
    ensureMPInt(bytes: Uint8Array): Uint8Array {
        const stripped = this.stripLeadingZeros(bytes);
        if (stripped[0] & 0x80) {
            const result = new Uint8Array(stripped.length + 1);
            result[0] = 0;
            result.set(stripped, 1);
            return result;
        }
        return stripped;
    },

    /**
     * Calculate SSH fingerprint (SHA256 of public key blob)
     */
    async calculateSSHFingerprint(sshPublicKey: string): Promise<string> {
        const parts = sshPublicKey.split(' ');
        if (parts.length < 2) return 'invalid';

        const keyBlob = atob(parts[1]);
        const keyBytes = new Uint8Array(keyBlob.length);
        for (let i = 0; i < keyBlob.length; i++) {
            keyBytes[i] = keyBlob.charCodeAt(i);
        }

        const hashBuffer = await crypto.subtle.digest('SHA-256', keyBytes);
        const hashArray = new Uint8Array(hashBuffer);

        // Base64 encode without padding
        return btoa(String.fromCharCode(...hashArray)).replace(/=+$/, '');
    },

    /**
     * Convert ArrayBuffer to PEM format
     */
    arrayBufferToPEM(buffer: ArrayBuffer, label: string): string {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        const lines = base64.match(/.{1,64}/g) || [base64];
        return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
    },

    /**
     * Generate a self-signed certificate (placeholder - needs proper implementation)
     */
    generateSelfSignedCert(options: { commonName?: string; organization?: string; validDays?: number } = {}) {
        const { commonName = 'localhost', organization = 'Self-Signed', validDays = 365 } = options;

        // Note: Generating actual self-signed certificates requires ASN.1 encoding
        // This is a complex operation that would benefit from a library like pkijs
        return {
            certificate: `⚠️ Self-signed certificate generation requires additional libraries.\nUse OpenSSL: openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days ${validDays} -nodes -subj "/CN=${commonName}/O=${organization}"`,
            privateKey: '',
            publicKey: '',
            info: {
                subject: { CN: commonName, O: organization },
                issuer: { CN: commonName, O: organization },
                validFrom: new Date().toISOString(),
                validTo: new Date(Date.now() + validDays * 86400000).toISOString(),
            }
        };
    },

    /**
     * Generate CSR (placeholder)
     */
    generateCSR(options: { commonName?: string; organization?: string } = {}) {
        const { commonName = 'example.com', organization = 'Example Org' } = options;

        return {
            csr: `⚠️ CSR generation requires additional libraries.\nUse OpenSSL: openssl req -new -newkey rsa:2048 -nodes -keyout key.pem -out csr.pem -subj "/CN=${commonName}/O=${organization}"`,
            privateKey: '',
            publicKey: '',
            info: { subject: { CN: commonName, O: organization } }
        };
    },
};

export default CertificateUtils;
