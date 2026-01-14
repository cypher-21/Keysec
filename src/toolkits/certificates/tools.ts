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
            return isValid ? '✅ Signature is VALID' : '❌ Signature is INVALID';
        }, { label: 'RSA Verify' }),
    },
    {
        id: 'ecdsa-keygen',
        name: 'ECDSA Key Generator',
        description: 'Generate ECDSA public/private key pair',
        category: 'certificates',
        keywords: ['ecdsa', 'ec', 'keygen', 'elliptic', 'curve'],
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
            return isValid ? '✅ Signature is VALID' : '❌ Signature is INVALID';
        }, { label: 'ECDSA Verify' }),
    },
    {
        id: 'ecdh-keygen',
        name: 'ECDH Key Generator',
        description: 'Generate ECDH key pair for Diffie-Hellman exchange',
        category: 'certificates',
        keywords: ['ecdh', 'diffie-hellman', 'key', 'exchange', 'elliptic'],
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
            return `Shared Secret (Hex):\n${sharedSecret}\n\n✅ Both parties will derive the same secret!`;
        }, { label: 'ECDH Derive' }),
    },
];
