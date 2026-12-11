/**
 * Schema-less binary format decoders (Protobuf wire format, CBOR, ASN.1 DER)
 * plus a shared MessagePack/JSON-safe value normalizer.
 * All operations are client-side only and bounded by caller input limits.
 */

const MAX_DEPTH = 100;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function bigintToJsonValue(value: bigint): number | string {
  return value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(value) : value.toString();
}

/** Convert decoder output (BigInt, Map, Uint8Array, Date) into plain JSON-safe data. */
export function toJsonReadyValue(value: unknown): unknown {
  if (typeof value === 'bigint') return bigintToJsonValue(value);
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Uint8Array) return { $bytes: bytesToHex(value) };
  if (value instanceof Map) {
    const entries: Array<[unknown, unknown]> = [];
    let plainObject = true;
    const obj: Record<string, unknown> = {};
    for (const [k, v] of value) {
      if (typeof k !== 'string') plainObject = false;
      entries.push([toJsonReadyValue(k), toJsonReadyValue(v)]);
      if (typeof k === 'string') obj[k] = toJsonReadyValue(v);
    }
    return plainObject ? obj : { $map: entries };
  }
  if (Array.isArray(value)) return value.map(toJsonReadyValue);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, toJsonReadyValue(v)]));
  }
  return value;
}

/** Parse hex or base64 text into bytes, with strict validation. */
export function parseBinaryInput(text: string, format: 'hex' | 'base64'): Uint8Array {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Input is required');
  if (format === 'hex') {
    const clean = trimmed.replace(/[\s,:;-]+/g, '').replace(/^0x/gi, '');
    if (!/^(?:[0-9a-fA-F]{2})+$/.test(clean)) throw new Error('Expected hexadecimal bytes (even number of hex digits)');
    return Uint8Array.from({ length: clean.length / 2 }, (_, i) => Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16));
  }
  const clean = trimmed.replace(/\s/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean) || clean.length % 4 !== 0) throw new Error('Expected base64 input');
  try {
    return Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
  } catch {
    throw new Error('Expected base64 input');
  }
}

// ─── Protobuf wire format ───────────────────────────────────────────────────

export interface ProtobufField {
  field: number;
  wire: number;
  value?: unknown;
  message?: ProtobufField[];
  bytes?: string;
}

function readVarint(bytes: Uint8Array, pos: number): { value: bigint; next: number } {
  let result = 0n;
  let shift = 0n;
  const start = pos;
  while (pos < bytes.length && pos - start < 10) {
    const byte = bytes[pos];
    pos++;
    result |= BigInt(byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) return { value: result, next: pos };
    shift += 7n;
  }
  throw new Error('Truncated or overlong varint');
}

function tryPrintableUtf8(bytes: Uint8Array): string | null {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return /^[\t\n\r\x20-\x7e]*$/.test(text) ? text : null;
  } catch {
    return null;
  }
}

function decodeProtobufMessage(bytes: Uint8Array, depth: number): ProtobufField[] {
  if (depth > MAX_DEPTH) throw new Error('Protobuf nesting is too deep');
  const fields: ProtobufField[] = [];
  let pos = 0;
  while (pos < bytes.length) {
    const tag = readVarint(bytes, pos);
    pos = tag.next;
    const fieldNumber = Number(tag.value >> 3n);
    const wireType = Number(tag.value & 7n);
    if (fieldNumber === 0) throw new Error('Invalid protobuf field number 0');

    if (wireType === 0) {
      const value = readVarint(bytes, pos);
      pos = value.next;
      fields.push({ field: fieldNumber, wire: wireType, value: bigintToJsonValue(value.value) });
    } else if (wireType === 1) {
      if (pos + 8 > bytes.length) throw new Error('Truncated 64-bit field');
      let v = 0n;
      for (let i = 7; i >= 0; i--) v = (v << 8n) | BigInt(bytes[pos + i]);
      pos += 8;
      fields.push({ field: fieldNumber, wire: wireType, value: bigintToJsonValue(v) });
    } else if (wireType === 5) {
      if (pos + 4 > bytes.length) throw new Error('Truncated 32-bit field');
      let v = 0n;
      for (let i = 3; i >= 0; i--) v = (v << 8n) | BigInt(bytes[pos + i]);
      pos += 4;
      fields.push({ field: fieldNumber, wire: wireType, value: bigintToJsonValue(v) });
    } else if (wireType === 2) {
      const len = readVarint(bytes, pos);
      pos = len.next;
      const size = Number(len.value);
      if (size < 0 || pos + size > bytes.length) throw new Error('Length-delimited field exceeds input');
      const slice = bytes.subarray(pos, pos + size);
      pos += size;
      const text = tryPrintableUtf8(slice);
      if (text !== null) {
        fields.push({ field: fieldNumber, wire: wireType, value: text });
      } else {
        try {
          fields.push({ field: fieldNumber, wire: wireType, message: decodeProtobufMessage(slice, depth + 1) });
        } catch {
          fields.push({ field: fieldNumber, wire: wireType, bytes: bytesToHex(slice) });
        }
      }
    } else if (wireType === 3 || wireType === 4) {
      throw new Error('Protobuf groups (wire types 3/4) are deprecated and unsupported');
    } else {
      throw new Error(`Invalid protobuf wire type ${wireType}`);
    }
  }
  return fields;
}

