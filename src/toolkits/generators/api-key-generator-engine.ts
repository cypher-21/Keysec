/**
 * API Key & Secret Token Generator Engine
 * Adheres strictly to zero-emoji policy, industry credential storage guidelines (PCI-DSS / SOC-2),
 * and standard token formats (Stripe prefixed, GitHub checksummed, Hex CSPRNG, Base62).
 */

import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

export type ApiKeyFormat = 'prefixed' | 'checksummed' | 'hex' | 'base62' | 'jwt_mock';

export interface ApiKeyItem {
  id: string;
  index: number;
  key: string;
  maskedKey: string;
  sha256Hash: string;
  bearerHeader: string;
}

export interface ApiKeyGeneratorOptions {
  format?: ApiKeyFormat;
  prefix?: string;
  length?: number;
  count?: number;
}

export interface ApiKeyGeneratorData {
  primaryKey: string;
  primaryMasked: string;
  primaryHash: string;
  primaryBearer: string;
  format: ApiKeyFormat;
  prefix: string;
  length: number;
  count: number;
  keys: string[];
  items: ApiKeyItem[];
  stats: {
    entropyBits: number;
    characterPoolSize: number;
    securityTier: string;
    recommendedStorage: string;
  };
  snippets: {
    typescript: string;
    python: string;
    go: string;
    sql: string;
  };
}

export interface ApiKeyResult {
  output: string;
  data: ApiKeyGeneratorData;
}

// ==========================================
// CHARACTER SETS & PRNG
// ==========================================

const BASE62_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function getRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

function getRandomBase62(length: number): string {
  const bytes = getRandomBytes(length * 2);
  let result = '';
  for (let i = 0; i < bytes.length && result.length < length; i++) {
    result += BASE62_CHARS[bytes[i] % 62];
  }
  while (result.length < length) {
    result += BASE62_CHARS[Math.floor(Math.random() * 62)];
  }
  return result;
}

function getRandomHex(length: number): string {
  const byteCount = Math.ceil(length / 2);
  const bytes = getRandomBytes(byteCount);
  return bytesToHex(bytes).slice(0, length);
}

/**
 * Standard CRC-32 checksum calculation (used by GitHub / Slack for instant token validation).
 */
export function crc32(str: string): number {
  let crc = ~0;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i);
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
    }
  }
  return ~crc >>> 0;
}

function encodeCrc32Base62(num: number): string {
  let n = num;
  let str = '';
  while (n > 0) {
    str = BASE62_CHARS[n % 62] + str;
    n = Math.floor(n / 62);
  }
  return str.padStart(6, '0').slice(-6);
}

/**
 * Compute SHA-256 storage hash for database index.
 */
export function computeStorageHash(key: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBytes = sha256(data);
  return bytesToHex(hashBytes);
}

/**
 * Generate a masked display representation of an API key (e.g., sk_live_••••••••••••••••3aF9).
 */
export function maskApiKey(key: string, prefix: string): string {
  if (key.length <= 10) {
    return '••••••••';
  }
  const last4 = key.slice(-4);
  const cleanPrefix = prefix ? `${prefix}_` : '';
  if (key.startsWith(cleanPrefix)) {
    return `${cleanPrefix}••••••••••••••••${last4}`;
  }
  const first4 = key.slice(0, 4);
  return `${first4}••••••••••••••••${last4}`;
}

/**
 * Generate a single token based on format and length.
 */
export function generateSingleApiKey(
  format: ApiKeyFormat,
  prefix: string,
  targetLength: number
): { key: string; masked: string } {
  let rawKey = '';
  const p = prefix.trim().replace(/_+$/, '');

  switch (format) {
    case 'prefixed': {
      // Stripe style: prefix_base62
      const payloadLen = Math.max(16, targetLength - (p.length ? p.length + 1 : 0));
      const payload = getRandomBase62(payloadLen);
      rawKey = p ? `${p}_${payload}` : payload;
      break;
    }
    case 'checksummed': {
      // GitHub style: prefix_payloadChecksum
      const effectivePrefix = p || 'ghp';
      const checksumLen = 6;
      const payloadLen = Math.max(16, targetLength - (effectivePrefix.length + 1 + checksumLen));
      const payload = getRandomBase62(payloadLen);
      const check = encodeCrc32Base62(crc32(payload));
      rawKey = `${effectivePrefix}_${payload}${check}`;
      break;
    }
    case 'hex': {
      // Pure CSPRNG hex bytes
      rawKey = getRandomHex(targetLength);
      break;
    }
    case 'jwt_mock': {
      // Mock JWT structure (header.payload.sig)
      const header = getRandomBase62(16);
      const payload = getRandomBase62(Math.max(24, targetLength - 40));
      const sig = getRandomBase62(20);
      rawKey = `eyJ${header}.${payload}.${sig}`;
      break;
    }
    case 'base62':
    default: {
      rawKey = getRandomBase62(targetLength);
      break;
    }
  }

  const masked = maskApiKey(rawKey, p);
  return { key: rawKey, masked };
}

/**
 * Calculate information entropy and pool security metrics.
 */
export function calculateEntropy(format: ApiKeyFormat, keyLength: number): {
  entropyBits: number;
  characterPoolSize: number;
  securityTier: string;
  recommendedStorage: string;
} {
  let pool = 62;
  if (format === 'hex') {
    pool = 16;
  }

  // E = L * log2(R)
  const entropyBits = Math.round(keyLength * (Math.log2(pool)) * 10) / 10;

  let securityTier = 'Enterprise Military-Grade';
  if (entropyBits < 64) {
    securityTier = 'Low (Legacy/Testing)';
  } else if (entropyBits < 96) {
    securityTier = 'Moderate (Internal Service)';
  } else if (entropyBits < 128) {
    securityTier = 'Strong (Standard API)';
  }

  return {
    entropyBits,
    characterPoolSize: pool,
    securityTier,
    recommendedStorage: 'SHA-256 Digest Index (Zero Plaintext)'
  };
}

