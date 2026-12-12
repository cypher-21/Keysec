/** Snowflake ID generator: 64-bit IDs (41-bit timestamp, 5-bit datacenter, 5-bit worker, 12-bit sequence). */

export type SnowflakeEpochPreset = 'twitter' | 'discord' | 'instagram' | 'mastodon';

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
  count: number;
  workerId: number;
  datacenterId: number;
  epochName: string;
}

export interface SnowflakeResult {
  output: string;
  data: SnowflakeGeneratorData;
}

const SNOWFLAKE_EPOCHS: Record<SnowflakeEpochPreset, { name: string; epochMs: bigint }> = {
  twitter: { name: 'Twitter Snowflake', epochMs: 1288834974657n },
  discord: { name: 'Discord Snowflake', epochMs: 1420070400000n },
  instagram: { name: 'Instagram Snowflake', epochMs: 1314220021721n },
  mastodon: { name: 'Mastodon Snowflake', epochMs: 1490976000000n },
};

let lastTimestampMs = 0n;
let rollingSequence = 0n;

function generateSingleSnowflake(workerId: number, datacenterId: number, epochMs: bigint): string {
  const wId = BigInt(Math.max(0, Math.min(31, workerId)));
  const dcId = BigInt(Math.max(0, Math.min(31, datacenterId)));

  let now = BigInt(Date.now());
  if (now === lastTimestampMs) {
    rollingSequence = (rollingSequence + 1n) & 4095n;
    if (rollingSequence === 0n) {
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

  const id = (timestampOffset << 22n) | (dcId << 17n) | (wId << 12n) | rollingSequence;
  return id.toString();
}

export function generateSnowflakeWithAnalysis(options: SnowflakeGeneratorOptions = {}): SnowflakeResult {
  const count = Math.max(1, Math.min(100, options.count ?? 1));
  const workerId = Math.max(0, Math.min(31, options.workerId ?? 1));
  const datacenterId = Math.max(0, Math.min(31, options.datacenterId ?? 1));
  const presetKey = options.epoch || 'twitter';
  const selectedPreset = SNOWFLAKE_EPOCHS[presetKey] || SNOWFLAKE_EPOCHS.twitter;
  const epochMs = options.customEpoch ? BigInt(options.customEpoch) : selectedPreset.epochMs;
  const epochName = options.customEpoch ? 'Custom Epoch' : selectedPreset.name;

  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    ids.push(generateSingleSnowflake(workerId, datacenterId, epochMs));
  }

  return {
    output: ids.join('\n'),
    data: { primaryId: ids[0], ids, count, workerId, datacenterId, epochName },
  };
}
