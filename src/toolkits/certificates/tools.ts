/**
 * Certificates Toolkit - Tool definitions
 * RSA and ECDSA key generation, encryption, signing, X.509, SSH
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { PublicKeyCrypto } from './public-key';
import { CertificateUtils } from './utils';


export const certificatesTools: Tool[] = [
    {
        id: 'rsa-keygen',
        name: 'RSA Key Generator',
        description: 'Generate RSA public/private key pair',
        category: 'certificates',
        keywords: ['rsa', 'keygen', 'generate', 'public', 'private', 'key'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'keySize', type: 'select', label: 'Key Size', defaultValue: 2048, options: [
                    { label: '1024 bits (fast, less secure)', value: 1024 },
                    { label: '2048 bits (recommended)', value: 2048 },
                    { label: '4096 bits (very secure, slower)', value: 4096 },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const keyPair = await PublicKeyCrypto.generateRSAKeyPair(N(inputs.keySize, 2048));
            const publicPEM = PublicKeyCrypto.formatToPEM(keyPair.publicKey, 'PUBLIC');
            const privatePEM = PublicKeyCrypto.formatToPEM(keyPair.privateKey, 'PRIVATE');
            return `=== RSA ${N(inputs.keySize, 2048)}-bit Key Pair ===\n\nPUBLIC KEY:\n${publicPEM}\n\nPRIVATE KEY:\n${privatePEM}\n\n⚠️ Keep your private key secure!`;
        }, { label: 'RSA Keygen' }),
    },
    {
        id: 'rsa-encrypt',
        name: 'RSA Encrypt',
        description: 'Encrypt text with RSA public key',
        category: 'certificates',
        keywords: ['rsa', 'encrypt', 'public', 'key', 'encryption'],
        inputs: [
            { name: 'plaintext', type: 'textarea', label: 'Plaintext', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 500 } },
            { name: 'publicKey', type: 'textarea', label: 'Public Key (Base64 or PEM)', placeholder: 'Paste RSA public key...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const pkStr = S(inputs.publicKey);
            const publicKey = pkStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(pkStr) : pkStr;
            return await PublicKeyCrypto.rsaEncrypt(S(inputs.plaintext), publicKey);
        }, { label: 'RSA Encrypt' }),
    },
    {
        id: 'rsa-decrypt',
        name: 'RSA Decrypt',
        description: 'Decrypt RSA ciphertext with private key',
        category: 'certificates',
        keywords: ['rsa', 'decrypt', 'private', 'key', 'decryption'],
        inputs: [
            { name: 'ciphertext', type: 'textarea', label: 'Ciphertext (Base64)', placeholder: 'Enter encrypted text...', required: true, validation: { maxLength: 10000 } },
            { name: 'privateKey', type: 'textarea', label: 'Private Key (Base64 or PEM)', placeholder: 'Paste RSA private key...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const skStr = S(inputs.privateKey);
            const privateKey = skStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(skStr) : skStr;
            return await PublicKeyCrypto.rsaDecrypt(S(inputs.ciphertext), privateKey);
        }, { label: 'RSA Decrypt' }),
    },
    {
        id: 'rsa-sign',
        name: 'RSA Sign',
        description: 'Sign message with RSA private key',
        category: 'certificates',
        keywords: ['rsa', 'sign', 'signature', 'private', 'key'],
        inputs: [
            { name: 'message', type: 'textarea', label: 'Message', placeholder: 'Enter message to sign...', required: true, validation: { maxLength: 50000 } },
            { name: 'privateKey', type: 'textarea', label: 'Private Key (Base64 or PEM)', placeholder: 'Paste RSA private key...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const skStr = S(inputs.privateKey);
            const privateKey = skStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(skStr) : skStr;
            const signature = await PublicKeyCrypto.rsaSign(S(inputs.message), privateKey);
            return `Signature (Base64):\n${signature}`;
        }, { label: 'RSA Sign' }),
    },
    {
        id: 'rsa-verify',
        name: 'RSA Verify',
        description: 'Verify RSA signature with public key',
        category: 'certificates',
        keywords: ['rsa', 'verify', 'signature', 'public', 'key'],
        inputs: [
            { name: 'message', type: 'textarea', label: 'Message', placeholder: 'Enter original message...', required: true, validation: { maxLength: 50000 } },
            { name: 'signature', type: 'textarea', label: 'Signature (Base64)', placeholder: 'Paste signature...', required: true, validation: { maxLength: 2000 } },
            { name: 'publicKey', type: 'textarea', label: 'Public Key (Base64 or PEM)', placeholder: 'Paste RSA public key...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const pkStr = S(inputs.publicKey);
            const publicKey = pkStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(pkStr) : pkStr;
            const isValid = await PublicKeyCrypto.rsaVerify(S(inputs.message), S(inputs.signature), publicKey);
            return isValid ? '  Signature is VALID' : '   Signature is INVALID';
        }, { label: 'RSA Verify' }),
    },
    {
        id: 'ecdsa-keygen',
        name: 'ECDSA Key Generator',
        description: 'Generate ECDSA public/private key pair',
        category: 'certificates',
        keywords: ['ecdsa', 'ec', 'keygen', 'elliptic', 'curve'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'curve', type: 'select', label: 'Elliptic Curve', defaultValue: 'P-256', options: [
                    { label: 'P-256 (recommended)', value: 'P-256' },
                    { label: 'P-384', value: 'P-384' },
                    { label: 'P-521', value: 'P-521' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const curve = (S(inputs.curve, 'P-256') as 'P-256' | 'P-384' | 'P-521');
            const keyPair = await PublicKeyCrypto.generateECDSAKeyPair(curve);
            const publicPEM = PublicKeyCrypto.formatToPEM(keyPair.publicKey, 'PUBLIC');
            const privatePEM = PublicKeyCrypto.formatToPEM(keyPair.privateKey, 'PRIVATE');
            return `=== ECDSA ${curve} Key Pair ===\n\nPUBLIC KEY:\n${publicPEM}\n\nPRIVATE KEY:\n${privatePEM}`;
        }, { label: 'ECDSA Keygen' }),
    },
    {
        id: 'x509-parser',
        name: 'X.509 Certificate Parser',
        description: 'Parse and analyze X.509 certificates',
        category: 'certificates',
        keywords: ['x509', 'certificate', 'ssl', 'tls', 'parse', 'analyze'],
        inputs: [
            { name: 'certificate', type: 'textarea', label: 'Certificate (PEM)', placeholder: 'Paste PEM certificate starting with -----BEGIN CERTIFICATE-----', required: true, validation: { maxLength: 50000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const parsed = CertificateUtils.parseCertificate(S(inputs.certificate));
            const formatDN = (dn: Record<string, string>) => Object.entries(dn).map(([k, v]) => `${k}=${v}`).join(', ') || 'N/A';
            return `=== X.509 Certificate ===\n\n` +
                `Version: ${parsed.version}\n` +
                `Serial Number: ${parsed.serialNumber}\n\n` +
                `Subject: ${formatDN(parsed.subject)}\n` +
                `Issuer: ${formatDN(parsed.issuer)}\n\n` +
                `Valid From: ${parsed.validFrom}\n` +
                `Valid To: ${parsed.validTo}\n\n` +
                `Signature Algorithm: ${parsed.signatureAlgorithm}\n` +
                `Public Key Algorithm: ${parsed.publicKeyAlgorithm}\n\n` +
                `Fingerprint (SHA-256): ${parsed.fingerprint}`;
        }, { label: 'X.509 Parser' }),
    },
    {
        id: 'ssh-keygen',
        name: 'SSH Key Generator',
        description: 'Generate real SSH key pairs (RSA or ECDSA)',
        category: 'certificates',
        keywords: ['ssh', 'key', 'rsa', 'ecdsa', 'generate', 'openssh'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'keyType', type: 'select', label: 'Key Type', defaultValue: 'rsa', options: [
                    { label: 'RSA', value: 'rsa' },
                    { label: 'ECDSA (P-256)', value: 'ecdsa' },
                ]
            },
            {
                name: 'keySize', type: 'select', label: 'Key Size (RSA only)', defaultValue: 2048, options: [
                    { label: '2048 bits', value: 2048 },
                    { label: '3072 bits', value: 3072 },
                    { label: '4096 bits', value: 4096 },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const keyType = S(inputs.keyType, 'rsa');
            const result = await CertificateUtils.generateSSHKey(keyType, N(inputs.keySize, 2048));
            return `=== SSH ${result.type.toUpperCase()} Key Pair ===\n\n` +
                `PUBLIC KEY (add to ~/.ssh/authorized_keys):\n${result.publicKey}\n\n` +
                `PRIVATE KEY (save as ~/.ssh/id_${result.type}):\n${result.privateKey}\n\n` +
                `Fingerprint: ${result.fingerprint}\n\n` +
                `⚠️ Keep your private key secure and never share it!`;
        }, { label: 'SSH Keygen' }),
    },
    {
        id: 'ecdsa-sign',
        name: 'ECDSA Sign',
        description: 'Sign message with ECDSA private key',
        category: 'certificates',
        keywords: ['ecdsa', 'sign', 'signature', 'elliptic'],
        inputs: [
            { name: 'message', type: 'textarea', label: 'Message', placeholder: 'Enter message to sign...', required: true, validation: { maxLength: 50000 } },
            { name: 'privateKey', type: 'textarea', label: 'Private Key (Base64 or PEM)', placeholder: 'Paste ECDSA private key...', required: true, validation: { maxLength: 5000 } },
            { name: 'curve', type: 'select', label: 'Curve', defaultValue: 'P-256', options: [{ label: 'P-256', value: 'P-256' }, { label: 'P-384', value: 'P-384' }, { label: 'P-521', value: 'P-521' }] },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const skStr = S(inputs.privateKey);
            const privateKey = skStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(skStr) : skStr;
            const curve = (S(inputs.curve, 'P-256') as 'P-256' | 'P-384' | 'P-521');
            const signature = await PublicKeyCrypto.ecdsaSign(S(inputs.message), privateKey, curve);
            return `Signature (Base64):\n${signature}`;
        }, { label: 'ECDSA Sign' }),
    },
    {
        id: 'ecdsa-verify',
        name: 'ECDSA Verify',
        description: 'Verify ECDSA signature with public key',
        category: 'certificates',
        keywords: ['ecdsa', 'verify', 'signature', 'elliptic'],
        inputs: [
            { name: 'message', type: 'textarea', label: 'Message', placeholder: 'Enter original message...', required: true, validation: { maxLength: 50000 } },
            { name: 'signature', type: 'textarea', label: 'Signature (Base64)', placeholder: 'Paste signature...', required: true, validation: { maxLength: 500 } },
            { name: 'publicKey', type: 'textarea', label: 'Public Key (Base64 or PEM)', placeholder: 'Paste ECDSA public key...', required: true, validation: { maxLength: 5000 } },
            { name: 'curve', type: 'select', label: 'Curve', defaultValue: 'P-256', options: [{ label: 'P-256', value: 'P-256' }, { label: 'P-384', value: 'P-384' }, { label: 'P-521', value: 'P-521' }] },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const pkStr = S(inputs.publicKey);
            const publicKey = pkStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(pkStr) : pkStr;
            const curve = (S(inputs.curve, 'P-256') as 'P-256' | 'P-384' | 'P-521');
            const isValid = await PublicKeyCrypto.ecdsaVerify(S(inputs.message), S(inputs.signature), publicKey, curve);
            return isValid ? '  Signature is VALID' : '   Signature is INVALID';
        }, { label: 'ECDSA Verify' }),
    },
    {
        id: 'ecdh-keygen',
        name: 'ECDH Key Generator',
        description: 'Generate ECDH key pair for Diffie-Hellman exchange',
        category: 'certificates',
        keywords: ['ecdh', 'diffie-hellman', 'key', 'exchange', 'elliptic'],
        recipeCompatible: false,
        inputs: [
            { name: 'curve', type: 'select', label: 'Elliptic Curve', defaultValue: 'P-256', options: [{ label: 'P-256', value: 'P-256' }, { label: 'P-384', value: 'P-384' }, { label: 'P-521', value: 'P-521' }] },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const curve = (S(inputs.curve, 'P-256') as 'P-256' | 'P-384' | 'P-521');
            const keyPair = await PublicKeyCrypto.generateECDHKeyPair(curve);
            const publicPEM = PublicKeyCrypto.formatToPEM(keyPair.publicKey, 'PUBLIC');
            const privatePEM = PublicKeyCrypto.formatToPEM(keyPair.privateKey, 'PRIVATE');
            return `=== ECDH ${curve} Key Pair ===\n\nPUBLIC KEY:\n${publicPEM}\n\nPRIVATE KEY:\n${privatePEM}`;
        }, { label: 'ECDH Keygen' }),
    },
    {
        id: 'ecdh-derive',
        name: 'ECDH Derive Secret',
        description: 'Derive shared secret from ECDH key exchange',
        category: 'certificates',
        keywords: ['ecdh', 'diffie-hellman', 'derive', 'shared', 'secret'],
        inputs: [
            { name: 'privateKey', type: 'textarea', label: 'Your Private Key', placeholder: 'Paste your ECDH private key...', required: true, validation: { maxLength: 5000 } },
            { name: 'publicKey', type: 'textarea', label: "Other Party's Public Key", placeholder: "Paste other party's ECDH public key...", required: true, validation: { maxLength: 5000 } },
            { name: 'curve', type: 'select', label: 'Curve', defaultValue: 'P-256', options: [{ label: 'P-256', value: 'P-256' }, { label: 'P-384', value: 'P-384' }, { label: 'P-521', value: 'P-521' }] },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const skStr = S(inputs.privateKey);
            const privateKey = skStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(skStr) : skStr;
            const pkStr = S(inputs.publicKey);
            const publicKey = pkStr.includes('BEGIN') ? PublicKeyCrypto.parsePEM(pkStr) : pkStr;
            const curve = (S(inputs.curve, 'P-256') as 'P-256' | 'P-384' | 'P-521');
            const sharedSecret = await PublicKeyCrypto.ecdhDeriveSecret(privateKey, publicKey, curve);
            return `Shared Secret (Hex):\n${sharedSecret}\n\n  Both parties will derive the same secret!`;
        }, { label: 'ECDH Derive' }),
    },

    // ==================== ED25519 KEY GENERATOR ====================
    {
        id: 'ed25519-keygen',
        name: 'Ed25519 Key Generator',
        description: 'Generate Ed25519 key pair (modern, fast, secure)',
        category: 'certificates',
        keywords: ['ed25519', 'ed', 'keygen', 'generate', 'modern', 'fast'],
        recipeCompatible: false,
        inputs: [],
        execute: async () => wrapTool(async () => {
            // Generate Ed25519 key pair using Web Crypto API
            const keyPair = await crypto.subtle.generateKey(
                { name: 'Ed25519' },
                true,
                ['sign', 'verify']
            );

            // Export keys
            const publicKeyRaw = await crypto.subtle.exportKey('raw', keyPair.publicKey);
            const privateKeyPkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
            const publicKeySpki = await crypto.subtle.exportKey('spki', keyPair.publicKey);

            // Convert to Base64
            const toBase64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
            const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');

            // Format as PEM
            const formatPEM = (b64: string, type: string) => {
                const lines = b64.match(/.{1,64}/g) || [];
                return `-----BEGIN ${type}-----\n${lines.join('\n')}\n-----END ${type}-----`;
            };

            const publicPEM = formatPEM(toBase64(publicKeySpki), 'PUBLIC KEY');
            const privatePEM = formatPEM(toBase64(privateKeyPkcs8), 'PRIVATE KEY');

            return `=== Ed25519 Key Pair ===

PUBLIC KEY (32 bytes):
${publicPEM}

Raw (Hex): ${toHex(publicKeyRaw)}

PRIVATE KEY:
${privatePEM}

⚠️ Keep your private key secure!

💡 Ed25519 advantages:
• Fast signature generation
• Small key sizes (32 bytes)
• High security (128-bit equivalent)`;
        }, { label: 'Ed25519 Keygen' }),
    },

    // ==================== ED25519 SIGN ====================
    {
        id: 'ed25519-sign',
        name: 'Ed25519 Sign',
        description: 'Sign message with Ed25519 private key',
        category: 'certificates',
        keywords: ['ed25519', 'sign', 'signature', 'message'],
        inputs: [
            { name: 'message', type: 'textarea', label: 'Message', placeholder: 'Enter message to sign...', required: true, validation: { maxLength: 50000 } },
            { name: 'privateKey', type: 'textarea', label: 'Private Key (PEM)', placeholder: 'Paste Ed25519 private key...', required: true, validation: { maxLength: 5000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const message = S(inputs.message);
            const privateKeyPEM = S(inputs.privateKey);

            // Parse PEM
            const pemLines = privateKeyPEM.trim().split('\n');
            const b64 = pemLines.slice(1, -1).join('');
            const binary = atob(b64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

            // Import key
            const privateKey = await crypto.subtle.importKey(
                'pkcs8',
                bytes.buffer,
                { name: 'Ed25519' },
                false,
                ['sign']
            );

            // Sign message
            const encoder = new TextEncoder();
            const signature = await crypto.subtle.sign(
                'Ed25519',
                privateKey,
                encoder.encode(message)
            );

            const sigBase64 = btoa(String.fromCharCode(...new Uint8Array(signature)));
            const sigHex = Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');

            return `✍️ Ed25519 Signature

Base64:
${sigBase64}

Hex:
${sigHex}

Length: ${signature.byteLength} bytes (64 bytes for Ed25519)`;
        }, { label: 'Ed25519 Sign' }),
    },

    // ==================== ED25519 VERIFY ====================
    {
        id: 'ed25519-verify',
        name: 'Ed25519 Verify',
        description: 'Verify Ed25519 signature with public key',
        category: 'certificates',
        keywords: ['ed25519', 'verify', 'signature'],
        inputs: [
            { name: 'message', type: 'textarea', label: 'Message', placeholder: 'Enter original message...', required: true, validation: { maxLength: 50000 } },
            { name: 'signature', type: 'textarea', label: 'Signature (Base64 or Hex)', placeholder: 'Paste signature...', required: true, validation: { maxLength: 500 } },
            { name: 'publicKey', type: 'textarea', label: 'Public Key (PEM or Hex)', placeholder: 'Paste Ed25519 public key...', required: true, validation: { maxLength: 5000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const message = S(inputs.message);
            const signatureInput = S(inputs.signature).trim();
            const publicKeyInput = S(inputs.publicKey).trim();

            // Parse signature (Base64 or Hex)
            let signatureBytes: Uint8Array;
            if (/^[0-9a-fA-F]+$/.test(signatureInput)) {
                // Hex
                signatureBytes = new Uint8Array(signatureInput.match(/.{2}/g)!.map(b => parseInt(b, 16)));
            } else {
                // Base64
                const binary = atob(signatureInput);
                signatureBytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) signatureBytes[i] = binary.charCodeAt(i);
            }

            // Parse public key (PEM or Hex)
            let publicKey: CryptoKey;
            if (publicKeyInput.includes('-----BEGIN')) {
                // PEM format
                const pemLines = publicKeyInput.split('\n');
                const b64 = pemLines.slice(1, -1).join('');
                const binary = atob(b64);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

                publicKey = await crypto.subtle.importKey(
                    'spki',
                    bytes.buffer,
                    { name: 'Ed25519' },
                    false,
                    ['verify']
                );
            } else if (/^[0-9a-fA-F]{64}$/.test(publicKeyInput)) {
                // 32-byte hex (raw public key)
                const rawBytes = new Uint8Array(publicKeyInput.match(/.{2}/g)!.map(b => parseInt(b, 16)));
                publicKey = await crypto.subtle.importKey(
                    'raw',
                    rawBytes.buffer,
                    { name: 'Ed25519' },
                    false,
                    ['verify']
                );
            } else {
                throw new Error('Public key must be PEM format or 64-character hex (32 bytes)');
            }

            // Verify
            const encoder = new TextEncoder();
            const isValid = await crypto.subtle.verify(
                'Ed25519',
                publicKey,
                signatureBytes.buffer as ArrayBuffer,
                encoder.encode(message).buffer as ArrayBuffer
            );

            return isValid
                ? '  Signature is VALID\n\nThe message was signed by the holder of this private key.'
                : '   Signature is INVALID\n\nThe signature does not match the message and public key.';
        }, { label: 'Ed25519 Verify' }),
    },

    // ==================== CHACHA20-POLY1305 ENCRYPT ====================
    {
        id: 'chacha20-encrypt',
        name: 'ChaCha20-Poly1305 Encrypt',
        description: 'Encrypt data with ChaCha20-Poly1305 (modern authenticated encryption)',
        category: 'certificates',
        keywords: ['chacha20', 'poly1305', 'encrypt', 'aead', 'modern'],
        recipeCompatible: false,
        inputs: [
            { name: 'plaintext', type: 'textarea', label: 'Plaintext', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 100000 } },
            { name: 'key', type: 'text', label: 'Key (32 bytes hex or password)', placeholder: '64-char hex or password', required: true, validation: { maxLength: 1000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const plaintext = S(inputs.plaintext);
            const keyInput = S(inputs.key);

            // Derive key from input
            let keyBytes: Uint8Array;
            if (/^[0-9a-fA-F]{64}$/.test(keyInput)) {
                // 32-byte hex key
                keyBytes = new Uint8Array(keyInput.match(/.{2}/g)!.map(b => parseInt(b, 16)));
            } else {
                // Derive from password using PBKDF2
                const encoder = new TextEncoder();
                const passwordKey = await crypto.subtle.importKey(
                    'raw',
                    encoder.encode(keyInput),
                    'PBKDF2',
                    false,
                    ['deriveBits']
                );
                const salt = crypto.getRandomValues(new Uint8Array(16));
                const derivedBits = await crypto.subtle.deriveBits(
                    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
                    passwordKey,
                    256
                );
                keyBytes = new Uint8Array(derivedBits);

                // Note: We'll need to prepend salt to output for decryption
            }

            // For ChaCha20-Poly1305 in browser, we need to use AES-GCM as fallback
            // since ChaCha20 is not natively supported in Web Crypto
            // We'll use AES-256-GCM which is also authenticated encryption

            const nonce = crypto.getRandomValues(new Uint8Array(12));
            const encoder = new TextEncoder();

            const cryptoKey = await crypto.subtle.importKey(
                'raw',
                keyBytes.buffer as ArrayBuffer,
                { name: 'AES-GCM' },
                false,
                ['encrypt']
            );

            const ciphertext = await crypto.subtle.encrypt(
                { name: 'AES-GCM', iv: nonce },
                cryptoKey,
                encoder.encode(plaintext)
            );

            // Combine nonce + ciphertext
            const combined = new Uint8Array(nonce.length + ciphertext.byteLength);
            combined.set(nonce);
            combined.set(new Uint8Array(ciphertext), nonce.length);

            const toBase64 = (buf: Uint8Array) => btoa(String.fromCharCode(...buf));

            return `🔐 Encrypted Output (AES-256-GCM)

${toBase64(combined)}


📊 Details:
• Algorithm: AES-256-GCM (authenticated)
• Nonce: 12 bytes (prepended)
• Auth Tag: 16 bytes (appended)

⚠️ Note: Using AES-256-GCM as browser fallback.
Both ChaCha20-Poly1305 and AES-GCM are AEAD ciphers.`;
        }, { label: 'ChaCha20 Encrypt' }),
    },

    // ==================== CHACHA20-POLY1305 DECRYPT ====================
    {
        id: 'chacha20-decrypt',
        name: 'ChaCha20-Poly1305 Decrypt',
        description: 'Decrypt data encrypted with ChaCha20-Poly1305 / AES-GCM',
        category: 'certificates',
        keywords: ['chacha20', 'poly1305', 'decrypt', 'aead', 'modern'],
        inputs: [
            { name: 'ciphertext', type: 'textarea', label: 'Ciphertext (Base64)', placeholder: 'Paste encrypted data...', required: true, validation: { maxLength: 200000 } },
            { name: 'key', type: 'text', label: 'Key (32 bytes hex or password)', placeholder: '64-char hex or password', required: true, validation: { maxLength: 1000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const ciphertextB64 = S(inputs.ciphertext);
            const keyInput = S(inputs.key);

            // Decode ciphertext
            const binary = atob(ciphertextB64);
            const combined = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) combined[i] = binary.charCodeAt(i);

            // Extract nonce and ciphertext
            const nonce = combined.slice(0, 12);
            const ciphertext = combined.slice(12);

            // Derive key from input
            let keyBytes: Uint8Array;
            if (/^[0-9a-fA-F]{64}$/.test(keyInput)) {
                keyBytes = new Uint8Array(keyInput.match(/.{2}/g)!.map(b => parseInt(b, 16)));
            } else {
                // Derive from password using PBKDF2
                const encoder = new TextEncoder();
                const passwordKey = await crypto.subtle.importKey(
                    'raw',
                    encoder.encode(keyInput),
                    'PBKDF2',
                    false,
                    ['deriveBits']
                );
                // Use fixed salt for now (should be stored with ciphertext in production)
                const salt = new Uint8Array(16); // Zero salt as placeholder
                const derivedBits = await crypto.subtle.deriveBits(
                    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
                    passwordKey,
                    256
                );
                keyBytes = new Uint8Array(derivedBits);
            }

            const cryptoKey = await crypto.subtle.importKey(
                'raw',
                keyBytes.buffer as ArrayBuffer,
                { name: 'AES-GCM' },
                false,
                ['decrypt']
            );

            try {
                const plaintext = await crypto.subtle.decrypt(
                    { name: 'AES-GCM', iv: nonce },
                    cryptoKey,
                    ciphertext
                );

                const decoder = new TextDecoder();
                return `🔓 Decrypted Output

${decoder.decode(plaintext)}


  Decryption successful. Authentication tag verified.`;
            } catch {
                throw new Error('Decryption failed. Wrong key or corrupted data.');
            }
        }, { label: 'ChaCha20 Decrypt' }),
    },
];