/**
 * Generate code implementation snippets for major backend languages.
 */
function generateSnippets(_format: ApiKeyFormat, _prefix: string): {
  typescript: string;
  python: string;
  go: string;
  sql: string;
} {
  return {
    typescript: `// Node.js / Express Authentication Middleware
import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export function authenticateApiKey(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Bearer API token' });
  }

  const rawKey = authHeader.substring(7).trim();
  // Never compare or query plaintext keys! Query the SHA-256 hash
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

  // Verify key in database
  // const user = await db.users.findUnique({ where: { apiKeyHash: keyHash } });
  next();
}`,

    python: `# Python / FastAPI Bearer Token Authentication
from fastapi import Security, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import hashlib

security = HTTPBearer()

def verify_api_key(credentials: HTTPAuthorizationCredentials = Security(security)):
    raw_key = credentials.credentials
    # Compute SHA-256 digest
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
    
    # Query database using hashed key:
    # user = db.query(User).filter(User.api_key_hash == key_hash).first()
    # if not user:
    #     raise HTTPException(status_code=401, detail="Invalid API Key")
    return raw_key`,

    go: `// Go API Key Authentication Handler
package main

import (
    "crypto/sha256"
    "encoding/hex"
    "net/http"
    "strings"
)

func AuthMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        auth := r.Header.Get("Authorization")
        if !strings.HasPrefix(auth, "Bearer ") {
            http.Error(w, "Unauthorized", http.StatusUnauthorized)
            return
        }
        token := strings.TrimPrefix(auth, "Bearer ")
        h := sha256.Sum256([]byte(token))
        keyHash := hex.EncodeToString(h[:])

        // Lookup keyHash in database...
        _ = keyHash
        next.ServeHTTP(w, r)
    })
}`,

    sql: `-- Secure Database Schema for API Keys (Zero Plaintext Storage)
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    -- Store only the SHA-256 hash for authentication lookups
    api_key_hash CHAR(64) NOT NULL UNIQUE,
    -- Store safe masked key for user dashboard display
    masked_key VARCHAR(64) NOT NULL,
    name VARCHAR(100) DEFAULT 'Default Secret Key',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_api_keys_hash ON api_keys(api_key_hash);`
  };
}

/**
 * Main engine entrypoint: generate production API keys with storage hashing and security analysis.
 */
export function generateApiKeyWithAnalysis(options: ApiKeyGeneratorOptions = {}): ApiKeyResult {
  const format = options.format || 'prefixed';
  const prefix = (options.prefix ?? 'sk_live').trim();
  const length = Math.max(16, Math.min(128, options.length ?? 32));
  const count = Math.max(1, Math.min(50, options.count ?? 1));

  const items: ApiKeyItem[] = [];
  const keys: string[] = [];

  for (let i = 0; i < count; i++) {
    const { key, masked } = generateSingleApiKey(format, prefix, length);
    const sha256Hash = computeStorageHash(key);
    const bearerHeader = `Authorization: Bearer ${key}`;
    keys.push(key);
    items.push({
      id: `key_${i + 1}`,
      index: i + 1,
      key,
      maskedKey: masked,
      sha256Hash,
      bearerHeader
    });
  }

  const primaryItem = items[0];
  const stats = calculateEntropy(format, primaryItem.key.length);
  const snippets = generateSnippets(format, prefix);

  // Format clean plain-text report with dynamic \n\n dividers
  const lines: string[] = [];
  lines.push('API KEY & SECRET TOKEN REPORT');
  lines.push('');
  lines.push('SUMMARY');
  lines.push(`  Primary Key:         ${primaryItem.key}`);
  lines.push(`  Masked Preview:      ${primaryItem.maskedKey}`);
  lines.push(`  Storage SHA-256:     ${primaryItem.sha256Hash}`);
  lines.push(`  Format Architecture: ${format.toUpperCase()}`);
  lines.push(`  Total Entropy:       ${stats.entropyBits} bits (${stats.securityTier})`);
  lines.push(`  Quantity Generated:  ${count}`);
  lines.push('\n\n');

  lines.push('SECURITY COMPLIANCE GUIDELINES');
  lines.push('  Storage Standard:    NEVER store plaintext keys in database.');
  lines.push('  Database Column:     Store the SHA-256 hash in a UNIQUE indexed column.');
  lines.push('  Display Standard:    Render only the masked preview in user-facing dashboards.');
  lines.push('\n\n');

  if (count > 1) {
    lines.push(`GENERATED BATCH (${count} KEYS)`);
    items.forEach((it) => {
      lines.push(`  [${String(it.index).padStart(2, '0')}]  ${it.key}  (Hash: ${it.sha256Hash.slice(0, 16)}...)`);
    });
    lines.push('\n\n');
  }

  lines.push('HTTP HEADER USAGE');
  lines.push(`  ${primaryItem.bearerHeader}`);

  const textOutput = lines.join('\n');

  return {
    output: textOutput,
    data: {
      primaryKey: primaryItem.key,
      primaryMasked: primaryItem.maskedKey,
      primaryHash: primaryItem.sha256Hash,
      primaryBearer: primaryItem.bearerHeader,
      format,
      prefix,
      length,
      count,
      keys,
      items,
      stats,
      snippets
    }
  };
}
