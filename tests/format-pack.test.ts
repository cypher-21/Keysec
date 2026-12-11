import { describe, it, expect } from 'vitest';
import { encode as msgpackEncode } from '@msgpack/msgpack';
import { decodeProtobuf, decodeCbor, decodeAsn1, parseBinaryInput } from '@/toolkits/parsers/binary-formats';
import { validateLuhn, validateIban, parseDateTime } from '@/toolkits/developer/utils';
import { executeTool } from '@/core/execution';
import { allTools } from '@/core/registry';

function tool(id: string) {
  const found = allTools.find((t) => t.id === id);
  if (!found) throw new Error(`missing tool ${id}`);
  return found;
}

async function run(id: string, inputs: Record<string, unknown>) {
  const result = await executeTool(tool(id), inputs);
  expect(result.success, result.error).toBe(true);
  return String(result.output);
}

const hex = (s: string) => parseBinaryInput(s, 'hex');

describe('protobuf wire decode', () => {
  it('decodes varint and string fields', () => {
    expect(decodeProtobuf(hex('08960112026869'))).toEqual([
      { field: 1, wire: 0, value: 150 },
      { field: 2, wire: 2, value: 'hi' }
    ]);
  });

  it('decodes nested messages', () => {
    expect(decodeProtobuf(hex('0a020805'))).toEqual([
      { field: 1, wire: 2, message: [{ field: 1, wire: 0, value: 5 }] }
    ]);
  });

  it('rejects truncated and invalid wire data', () => {
    expect(() => decodeProtobuf(hex('08'))).toThrow();
    expect(() => decodeProtobuf(hex('00'))).toThrow();
    expect(() => decodeProtobuf(hex('0f00'))).toThrow();
  });

  it('tool accepts base64 input', async () => {
    const b64 = Buffer.from(hex('08960112026869')).toString('base64');
    const out = JSON.parse(await run('protobuf-decode', { text: b64, inputFormat: 'base64' }));
    expect(out[1]).toMatchObject({ field: 2, value: 'hi' });
  });
});

describe('CBOR decode (RFC 8949 examples)', () => {
  it('decodes integers, text, maps, arrays and floats', () => {
    expect(decodeCbor(hex('00'))).toBe(0);
    expect(decodeCbor(hex('1818'))).toBe(24);
    expect(decodeCbor(hex('3863'))).toBe(-100);
    expect(decodeCbor(hex('a161616162'))).toEqual({ a: 'b' });
    expect(decodeCbor(hex('83010203'))).toEqual([1, 2, 3]);
    expect(decodeCbor(hex('9fff'))).toEqual([]);
    expect(decodeCbor(hex('f93c00'))).toBe(1);
    expect(decodeCbor(hex('fb3ff199999999999a'))).toBeCloseTo(1.1, 10);
    expect(decodeCbor(hex('f4'))).toBe(false);
    expect(decodeCbor(hex('f6'))).toBeNull();
  });

  it('rejects trailing bytes and truncated input', () => {
    expect(() => decodeCbor(hex('0000'))).toThrow('Trailing');
    expect(() => decodeCbor(hex('82'))).toThrow();
  });
});

describe('MessagePack decode tool', () => {
  it('decodes a hand-built map{string:int} byte sequence', async () => {
    const out = JSON.parse(await run('msgpack-decode', { text: '81a16101', inputFormat: 'hex' }));
    expect(out).toEqual({ a: 1 });
  });

  it('round-trips values produced by the reference encoder', async () => {
    const bytes = msgpackEncode({ name: 'Alice', tags: ['a', 'b'], n: 42 });
    const b64 = Buffer.from(bytes).toString('base64');
    const out = JSON.parse(await run('msgpack-decode', { text: b64, inputFormat: 'base64' }));
    expect(out).toEqual({ name: 'Alice', tags: ['a', 'b'], n: 42 });
  });
});

describe('ASN.1 DER decode', () => {
  it('decodes a SEQUENCE of INTEGER and UTF8String', () => {
    expect(decodeAsn1(hex('300702012a0c026869'))).toEqual({
      tag: 'SEQUENCE',
      length: 7,
      children: [
        { tag: 'INTEGER', length: 1, value: '42' },
        { tag: 'UTF8String', length: 2, value: 'hi' }
      ]
    });
  });

  it('decodes OBJECT IDENTIFIER arcs', () => {
    const node = decodeAsn1(hex('06062a864886f70d'));
    expect(node.tag).toBe('OBJECT IDENTIFIER');
    expect(node.value).toBe('1.2.840.113549');
  });

  it('rejects trailing bytes', () => {
    expect(() => decodeAsn1(hex('02012a00'))).toThrow('Trailing');
  });
});

describe('Luhn and IBAN validators', () => {
  it('validates card numbers and brands', () => {
    expect(validateLuhn('4111 1111 1111 1111')).toMatchObject({ valid: true, brand: 'Visa' });
    expect(validateLuhn('5500 0055 5555 5559')).toMatchObject({ valid: true, brand: 'Mastercard' });
    expect(validateLuhn('378282246310005')).toMatchObject({ valid: true, brand: 'American Express' });
    expect(validateLuhn('4111111111111112').valid).toBe(false);
    expect(validateLuhn('not-a-card').valid).toBe(false);
  });

  it('validates IBAN structure and MOD-97', () => {
    expect(validateIban('GB29 NWBK 6016 1331 9268 19')).toMatchObject({ valid: true, country: 'GB' });
    expect(validateIban('DE89370400440532013000')).toMatchObject({ valid: true, country: 'DE' });
    expect(validateIban('GB29NWBK60161331926818').valid).toBe(false);
    expect(validateIban('GB29NWBK6016').valid).toBe(false);
  });
});

describe('multi-format date/time parser', () => {
  const expectedMs = Date.UTC(2024, 0, 15, 10, 30, 0);
  it('parses ISO 8601, log format, RFC 2822 and slash dates to the same instant', () => {
    expect(parseDateTime('2024-01-15T10:30:00Z').epochMs).toBe(expectedMs);
    expect(parseDateTime('2024-01-15T12:30:00+02:00').epochMs).toBe(expectedMs);
    expect(parseDateTime('15/Jan/2024:10:30:00').epochMs).toBe(expectedMs);
    expect(parseDateTime('Mon, 15 Jan 2024 10:30:00 GMT').epochMs).toBe(expectedMs);
    expect(parseDateTime('01/15/2024 10:30:00').epochMs).toBe(expectedMs);
    expect(parseDateTime('15/01/2024 10:30:00').epochMs).toBe(expectedMs);
    expect(parseDateTime('2024-01-15 10:30:00')).toMatchObject({ epochSeconds: expectedMs / 1000, iso: '2024-01-15T10:30:00.000Z' });
  });

  it('rejects unsupported formats and impossible dates', () => {
    expect(() => parseDateTime('next tuesday-ish')).toThrow();
    expect(() => parseDateTime('2024-02-31T00:00:00Z')).toThrow();
  });
});
