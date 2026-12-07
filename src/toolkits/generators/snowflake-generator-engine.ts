/**
 * Snowflake ID Generator & 64-Bit Bitfield Inspector Engine
 * Supports Twitter, Discord, Instagram, and Mastodon epoch presets,
 * 64-bit BigInt math, exact bitfield extraction, reverse timestamp decoding, and multi-language snippets.
 * Strictly zero emojis.
 */

export type SnowflakeEpochPreset = 'twitter' | 'discord' | 'instagram' | 'mastodon';

export interface SnowflakeDecomposition {
  signBit: string;
  timestampBits: string;
  datacenterBits: string;
  workerBits: string;
  sequenceBits: string;
  binary64: string;
  extractedTimestampMs: number;
  extractedDateIso: string;
  extractedDatacenterId: number;
  extractedWorkerId: number;
  extractedSequence: number;
  elapsedMs: number;
}

export interface SnowflakeItem {
  id: string;
  index: number;
  decomposition: SnowflakeDecomposition;
}

export interface SnowflakeGeneratorOptions {
  count?: number;
  workerId?: number;
  datacenterId?: number;
  epoch?: SnowflakeEpochPreset;
  customEpoch?: number;
}

export interface SnowflakeGeneratorData {
  primaryId: string;
  ids: string[];
  items: SnowflakeItem[];
  count: number;
  workerId: number;
  datacenterId: number;
  epochName: string;
  epochMs: number;
  primaryDecomposition: SnowflakeDecomposition;
  stats: {
    maxThroughputPerMs: number;
    maxNodesTotal: number;
    lifespanYears: number;
    idBitLength: number;
  };
  snippets: {
    typescript: string;
    python: string;
    go: string;
    rust: string;
    sql: string;
  };
}

export interface SnowflakeResult {
  output: string;
  data: SnowflakeGeneratorData;
}

// ==========================================
// PREDEFINED STANDARD EPOCHS
// ==========================================

export const SNOWFLAKE_EPOCHS: Record<SnowflakeEpochPreset, { name: string; epochMs: bigint; dateStr: string }> = {
  twitter: {
    name: 'Twitter Snowflake',
    epochMs: 1288834974657n, // Nov 04 2010 01:42:54 UTC
    dateStr: '2010-11-04T01:42:54.657Z'
  },
  discord: {
    name: 'Discord Snowflake',
    epochMs: 1420070400000n, // Jan 01 2015 00:00:00 UTC
    dateStr: '2015-01-01T00:00:00.000Z'
  },
  instagram: {
    name: 'Instagram Snowflake',
    epochMs: 1314220021721n, // Aug 24 2011 21:07:01 UTC
    dateStr: '2011-08-24T21:07:01.721Z'
  },
  mastodon: {
    name: 'Mastodon Snowflake',
    epochMs: 1490976000000n, // Apr 01 2017 00:00:00 UTC
    dateStr: '2017-04-01T00:00:00.000Z'
  }
};

// Rolling state for monotonic sequencing
let lastTimestampMs = 0n;
let rollingSequence = 0n;

/**
 * Decompose any 64-bit Snowflake ID into its exact constituent bitfields and reverse timestamp.
 */
export function decomposeSnowflake(idStr: string, epochMs: bigint): SnowflakeDecomposition {
  const id = BigInt(idStr);

  // BigInt to 64-bit binary representation
  let rawBin = id.toString(2);
  if (rawBin.length < 64) {
    rawBin = rawBin.padStart(64, '0');
  }

  // 64-bit layout:
  // Bit 63 (index 0): Sign (1 bit)
  // Bits 62..22 (indices 1..41): Timestamp (41 bits)
  // Bits 21..17 (indices 42..46): Datacenter ID (5 bits)
  // Bits 16..12 (indices 47..51): Worker ID (5 bits)
  // Bits 11..0  (indices 52..63): Sequence (12 bits)
  const signBit = rawBin[0];
  const timestampBits = rawBin.slice(1, 42);
  const datacenterBits = rawBin.slice(42, 47);
  const workerBits = rawBin.slice(47, 52);
  const sequenceBits = rawBin.slice(52, 64);

  const elapsedMs = Number((id >> 22n) & 0x1FFFFFFFFFFn);
  const extractedTimestampMs = Number(epochMs) + elapsedMs;
  const extractedDateIso = new Date(extractedTimestampMs).toISOString();
  const extractedDatacenterId = Number((id >> 17n) & 0x1Fn);
  const extractedWorkerId = Number((id >> 12n) & 0x1Fn);
  const extractedSequence = Number(id & 0xFFFn);

  return {
    signBit,
    timestampBits,
    datacenterBits,
    workerBits,
    sequenceBits,
    binary64: rawBin,
    extractedTimestampMs,
    extractedDateIso,
    extractedDatacenterId,
    extractedWorkerId,
    extractedSequence,
    elapsedMs
  };
}

/**
 * Generate a single Snowflake ID given worker, datacenter, and epoch.
 */
export function generateSingleSnowflake(
  workerId: number,
  datacenterId: number,
  epochMs: bigint
): string {
  const wId = BigInt(Math.max(0, Math.min(31, workerId)));
  const dcId = BigInt(Math.max(0, Math.min(31, datacenterId)));

  let now = BigInt(Date.now());

  if (now === lastTimestampMs) {
    rollingSequence = (rollingSequence + 1n) & 4095n; // 12 bits mask
    if (rollingSequence === 0n) {
      // Millisecond sequence exhaustion: spin-wait until next ms
      while (now <= lastTimestampMs) {
        now = BigInt(Date.now());
      }
    }
  } else {
    rollingSequence = 0n;
  }

  lastTimestampMs = now;

  const timestampOffset = now - epochMs;
  if (timestampOffset < 0n) {
    throw new Error('System clock is configured before the Snowflake epoch.');
  }

  const id = (timestampOffset << 22n) |
             (dcId << 17n) |
             (wId << 12n) |
             rollingSequence;

  return id.toString();
}

