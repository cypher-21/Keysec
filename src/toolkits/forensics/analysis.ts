import { load, JSON_SCHEMA } from 'js-yaml';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { calculateEntropy, detectFileType, scanStrings } from './utils';

export interface Indicator { type: string; value: string; count: number; locations: { offset: number; line: number }[] }
export function extractIndicators(text: string): Indicator[] {
  if (text.length > 1_000_000) throw new Error('Input exceeds 1 million characters');
  const found = new Map<string, Indicator>();
  const patterns: [string, RegExp, (s: string) => boolean][] = [
    ['url', /\b(?:https?|hxxps?):\/\/[^\s<>"']+/gi, () => true],
    ['email', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}\b/gi, () => true],
    ['ipv4', /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, s => s.split('.').every(n => +n <= 255 && (n === '0' || !n.startsWith('0')))],
    ['ipv6', /(?<![\w:])(?:[\da-f]{0,4}:){2,7}[\da-f]{0,4}(?![\w:])/gi, s => { try { return new URL(`http://[${s}]/`).hostname.startsWith('['); } catch { return false; } }],
    ['sha256', /\b[\da-f]{64}\b/gi, () => true],
    ['sha1', /\b[\da-f]{40}\b/gi, () => true],
    ['md5', /\b[\da-f]{32}\b/gi, () => true],
    ['cve', /\bCVE-\d{4}-\d{4,}\b/gi, () => true],
    ['domain', /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\b/gi, s => s.length <= 253],
  ];
  // Line starts let us calculate source locations without rescanning the input per match.
  const starts = [0];
  for (const match of text.matchAll(/\r\n|\n|\r/g)) starts.push(match.index + match[0].length);
  const lineAt = (offset: number) => {
    let lo = 0, hi = starts.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (starts[mid] <= offset) lo = mid + 1; else hi = mid; }
    return lo;
  };
  let matches = 0;
  for (const [type, pattern, valid] of patterns) {
    for (const match of text.matchAll(pattern)) {
      if (!valid(match[0])) continue;
      if (++matches > 20000) throw new Error('Too many indicators; split the input into smaller portions');
      const value = match[0];
      const key = `${type}:${type === 'url' ? value : value.toLowerCase()}`;
      const item = found.get(key) ?? { type, value, count: 0, locations: [] };
      item.count++;
      item.locations.push({ offset: match.index!, line: lineAt(match.index!) });
      found.set(key, item);
    }
  }
  return [...found.values()].sort((a, b) => a.locations[0].offset - b.locations[0].offset);
}
export function defang(value: string): string { return value.replace(/^(\s*)http/i, '$1hxxp').replace(/(?<!\[)\.(?!\])/g, '[.]').replace(/(?<!\[)@(?!\])/g, '[@]'); }
export function refang(value: string): string { return value.replace(/^(\s*)hxxp/i, '$1http').replace(/\[\.\]/g, '.').replace(/\[@\]/g, '@'); }
export function indicatorsCSV(items: Indicator[], defanged = true): string {
  const cell = (v: string) => '"' + (/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"';
  return ['type,value,count,lines', ...items.map(i => [i.type, defanged ? defang(i.value) : i.value, String(i.count), i.locations.map(l => l.line).join(';')].map(cell).join(','))].join('\n');
}

export interface DecodeCandidate { operations: string[]; output: string }
/** Bounded breadth-first candidates: decoding is a hypothesis, never a verdict. */
export function guidedDecode(input: string, depth = 4): DecodeCandidate[] {
  if (input.length > 100000 || !Number.isInteger(depth) || depth < 1 || depth > 6) throw new Error('Use at most 100 KB and 1–6 layers');
  const candidates: DecodeCandidate[] = [];
  let frontier: DecodeCandidate[] = [{ operations: [], output: input }];
  const seen = new Set([input]);
  const utf8 = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  for (let level = 0; level < depth; level++) {
    const next: DecodeCandidate[] = [];
    for (const current of frontier) {
      const text = current.output.trim();
      const decoders: [string, () => string][] = [];
      if (/%[\da-f]{2}/i.test(text)) decoders.push(['URL decode', () => decodeURIComponent(text)]);
      if (/^(?:[\da-f]{2}\s*){2,}$/i.test(text)) decoders.push(['Hex → UTF-8', () => utf8(Uint8Array.from(text.replace(/\s/g, '').match(/../g)!, b => parseInt(b, 16)))]);
      if (/^[\w+/-]+={0,2}$/.test(text) && text.length >= 4 && text.length % 4 !== 1) decoders.push(['Base64 → UTF-8', () => utf8(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))]);
      for (const [name, decode] of decoders) {
        try {
          const output = decode();
          if (!output || output.length > 100000 || seen.has(output) || /[\x00-\x08\x0E-\x1F]/.test(output)) continue;
          seen.add(output);
          const candidate = { operations: [...current.operations, name], output };
          candidates.push(candidate); next.push(candidate);
          if (candidates.length >= 32) return candidates;
        } catch { /* Invalid bytes are not silently replaced. */ }
      }
    }
    frontier = next;
  }
  return candidates;
}

