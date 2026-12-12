import { init } from '@paralleldrive/cuid2';
import { randomBytes } from '@/lib/secure-random';

/** CUID2 generator (collision-resistant, URL-safe identifiers). */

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
}

export interface CUID2Result {
  output: string;
  data: CUID2GeneratorData;
}

const generators = new Map<number, () => string>();

export function generateSingleCUID2(targetLength = 24): { id: string; decomposition: CUID2Decomposition } {
  if (!Number.isInteger(targetLength) || targetLength < 4 || targetLength > 32) throw new Error('CUID2 length must be 4–32');
  let generate = generators.get(targetLength);
  if (!generate) {
    generate = init({ length: targetLength, random: () => new DataView(randomBytes(4).buffer).getUint32(0) / 0x100000000 });
    generators.set(targetLength, generate);
  }
  const id = generate();
  return { id, decomposition: { prefix: id[0], timestamp: '', fingerprint: '', counter: '', entropy: id.slice(1), fullId: id } };
}

export function generateCUID2WithAnalysis(options: CUID2GeneratorOptions = {}): CUID2Result {
  const count = Math.max(1, Math.min(100, options.count ?? 1));
  const length = Math.max(4, Math.min(32, options.length ?? 24));
  const items: CUID2Item[] = [];
  const ids: string[] = [];

  for (let i = 0; i < count; i++) {
    const { id, decomposition } = generateSingleCUID2(length);
    ids.push(id);
    items.push({ id, index: i + 1, decomposition });
  }

  return {
    output: ids.join('\n'),
    data: {
      primaryId: items[0].id,
      ids,
      items,
      length,
      count,
      primaryDecomposition: items[0].decomposition,
    },
  };
}
