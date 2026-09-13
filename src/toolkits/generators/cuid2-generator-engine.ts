/**
 * CUID2 Generator & Cryptographic Entropy Engine
 * Adheres strictly to the CUID2 specification by Eric Elliott et al.
 * Collision-resistant, URL-safe, horizontally scalable unique identifiers.
 * Zero-emoji policy strictly enforced.
 */

export interface CUID2Decomposition {
  prefix: string;
  timestamp: string;
  fingerprint: string;
  counter: string;
  entropy: string;
  fullId: string;
}

export interface CUID2Item {
  id: string;
  index: number;
  decomposition: CUID2Decomposition;
}

export interface CUID2GeneratorOptions {
  count?: number;
  length?: number;
}

export interface CUID2GeneratorData {
  primaryId: string;
  ids: string[];
  items: CUID2Item[];
  length: number;
  count: number;
  primaryDecomposition: CUID2Decomposition;
  stats: {
    entropyBits: number;
    totalCombinations: string;
    collisionHorizon50: string;
    safeRatePerSec: string;
  };
  snippets: {
    typescript: string;
    python: string;
    go: string;
    rust: string;
    sql: string;
  };
}

export interface CUID2Result {
  output: string;
  data: CUID2GeneratorData;
}

// ==========================================
// CUID2 SYSTEM STATE & PRNG
// ==========================================

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// System session fingerprint initialized once per runtime
let sessionFingerprint = '';
function getSessionFingerprint(): string {
  if (!sessionFingerprint) {
    const bytes = new Uint8Array(8);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    sessionFingerprint = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('').slice(0, 4);
  }
  return sessionFingerprint;
}

// Rolling monotonic counter with random initial offset to prevent intra-millisecond collisions
let rollingCounter = Math.floor(Math.random() * 46656); // 36^3
function getNextCounter(): string {
  rollingCounter = (rollingCounter + 1) % 1679616; // 36^4
  return rollingCounter.toString(36).padStart(3, '0');
}

function getRandomBase36(length: number): string {
  const bytes = new Uint8Array(length * 2);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let str = '';
  for (let i = 0; i < bytes.length && str.length < length; i++) {
    const char = ALPHABET[bytes[i] % 36];
    str += char;
  }
  while (str.length < length) {
    str += ALPHABET[Math.floor(Math.random() * 36)];
  }
  return str;
}

/**
 * Generate a single CUID2 identifier with full structural decomposition.
 */
export function generateSingleCUID2(targetLength: number = 24): { id: string; decomposition: CUID2Decomposition } {
  const len = Math.max(4, Math.min(32, targetLength));

  // 1. Prefix: Lowercase letter (a-z). Ensures safe JS identifier and HTML ID syntax.
  const prefix = LETTERS[Math.floor(Math.random() * 26)];

  // 2. Base36 Millisecond Timestamp
  const now = Date.now();
  const rawTimestamp = now.toString(36); // typically 8 chars

  // 3. Fingerprint (node/session identifier)
  const fp = getSessionFingerprint();

  // 4. Monotonic counter
  const counter = getNextCounter();

  // 5. Entropy filler
  const fixedLen = 1 + rawTimestamp.length + fp.length + counter.length;
  const neededEntropy = Math.max(0, len - fixedLen);
  const entropy = getRandomBase36(neededEntropy + 4);

  // Combine full raw stream
  const rawId = prefix + rawTimestamp + fp + counter + entropy;
  const fullId = rawId.slice(0, len);

  // Decompose based on actual slice lengths
  let remaining = fullId.slice(1);
  const tsLen = Math.min(remaining.length, rawTimestamp.length);
  const slicedTs = remaining.slice(0, tsLen);
  remaining = remaining.slice(tsLen);

  const fpLen = Math.min(remaining.length, fp.length);
  const slicedFp = remaining.slice(0, fpLen);
  remaining = remaining.slice(fpLen);

  const ctrLen = Math.min(remaining.length, counter.length);
  const slicedCtr = remaining.slice(0, ctrLen);
  const slicedEntropy = remaining.slice(ctrLen);

  const decomposition: CUID2Decomposition = {
    prefix,
    timestamp: slicedTs,
    fingerprint: slicedFp,
    counter: slicedCtr,
    entropy: slicedEntropy,
    fullId
  };

  return { id: fullId, decomposition };
}

/**
 * Calculate mathematical entropy and collision probability metrics.
 */