/** Decode schema-less Protobuf wire format into a field tree (like `protoc --decode_raw`). */
export function decodeProtobuf(bytes: Uint8Array): ProtobufField[] {
  if (bytes.length === 0) throw new Error('Input is empty');
  return decodeProtobufMessage(bytes, 0);
}

// ─── CBOR (RFC 8949) ────────────────────────────────────────────────────────

const CBOR_BREAK = Symbol('break');

function halfFloatToNumber(u16: number): number {
  const sign = (u16 >> 15) & 1;
  const exp = (u16 >> 10) & 0x1f;
  const frac = u16 & 0x3ff;
  let value: number;
  if (exp === 0) value = (frac / 1024) * 2 ** -14;
  else if (exp === 31) value = frac === 0 ? Infinity : NaN;
  else value = (1 + frac / 1024) * 2 ** (exp - 15);
  return sign === 1 ? -value : value;
}

class CborReader {
  private pos = 0;
  constructor(private readonly bytes: Uint8Array) {}

  get done(): boolean {
    return this.pos >= this.bytes.length;
  }

  private byte(): number {
    if (this.pos >= this.bytes.length) throw new Error('Truncated CBOR input');
    return this.bytes[this.pos++];
  }

  private take(n: number): Uint8Array {
    if (this.pos + n > this.bytes.length) throw new Error('Truncated CBOR input');
    const slice = this.bytes.subarray(this.pos, this.pos + n);
    this.pos += n;
    return slice;
  }