export type Epoch = 'unix-s' | 'unix-ms' | 'unix-us' | 'unix-ns' | 'filetime' | 'webkit' | 'mac';
const epochs: Record<Epoch, { scale: bigint; offset: bigint }> = {
  'unix-s': { scale: 1_000_000_000n, offset: 0n }, 'unix-ms': { scale: 1_000_000n, offset: 0n },
  'unix-us': { scale: 1000n, offset: 0n }, 'unix-ns': { scale: 1n, offset: 0n },
  filetime: { scale: 100n, offset: 11644473600n * 1_000_000_000n },
  webkit: { scale: 1000n, offset: 11644473600n * 1_000_000_000n },
  mac: { scale: 1_000_000_000n, offset: 2082844800n * 1_000_000_000n },
};
export function convertTimestamp(value: string, epoch: Epoch) {
  if (!/^[+-]?\d{1,30}$/.test(value.trim()) || !Object.hasOwn(epochs, epoch)) throw new Error('Expected an integer timestamp and a supported epoch');
  const { scale, offset } = epochs[epoch];
  const ns = BigInt(value.trim()) * scale - offset;
  const split = (total: bigint, unit: bigint) => {
    const remainder = ((total % unit) + unit) % unit;
    return { value: String((total - remainder) / unit), remainderNanoseconds: String(remainder) };
  };
  const milliseconds = BigInt(split(ns, 1000000n).value);
  if (milliseconds < -8640000000000000n || milliseconds > 8640000000000000n) throw new Error('Timestamp is outside the supported date range');
  return { utc: new Date(Number(milliseconds)).toISOString(), unixNanoseconds: String(ns),
    epochs: Object.fromEntries(Object.entries(epochs).map(([name, def]) => [name, split(ns + def.offset, def.scale)])),
    note: 'UTC display has millisecond precision. Exact nanoseconds and conversion remainders are retained.' };
}

export function analyzeEmail(raw: string) {
  if (raw.length > 1_000_000) throw new Error('Email exceeds 1 MB');
  const headerText = raw.replace(/\r\n?/g, '\n').split('\n\n', 1)[0].replace(/\n[ \t]+/g, ' ');
  const headers = headerText.split('\n').flatMap(line => {
    const split = line.indexOf(':');
    return split > 0 ? [{ name: line.slice(0, split).toLowerCase(), value: line.slice(split + 1).trim() }] : [];
  });
  const values = (name: string) => headers.filter(h => h.name === name).map(h => h.value);
  const received = values('received').reverse().map((hop, i) => {
    const date = hop.slice(hop.lastIndexOf(';') + 1).trim();
    const ms = Date.parse(date);
    return { hop: i + 1, raw: hop, reportedTimeUTC: Number.isNaN(ms) ? null : new Date(ms).toISOString() };
  });
  return { from: values('from'), replyTo: values('reply-to'), returnPath: values('return-path'), subject: values('subject'),
    received, reportedAuthentication: values('authentication-results'), indicators: extractIndicators(raw),
    limitations: ['Headers can be forged. SPF, DKIM and DMARC claims are reported, not independently verified.', 'MIME attachments and encoded bodies are not decoded. Received hops are shown in header order, oldest first.'] };
}