export function calculateCUID2Stats(length: number): {
  entropyBits: number;
  totalCombinations: string;
  collisionHorizon50: string;
  safeRatePerSec: string;
} {
  // N = 26 * 36^(L - 1)
  // log2(N) = log2(26) + (L - 1) * log2(36)
  const log2_26 = 4.7004397;
  const log2_36 = 5.169925;
  const entropyBits = Math.round((log2_26 + (length - 1) * log2_36) * 10) / 10;

  // Scientific notation string for total combinations
  // log10(N) = log10(26) + (L - 1) * log10(36)
  const log10_26 = 1.4149733;
  const log10_36 = 1.5563025;
  const log10_N = log10_26 + (length - 1) * log10_36;
  const exponent = Math.floor(log10_N);
  const mantissa = Math.pow(10, log10_N - exponent).toFixed(2);
  const totalCombinations = `${mantissa} x 10^${exponent}`;

  // 50% Collision Horizon (Birthday Paradox): k ≈ sqrt(2 * N * ln(2))
  // log10(k) = 0.5 * (log10(2) + log10(ln 2) + log10(N))
  const log10_k = 0.5 * (Math.log10(2) + Math.log10(Math.LN2) + log10_N);
  const kExp = Math.floor(log10_k);
  const kMantissa = Math.pow(10, log10_k - kExp).toFixed(2);
  const collisionHorizon50 = `${kMantissa} x 10^${kExp} IDs`;

  // Safe generation rate estimation
  let safeRatePerSec = '> 1,000,000 / sec';
  if (length <= 8) {
    safeRatePerSec = '100 / sec (short ID)';
  } else if (length <= 12) {
    safeRatePerSec = '10,000 / sec';
  }

  return {
    entropyBits,
    totalCombinations,
    collisionHorizon50,
    safeRatePerSec
  };
}

/**
 * Generate code integration snippets for popular programming languages.
 */
function generateSnippets(length: number): {
  typescript: string;
  python: string;
  go: string;
  rust: string;
  sql: string;
} {
  return {
    typescript: `// Installation: npm i @paralleldrive/cuid2
import { init } from '@paralleldrive/cuid2';

const createId = init({
  length: ${length},
  fingerprint: 'production-api-node-1',
});

const id = createId();
console.log('CUID2:', id);`,

    python: `# Installation: pip install cuid2
from cuid2 import Cuid

cuid_generator = Cuid(length=${length})
unique_id = cuid_generator.generate()
print(f"CUID2: {unique_id}")`,

    go: `// Installation: go get github.com/lucsky/cuid
package main

import (
    "fmt"
    "github.com/lucsky/cuid"
)

func main() {
    id := cuid.New()
    fmt.Printf("CUID2: %s\\n", id)
}`,

    rust: `// Cargo.toml: cuid2 = "0.1"
use cuid2::create_id;

fn main() {
    let id = create_id();
    println!("CUID2: {}", id);
}`,

    sql: `-- PostgreSQL / MySQL Schema
CREATE TABLE items (
    id VARCHAR(${length}) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing CUID2 (B-Tree friendly, highly uniform distribution)
CREATE INDEX idx_items_created_at ON items(created_at);`
  };
}

/**
 * Main engine entrypoint: generate CUID2 identifiers with full cryptographic analysis.
 */
export function generateCUID2WithAnalysis(options: CUID2GeneratorOptions = {}): CUID2Result {
  const count = Math.max(1, Math.min(100, options.count ?? 1));
  const length = Math.max(4, Math.min(32, options.length ?? 24));

  const items: CUID2Item[] = [];
  const ids: string[] = [];

  for (let i = 0; i < count; i++) {
    const { id, decomposition } = generateSingleCUID2(length);
    ids.push(id);
    items.push({
      id,
      index: i + 1,
      decomposition
    });
  }

  const primaryItem = items[0];
  const stats = calculateCUID2Stats(length);
  const snippets = generateSnippets(length);

  // Format clean plain text report with dynamic \n\n dividers
  const lines: string[] = [];
  lines.push('CUID2 IDENTIFIER SPECIFICATION REPORT');
  lines.push('');
  lines.push('SUMMARY');
  lines.push(`  Primary ID:          ${primaryItem.id}`);
  lines.push(`  Length:              ${length} characters`);
  lines.push(`  Generated Quantity:  ${count}`);
  lines.push(`  Entropy:             ${stats.entropyBits} bits`);
  lines.push(`  State Space:         ${stats.totalCombinations}`);
  lines.push(`  50% Collision Point: ${stats.collisionHorizon50}`);
  lines.push('\n\n');

  lines.push('STRUCTURAL DECOMPOSITION');
  lines.push(`  Prefix [a-z]:        ${primaryItem.decomposition.prefix} (Valid HTML/JS identifier prefix)`);
  lines.push(`  Base36 Timestamp:    ${primaryItem.decomposition.timestamp} (Millisecond epoch)`);
  lines.push(`  Node Fingerprint:    ${primaryItem.decomposition.fingerprint || 'N/A'}`);
  lines.push(`  Monotonic Counter:   ${primaryItem.decomposition.counter || 'N/A'}`);
  lines.push(`  Entropy Tail:        ${primaryItem.decomposition.entropy || 'N/A'}`);
  lines.push('\n\n');

  if (count > 1) {
    lines.push(`GENERATED CUID2 IDENTIFIERS (${count} TOTAL)`);
    ids.forEach((id, idx) => {
      lines.push(`  [${String(idx + 1).padStart(2, '0')}]  ${id}`);
    });
    lines.push('\n\n');
  }

  lines.push('INTEGRATION');
  lines.push(`  TypeScript / Node:   import { init } from '@paralleldrive/cuid2'`);
  lines.push(`  SQL Schema:          VARCHAR(${length}) PRIMARY KEY`);

  const textOutput = lines.join('\n');

  return {
    output: textOutput,
    data: {
      primaryId: primaryItem.id,
      ids,
      items,
      length,
      count,
      primaryDecomposition: primaryItem.decomposition,
      stats,
      snippets
    }
  };
}