/**
 * Generate code implementation snippets for major backend languages.
 */
function generateSnippets(epochMs: bigint, datacenterId: number, workerId: number): {
  typescript: string;
  python: string;
  go: string;
  rust: string;
  sql: string;
} {
  return {
    typescript: `// TypeScript / Node.js Snowflake Generator
class SnowflakeGenerator {
  private readonly epoch = ${epochMs}n;
  private readonly datacenterId = ${BigInt(datacenterId)}n;
  private readonly workerId = ${BigInt(workerId)}n;
  private sequence = 0n;
  private lastTime = 0n;

  generate(): string {
    let now = BigInt(Date.now());
    if (now === this.lastTime) {
      this.sequence = (this.sequence + 1n) & 4095n;
      if (this.sequence === 0n) {
        while (now <= this.lastTime) now = BigInt(Date.now());
      }
    } else {
      this.sequence = 0n;
    }
    this.lastTime = now;
    const id = ((now - this.epoch) << 22n) |
               (this.datacenterId << 17n) |
               (this.workerId << 12n) |
               this.sequence;
    return id.toString();
  }
}`,

    python: `# Python Snowflake Generator
import time

class Snowflake:
    def __init__(self, datacenter_id=${datacenterId}, worker_id=${workerId}):
        self.epoch = ${epochMs}
        self.datacenter_id = datacenter_id
        self.worker_id = worker_id
        self.sequence = 0
        self.last_timestamp = -1

    def generate(self) -> int:
        now = int(time.time() * 1000)
        if now == self.last_timestamp:
            self.sequence = (self.sequence + 1) & 0xFFF
            if self.sequence == 0:
                while now <= self.last_timestamp:
                    now = int(time.time() * 1000)
        else:
            self.sequence = 0
        self.last_timestamp = now
        return ((now - self.epoch) << 22) | (self.datacenter_id << 17) | (self.worker_id << 12) | self.sequence`,

    go: `// Go Snowflake Generator
package main

import (
    "fmt"
    "sync"
    "time"
)

type Snowflake struct {
    sync.Mutex
    epoch        int64
    datacenterId int64
    workerId     int64
    sequence     int64
    lastTime     int64
}

func (s *Snowflake) Generate() int64 {
    s.Lock()
    defer s.Unlock()
    now := time.Now().UnixMilli()
    if now == s.lastTime {
        s.sequence = (s.sequence + 1) & 4095
        if s.sequence == 0 {
            for now <= s.lastTime {
                now = time.Now().UnixMilli()
            }
        }
    } else {
        s.sequence = 0
    }
    s.lastTime = now
    return ((now - s.epoch) << 22) | (s.datacenterId << 17) | (s.workerId << 12) | s.sequence
}`,

    rust: `// Rust Snowflake Generator
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

pub struct Snowflake {
    epoch: u64,
    datacenter_id: u64,
    worker_id: u64,
    sequence: u64,
    last_time: u64,
}

impl Snowflake {
    pub fn new(datacenter_id: u64, worker_id: u64) -> Self {
        Self { epoch: ${epochMs}, datacenter_id, worker_id, sequence: 0, last_time: 0 }
    }
}`,

    sql: `-- PostgreSQL / MySQL Schema
CREATE TABLE events (
    -- 64-bit unsigned integer stores exact Snowflake IDs
    id BIGINT UNSIGNED PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Extract timestamp from Snowflake ID directly in SQL:
-- to_timestamp(((id >> 22) + ${epochMs}) / 1000.0);`
  };
}

/**
 * Main engine entrypoint: generate Snowflake IDs with complete 64-bit decomposition and analysis.
 */
export function generateSnowflakeWithAnalysis(options: SnowflakeGeneratorOptions = {}): SnowflakeResult {
  const count = Math.max(1, Math.min(100, options.count ?? 1));
  const workerId = Math.max(0, Math.min(31, options.workerId ?? 1));
  const datacenterId = Math.max(0, Math.min(31, options.datacenterId ?? 1));
  const presetKey = options.epoch || 'twitter';

  const selectedPreset = SNOWFLAKE_EPOCHS[presetKey] || SNOWFLAKE_EPOCHS.twitter;
  const epochMs = options.customEpoch ? BigInt(options.customEpoch) : selectedPreset.epochMs;
  const epochName = options.customEpoch ? 'Custom Epoch' : selectedPreset.name;

  const items: SnowflakeItem[] = [];
  const ids: string[] = [];

  for (let i = 0; i < count; i++) {
    const id = generateSingleSnowflake(workerId, datacenterId, epochMs);
    const decomposition = decomposeSnowflake(id, epochMs);
    ids.push(id);
    items.push({
      id,
      index: i + 1,
      decomposition
    });
  }

  const primaryItem = items[0];
  const snippets = generateSnippets(epochMs, datacenterId, workerId);

  return {
    output: ids.join('\n'),
    data: {
      primaryId: primaryItem.id,
      ids,
      items,
      count,
      workerId,
      datacenterId,
      epochName,
      epochMs: Number(epochMs),
      primaryDecomposition: primaryItem.decomposition,
      stats: {
        maxThroughputPerMs: 4096,
        maxNodesTotal: 1024,
        lifespanYears: 69.7,
        idBitLength: 64
      },
      snippets
    }
  };
}