const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const array = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
/** Redacted summary is an allowlist, not a copy of attacker-controlled HAR fields. */
export function inspectHar(raw: string) {
  if (raw.length > 5_000_000) throw new Error('HAR exceeds 5 MB');
  const root = record(JSON.parse(raw)); const log = record(root.log);
  if (!Array.isArray(log.entries) || log.entries.length > 10000) throw new Error('Expected a HAR log with at most 10,000 entries');
  return { format: 'KeySec redacted HAR summary v1', limitations: 'Not a HAR replacement. Bodies, header values, cookies, URL paths, user info and query values are excluded. Hostnames may still be sensitive.',
    requests: log.entries.map((entry, index) => {
      const item = record(entry), request = record(item.request), response = record(item.response);
      let origin = 'Invalid URL'; let queryCount = 0;
      try { const url = new URL(String(request.url)); origin = url.origin; queryCount = [...url.searchParams].length; } catch { /* Retain no unparsed URL. */ }
      const headers = array(request.headers).map(h => String(record(h).name).toLowerCase());
      const responseHeaders = array(response.headers).map(h => String(record(h).name).toLowerCase());
      const method = String(request.method);
      return { index, origin, method: /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|CONNECT|TRACE)$/.test(method) ? method : 'OTHER',
        status: typeof response.status === 'number' ? response.status : null, durationMs: typeof item.time === 'number' ? item.time : null,
        queryCount, hasRequestBody: !!request.postData, hasAuthorization: headers.includes('authorization'),
        hasCookies: headers.includes('cookie') || array(request.cookies).length > 0,
        hasSetCookie: responseHeaders.includes('set-cookie'), hasCSP: responseHeaders.includes('content-security-policy'),
        hasHSTS: responseHeaders.includes('strict-transport-security') };
    }) };
}

export function inspectSigma(raw: string) {
  if (raw.length > 100000) throw new Error('Rule exceeds 100 KB');
  const rule = record(load(raw, { schema: JSON_SCHEMA }));
  const errors: string[] = [];
  if (typeof rule.title !== 'string' || !rule.title.trim()) errors.push('title must be a non-empty string');
  if (!Object.keys(record(rule.logsource)).length) errors.push('logsource must be a non-empty mapping');
  const detection = record(rule.detection);
  const condition = detection.condition;
  const validCondition = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
  if (!(validCondition(condition) || (Array.isArray(condition) && condition.length && condition.every(validCondition)))) {
    errors.push('detection.condition must be a non-empty string or list of non-empty strings');
  }
  const selectors = Object.keys(detection).filter(k => k !== 'condition' && k !== 'timeframe');
  if (!selectors.length) errors.push('At least one detection selector is required');
  if (rule.level !== undefined && !['informational', 'low', 'medium', 'high', 'critical'].includes(String(rule.level))) errors.push('Invalid level');
  return { structuralChecksPassed: !errors.length, errors, title: rule.title, logsource: rule.logsource, selectors, condition: detection.condition,
    limitation: 'Structural assistance only. Conditions, modifiers, correlations and backend mappings are not compiled or executed. This is not full Sigma conformance validation.' };
}

export async function triageFile(file: File) {
  if (!(file instanceof Blob) || file.size > 20 * 1024 * 1024) throw new Error('Select a file up to 20 MiB');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { strings } = scanStrings(bytes.buffer.slice(0, 1_000_000), 6, 200);
  return { name: file.name, size: file.size, sha256: bytesToHex(sha256(bytes)), signature: detectFileType(bytes.buffer), entropyBitsPerByte: calculateEntropy(bytes),
    strings: strings.map(entry => entry.value),
    limitation: 'Descriptive file triage, not a malware verdict. Strings are sampled from the first 1 MB and limited to 200.' };
}
