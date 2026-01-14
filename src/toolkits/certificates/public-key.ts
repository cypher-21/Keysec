/**
 * Public Key Cryptography utilities
 * RSA, ECDSA, ECDH implementations using Web Crypto API
 */

export class PublicKeyCrypto {
    /**
     * Generate RSA key pair
     */
    static async generateRSAKeyPair(modulusLength: number = 2048): Promise<{ publicKey: string; privateKey: string }> {
        try {
            const keyPair = await crypto.subtle.generateKey(
                {
                    name: 'RSA-OAEP',
                    modulusLength,
                    publicExponent: new Uint8Array([1, 0, 1]),
                    hash: 'SHA-256',
                },
                true,
                ['encrypt', 'decrypt']
            );

            const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
            const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

            return {
                publicKey: this.arrayBufferToBase64(publicKey),
                privateKey: this.arrayBufferToBase64(privateKey),
            };
        } catch (error) {
            throw new Error(`RSA key generation failed: ${(error as Error).message}`);
        }
    }

    /**
     * RSA Encrypt
     */
    static async rsaEncrypt(plaintext: string, publicKeyBase64: string): Promise<string> {
        try {
            const publicKeyBuffer = this.base64ToArrayBuffer(publicKeyBase64);
            const publicKey = await crypto.subtle.importKey(
                'spki',
                publicKeyBuffer,
                { name: 'RSA-OAEP', hash: 'SHA-256' },
                false,
                ['encrypt']
            );

            const encoder = new TextEncoder();
            const data = encoder.encode(plaintext);
            const encrypted = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, data);

            return this.arrayBufferToBase64(encrypted);
        } catch (error) {
            throw new Error(`RSA encryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * RSA Decrypt
     */
    static async rsaDecrypt(ciphertext: string, privateKeyBase64: string): Promise<string> {
        try {
            const privateKeyBuffer = this.base64ToArrayBuffer(privateKeyBase64);
            const privateKey = await crypto.subtle.importKey(
                'pkcs8',
                privateKeyBuffer,
                { name: 'RSA-OAEP', hash: 'SHA-256' },
                false,
                ['decrypt']
            );

            const encrypted = this.base64ToArrayBuffer(ciphertext);
            const decrypted = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, encrypted);

            const decoder = new TextDecoder();
            return decoder.decode(decrypted);
        } catch (error) {
            throw new Error(`RSA decryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * Generate RSA signing key pair
     */
    static async generateRSASigningKeyPair(modulusLength: number = 2048): Promise<{ publicKey: string; privateKey: string }> {
        try {
            const keyPair = await crypto.subtle.generateKey(
                {
                    name: 'RSA-PSS',
                    modulusLength,
                    publicExponent: new Uint8Array([1, 0, 1]),
                    hash: 'SHA-256',
                },
                true,
                ['sign', 'verify']
            );

            const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
            const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

            return {
                publicKey: this.arrayBufferToBase64(publicKey),
                privateKey: this.arrayBufferToBase64(privateKey),
            };
        } catch (error) {
            throw new Error(`RSA signing key generation failed: ${(error as Error).message}`);
        }
    }

    /**
     * RSA Sign
     */
    static async rsaSign(message: string, privateKeyBase64: string): Promise<string> {
        try {
            const privateKeyBuffer = this.base64ToArrayBuffer(privateKeyBase64);
            const privateKey = await crypto.subtle.importKey(
                'pkcs8',
                privateKeyBuffer,
                { name: 'RSA-PSS', hash: 'SHA-256' },
                false,
                ['sign']
            );

            const encoder = new TextEncoder();
            const data = encoder.encode(message);
            const signature = await crypto.subtle.sign(
                { name: 'RSA-PSS', saltLength: 32 },
                privateKey,
                data
            );

            return this.arrayBufferToBase64(signature);
        } catch (error) {
            throw new Error(`RSA signing failed: ${(error as Error).message}`);
        }
    }

    /**
     * RSA Verify
     */
    static async rsaVerify(message: string, signature: string, publicKeyBase64: string): Promise<boolean> {
        try {
            const publicKeyBuffer = this.base64ToArrayBuffer(publicKeyBase64);
            const publicKey = await crypto.subtle.importKey(
                'spki',
                publicKeyBuffer,
                { name: 'RSA-PSS', hash: 'SHA-256' },
                false,
                ['verify']
            );

            const encoder = new TextEncoder();
            const data = encoder.encode(message);
            const signatureBuffer = this.base64ToArrayBuffer(signature);

            return await crypto.subtle.verify(
                { name: 'RSA-PSS', saltLength: 32 },
                publicKey,
                signatureBuffer,
                data
            );
        } catch (error) {
            throw new Error(`RSA verification failed: ${(error as Error).message}`);
        }
    }

    /**
     * Generate ECDSA key pair
     */
    static async generateECDSAKeyPair(curve: 'P-256' | 'P-384' | 'P-521' = 'P-256'): Promise<{ publicKey: string; privateKey: string }> {
        try {
            const keyPair = await crypto.subtle.generateKey(
                {
                    name: 'ECDSA',
                    namedCurve: curve,
                },
                true,
                ['sign', 'verify']
            );

            const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
            const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

            return {
                publicKey: this.arrayBufferToBase64(publicKey),
                privateKey: this.arrayBufferToBase64(privateKey),
            };
        } catch (error) {
            throw new Error(`ECDSA key generation failed: ${(error as Error).message}`);
        }
    }

    /**
     * ECDSA Sign
     */
    static async ecdsaSign(message: string, privateKeyBase64: string, curve: 'P-256' | 'P-384' | 'P-521' = 'P-256'): Promise<string> {
        try {
            const privateKeyBuffer = this.base64ToArrayBuffer(privateKeyBase64);
            const privateKey = await crypto.subtle.importKey(
                'pkcs8',
                privateKeyBuffer,
                { name: 'ECDSA', namedCurve: curve },
                false,
                ['sign']
            );

            // Use appropriate hash algorithm for the curve
            const hash = curve === 'P-521' ? 'SHA-512' : curve === 'P-384' ? 'SHA-384' : 'SHA-256';

            const encoder = new TextEncoder();
            const data = encoder.encode(message);
            const signature = await crypto.subtle.sign(
                { name: 'ECDSA', hash },
                privateKey,
                data
            );

            return this.arrayBufferToBase64(signature);
        } catch (error) {
            throw new Error(`ECDSA signing failed: ${(error as Error).message}`);
        }
    }

    /**
     * ECDSA Verify
     */
    static async ecdsaVerify(message: string, signature: string, publicKeyBase64: string, curve: 'P-256' | 'P-384' | 'P-521' = 'P-256'): Promise<boolean> {
        try {
            const publicKeyBuffer = this.base64ToArrayBuffer(publicKeyBase64);
            const publicKey = await crypto.subtle.importKey(
                'spki',
                publicKeyBuffer,
                { name: 'ECDSA', namedCurve: curve },
                false,
                ['verify']
            );

            // Use appropriate hash algorithm for the curve
            const hash = curve === 'P-521' ? 'SHA-512' : curve === 'P-384' ? 'SHA-384' : 'SHA-256';

            const encoder = new TextEncoder();
            const data = encoder.encode(message);
            const signatureBuffer = this.base64ToArrayBuffer(signature);

            return await crypto.subtle.verify(
                { name: 'ECDSA', hash },
                publicKey,
                signatureBuffer,
                data
            );
        } catch (error) {
            throw new Error(`ECDSA verification failed: ${(error as Error).message}`);
        }
    }

    /**
     * Generate ECDH key pair for Diffie-Hellman
     */
    static async generateECDHKeyPair(curve: 'P-256' | 'P-384' | 'P-521' = 'P-256'): Promise<{ publicKey: string; privateKey: string }> {
        try {
            const keyPair = await crypto.subtle.generateKey(
                {
                    name: 'ECDH',
                    namedCurve: curve,
                },
                true,
                ['deriveKey', 'deriveBits']
            );

            const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
            const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

            return {
                publicKey: this.arrayBufferToBase64(publicKey),
                privateKey: this.arrayBufferToBase64(privateKey),
            };
        } catch (error) {
            throw new Error(`ECDH key generation failed: ${(error as Error).message}`);
        }
    }

    /**
     * ECDH Derive shared secret
     */
    static async ecdhDeriveSecret(privateKeyBase64: string, publicKeyBase64: string, curve: 'P-256' | 'P-384' | 'P-521' = 'P-256'): Promise<string> {
        try {
            const privateKeyBuffer = this.base64ToArrayBuffer(privateKeyBase64);
            const publicKeyBuffer = this.base64ToArrayBuffer(publicKeyBase64);

            const privateKey = await crypto.subtle.importKey(
                'pkcs8',
                privateKeyBuffer,
                { name: 'ECDH', namedCurve: curve },
                false,
                ['deriveBits']
            );

            const publicKey = await crypto.subtle.importKey(
                'spki',
                publicKeyBuffer,
                { name: 'ECDH', namedCurve: curve },
                false,
                []
            );

            // Use correct bit length based on curve
            const bitLength = curve === 'P-521' ? 528 : curve === 'P-384' ? 384 : 256;

            const sharedSecret = await crypto.subtle.deriveBits(
                { name: 'ECDH', public: publicKey },
                privateKey,
                bitLength
            );

            return this.arrayBufferToHex(sharedSecret);
        } catch (error) {
            throw new Error(`ECDH key derivation failed: ${(error as Error).message}`);
        }
    }

    /**
     * Convert ArrayBuffer to Base64 (chunked for large data)
     */
    private static arrayBufferToBase64(buffer: ArrayBuffer): string {
        const bytes = new Uint8Array(buffer);
        const CHUNK_SIZE = 0x8000;
        const chunks: string[] = [];
        for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
            const chunk = bytes.subarray(i, i + CHUNK_SIZE);
            chunks.push(String.fromCharCode.apply(null, Array.from(chunk)));
        }
        return btoa(chunks.join(''));
    }

    /**
     * Convert Base64 to ArrayBuffer
     */
    private static base64ToArrayBuffer(base64: string): ArrayBuffer {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    /**
     * Convert ArrayBuffer to Hex
     */
    private static arrayBufferToHex(buffer: ArrayBuffer): string {
        return Array.from(new Uint8Array(buffer))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    /**
     * Format key to PEM
     */
    static formatToPEM(key: string, type: 'PUBLIC' | 'PRIVATE'): string {
        const label = type === 'PUBLIC' ? 'PUBLIC KEY' : 'PRIVATE KEY';
        const formatted = key.match(/.{1,64}/g)?.join('\n') || key;
        return `-----BEGIN ${label}-----\n${formatted}\n-----END ${label}-----`;
    }

    /**
     * Parse PEM to Base64
     */
    static parsePEM(pem: string): string {
        return pem
            .replace(/-----BEGIN [^-]+-----/, '')
            .replace(/-----END [^-]+-----/, '')
            .replace(/\s/g, '');
    }
}