  private argument(info: number): bigint | typeof CBOR_BREAK {
    if (info < 24) return BigInt(info);
    if (info === 24) return BigInt(this.byte());
    if (info === 25) { const b = this.take(2); return BigInt((b[0] << 8) | b[1]); }
    if (info === 26) { const b = this.take(4); return BigInt(((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0); }
    if (info === 27) { let v = 0n; for (const b of this.take(8)) v = (v << 8n) | BigInt(b); return v; }
    if (info === 31) return CBOR_BREAK;
    throw new Error(`Reserved CBOR additional information ${info}`);
  }

  decode(depth: number): unknown {
    if (depth > MAX_DEPTH) throw new Error('CBOR nesting is too deep');
    const initial = this.byte();
    const major = initial >> 5;
    const info = initial & 0x1f;

    if (major === 7) {
      if (info === 20) return false;
      if (info === 21) return true;
      if (info === 22 || info === 23) return null;
      if (info === 24) return { $simple: this.byte() };
      if (info === 25) { const b = this.take(2); return halfFloatToNumber((b[0] << 8) | b[1]); }
      if (info === 26) { const b = this.take(4); return new DataView(b.buffer, b.byteOffset, 4).getFloat32(0); }
      if (info === 27) { const b = this.take(8); return new DataView(b.buffer, b.byteOffset, 8).getFloat64(0); }
      if (info === 31) return CBOR_BREAK;
      throw new Error(`Reserved CBOR simple value ${info}`);
    }

    const arg = this.argument(info);

    if (major === 0) return typeof arg === 'bigint' ? bigintToJsonValue(arg) : arg;
    if (major === 1) {
      if (arg === CBOR_BREAK) throw new Error('Unexpected CBOR break');
      return bigintToJsonValue(-1n - (arg as bigint));
    }
    if (major === 2 || major === 3) {
      let data: Uint8Array;
      if (arg === CBOR_BREAK) {
        const chunks: Uint8Array[] = [];
        for (;;) {
          const chunkHeader = this.byte();
          if (chunkHeader === 0xff) break;
          const chunkMajor = chunkHeader >> 5;
          if (chunkMajor !== major) throw new Error('Indefinite-length chunks must have the same major type');
          const chunkArg = this.argument(chunkHeader & 0x1f);
          if (chunkArg === CBOR_BREAK) throw new Error('Indefinite-length chunks must be definite');
          chunks.push(this.take(Number(chunkArg)));
        }
        data = chunks.reduce((acc, c) => { const out = new Uint8Array(acc.length + c.length); out.set(acc); out.set(c, acc.length); return out; }, new Uint8Array(0));
      } else {
        data = this.take(Number(arg));
      }
      if (major === 2) return { $bytes: bytesToHex(data) };
      return new TextDecoder('utf-8', { fatal: true }).decode(data);
    }
    if (major === 4) {
      const items: unknown[] = [];
      if (arg === CBOR_BREAK) {
        for (;;) {
          const save = this.pos;
          const next = this.decode(depth + 1);
          if (next === CBOR_BREAK) break;
          if (save === this.pos) throw new Error('Malformed indefinite-length array');
          items.push(next);
        }
      } else {
        for (let i = 0; i < Number(arg); i++) items.push(this.decode(depth + 1));
      }
      return items;
    }
    if (major === 5) {
      const entries: Array<[unknown, unknown]> = [];
      let plainObject = true;
      const obj: Record<string, unknown> = {};
      const readEntry = () => {
        const key = this.decode(depth + 1);
        if (key === CBOR_BREAK) return false;
        const val = this.decode(depth + 1);
        entries.push([key, val]);
        if (typeof key === 'string') obj[key] = val;
        else if (typeof key === 'number') obj[String(key)] = val;
        else plainObject = false;
        return true;
      };
      if (arg === CBOR_BREAK) {
        while (readEntry()) { /* until break consumed by decode peek below */ }
      } else {
        for (let i = 0; i < Number(arg); i++) readEntry();
      }
      return plainObject ? obj : { $map: entries };
    }
    if (major === 6) {
      if (arg === CBOR_BREAK) throw new Error('Unexpected CBOR break');
      return this.decode(depth + 1);
    }
    throw new Error(`Unsupported CBOR major type ${major}`);
  }
}

/** Decode one CBOR data item (RFC 8949) into JSON-safe data. Trailing bytes are rejected. */
export function decodeCbor(bytes: Uint8Array): unknown {
  if (bytes.length === 0) throw new Error('Input is empty');
  const reader = new CborReader(bytes);
  const value = reader.decode(0);
  if (value === CBOR_BREAK) throw new Error('Unexpected CBOR break');
  if (!reader.done) throw new Error('Trailing bytes after CBOR value');
  return toJsonReadyValue(value);
}

// ─── ASN.1 DER ──────────────────────────────────────────────────────────────

export interface Asn1Node {
  tag: string;
  length: number;
  value?: unknown;
  children?: Asn1Node[];
}

const UNIVERSAL_NAMES: Record<number, string> = {
  1: 'BOOLEAN', 2: 'INTEGER', 3: 'BIT STRING', 4: 'OCTET STRING', 5: 'NULL',
  6: 'OBJECT IDENTIFIER', 7: 'Object Descriptor', 8: 'EXTERNAL', 9: 'REAL',
  10: 'ENUMERATED', 11: 'EMBEDDED PDV', 12: 'UTF8String', 16: 'SEQUENCE',
  17: 'SET', 18: 'NumericString', 19: 'PrintableString', 20: 'TeletexString',
  21: 'VideotexString', 22: 'IA5String', 23: 'UTCTime', 24: 'GeneralizedTime',
  25: 'GraphicString', 26: 'VisibleString', 27: 'GeneralString', 28: 'UniversalString',
  30: 'BMPString'
};

function oidToString(content: Uint8Array): string {
  if (content.length === 0) throw new Error('Empty OBJECT IDENTIFIER');
  const parts: string[] = [];
  const first = content[0];
  parts.push(first < 40 ? '0' : first < 80 ? '1' : '2', String(first < 40 ? first : first < 80 ? first - 40 : first - 80));
  let value = 0n;
  let pending = false;
  for (let i = 1; i < content.length; i++) {
    value = (value << 7n) | BigInt(content[i] & 0x7f);
    pending = true;
    if ((content[i] & 0x80) === 0) {
      parts.push(value.toString());
      value = 0n;
      pending = false;
    }
  }
  if (pending) throw new Error('Truncated OBJECT IDENTIFIER');
  return parts.join('.');
}

function integerToString(content: Uint8Array): string {
  if (content.length === 0) throw new Error('Empty INTEGER');
  let value = 0n;
  for (const b of content) value = (value << 8n) | BigInt(b);
  if ((content[0] & 0x80) !== 0) value -= 1n << BigInt(content.length * 8);
  return value.toString();
}

function parseAsn1(bytes: Uint8Array, pos: number, end: number, depth: number): { node: Asn1Node; next: number } {
  if (depth > MAX_DEPTH) throw new Error('ASN.1 nesting is too deep');
  if (pos >= end) throw new Error('Truncated ASN.1 input');
  const first = bytes[pos++];
  const cls = first >> 6;
  const constructed = (first & 0x20) !== 0;
  let tagNumber = first & 0x1f;
  if (tagNumber === 0x1f) {
    tagNumber = 0;
    let leading = true;
    for (;;) {
      if (pos >= end) throw new Error('Truncated ASN.1 tag');
      const b = bytes[pos++];
      if (leading && (b & 0x7f) === 0) throw new Error('Non-minimal ASN.1 tag encoding');
      leading = false;
      tagNumber = (tagNumber << 7) | (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
  }
  if (pos >= end) throw new Error('Truncated ASN.1 length');
  let length = bytes[pos++];
  if (length === 0x80) throw new Error('Indefinite length is not valid DER');
  if ((length & 0x80) !== 0) {
    const n = length & 0x7f;
    if (n === 0 || n > 4 || pos + n > end) throw new Error('Invalid ASN.1 length');
    length = 0;
    for (let i = 0; i < n; i++) length = (length << 8) | bytes[pos++];
    if (length < 128) throw new Error('Non-minimal ASN.1 length encoding');
  }
  if (pos + length > end) throw new Error('Truncated ASN.1 value');
  const content = bytes.subarray(pos, pos + length);
  const next = pos + length;

  const classNames = ['Universal', 'Application', 'Context', 'Private'];
  let tag: string;
  if (cls === 0) tag = UNIVERSAL_NAMES[tagNumber] ?? `Universal ${tagNumber}`;
  else tag = `${classNames[cls]} ${tagNumber}`;
  if (constructed && !(cls === 0 && (tagNumber === 16 || tagNumber === 17))) tag += ' (constructed)';

  const node: Asn1Node = { tag, length };
  if (constructed) {
    const children: Asn1Node[] = [];
    let childPos = pos;
    while (childPos < next) {
      const parsed = parseAsn1(bytes, childPos, next, depth + 1);
      children.push(parsed.node);
      childPos = parsed.next;
    }
    node.children = children;
    return { node, next };
  }

  switch (cls === 0 ? tagNumber : -1) {
    case 1: node.value = content.length === 1 ? content[0] !== 0 : (() => { throw new Error('Invalid BOOLEAN length'); })(); break;
    case 2: case 10: node.value = integerToString(content); break;
    case 5: if (content.length !== 0) throw new Error('NULL must have zero length'); node.value = null; break;
    case 6: node.value = oidToString(content); break;
    case 12: node.value = new TextDecoder('utf-8', { fatal: true }).decode(content); break;
    case 18: case 19: case 20: case 21: case 22: case 25: case 26: case 27:
      node.value = Array.from(content, (b) => String.fromCharCode(b)).join(''); break;
    case 23: case 24: node.value = Array.from(content, (b) => String.fromCharCode(b)).join(''); break;
    case 28: {
      if (content.length % 4 !== 0) throw new Error('Invalid UniversalString length');
      let s = '';
      for (let i = 0; i < content.length; i += 4) s += String.fromCodePoint((content[i] << 24) | (content[i + 1] << 16) | (content[i + 2] << 8) | content[i + 3]);
      node.value = s; break;
    }
    case 30: {
      if (content.length % 2 !== 0) throw new Error('Invalid BMPString length');
      let s = '';
      for (let i = 0; i < content.length; i += 2) s += String.fromCharCode((content[i] << 8) | content[i + 1]);
      node.value = s; break;
    }
    case 3: node.value = content.length > 0 ? bytesToHex(content.subarray(1)) : ''; break;
    default: node.value = bytesToHex(content); break;
  }
  return { node, next };
}

/** Decode one DER-encoded ASN.1 value into a tagged tree. Trailing bytes are rejected. */
export function decodeAsn1(bytes: Uint8Array): Asn1Node {
  if (bytes.length === 0) throw new Error('Input is empty');
  const { node, next } = parseAsn1(bytes, 0, bytes.length, 0);
  if (next !== bytes.length) throw new Error('Trailing bytes after ASN.1 value');
  return node;
}
