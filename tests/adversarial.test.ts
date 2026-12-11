import { describe, it, expect } from 'vitest';
import { executeTool } from '@/core/execution';
import { allTools } from '@/core/registry';
import { ModernCiphers } from '@/toolkits/cipher/modern-ciphers';
import { HashFunctions } from '@/toolkits/hash/utils';
import { decodeProtobuf, decodeCbor } from '@/toolkits/parsers/binary-formats';
import { parseDateTime, validateLuhn, validateIban } from '@/toolkits/developer/utils';
import { runMagicChain, detectEncoding, decodeJwtParts } from '@/lib/magic-detection';

function tool(id: string) {
  const found = allTools.find((t) => t.id === id);
  if (!found) throw new Error(`missing tool ${id}`);
  return found;
}

/** Assert the tool fails cleanly (success:false with a message), never crashes or hangs. */
async function expectToolError(id: string, inputs: Record<string, unknown>) {
  const result = await executeTool(tool(id), inputs);
  expect(result.success, `${id} should reject ${JSON.stringify(inputs).slice(0, 80)}`).toBe(false);
  expect(typeof result.error).toBe('string');
  expect((result.error as string).length).toBeGreaterThan(0);
}

async function runOk(id: string, inputs: Record<string, unknown>): Promise<string> {
  const result = await executeTool(tool(id), inputs);
  expect(result.success, result.error).toBe(true);
  return String(result.output);
}

describe('adversarial: parsers matrix rejects malformed input cleanly', () => {
  it.each([
    ['json-to-toml', { text: '{bad json' }],
    ['json-to-toml', { text: '[1,2' }],
    ['yaml-to-xml', { text: 'a: [' }],
    ['yaml-to-csv', { text: 'a: [' }],
    ['xml-to-yaml', { text: '<a><b></a>' }],
    ['xml-to-csv', { text: '<a><b></a>' }],
    ['xml-to-toml', { text: 'not xml at all <<<' }],
    ['toml-to-yaml', { text: 'a = 1\na = 2' }],
    ['toml-to-csv', { text: 'a = "unterminated' }],
    ['toml-validator', { text: 'a = ' }],
    ['yaml-validator', { text: 'a: [1,\n  b: }' }],
    ['csv-validator', { text: 'a,b\n"unclosed' }],
  ])('%s rejects malformed input', async (id, inputs) => {
    await expectToolError(id, inputs);
  });

  it('yaml scalar to TOML wraps under value key instead of crashing', async () => {
    const out = await runOk('yaml-to-toml', { text: 'just a scalar string' });
    expect(out.length).toBeGreaterThan(0);
  });

  it('unicode survives JSON<->YAML conversion', async () => {
    const yaml = await runOk('json-to-yaml', { text: '{"emoji":"🔐","text":"héllo wörld"}' });
    expect(yaml).toContain('🔐');
    expect(yaml).toContain('héllo');
  });
});

describe('adversarial: crypto parity tools', () => {
  it('unicode plaintext round-trips through 3DES, Rabbit and OpenSSL', async () => {
    const pt = 'héllo 🔐 ünïcode';
    const des = await runOk('triple-des-encrypt', { text: pt, key: '123456789012345678901234', mode: 'CBC', keyFormat: 'utf8', iv: '0102030405060708', outputFormat: 'hex' });
    expect(await runOk('triple-des-decrypt', { text: des, key: '123456789012345678901234', mode: 'CBC', keyFormat: 'utf8', iv: '0102030405060708', inputFormat: 'hex' })).toBe(pt);

    const rabbit = await runOk('rabbit-encrypt', { text: pt, key: '0123456789abcdef', keyFormat: 'utf8', iv: '0102030405060708', outputFormat: 'base64' });
    expect(await runOk('rabbit-decrypt', { text: rabbit, key: '0123456789abcdef', keyFormat: 'utf8', iv: '0102030405060708', inputFormat: 'base64' })).toBe(pt);

    const ssl = await runOk('openssl-encrypt', { text: pt, key: 'päss phrase 🔑' });
    expect(await runOk('openssl-decrypt', { text: ssl, key: 'päss phrase 🔑' })).toBe(pt);
  });

  it('rejects bad keys, IVs and ciphertexts', async () => {
    await expectToolError('triple-des-encrypt', { text: 'x', key: 'short', mode: 'CBC', keyFormat: 'utf8', outputFormat: 'hex' });
    await expectToolError('triple-des-encrypt', { text: 'x', key: 'abc', mode: 'CBC', keyFormat: 'hex', outputFormat: 'hex' });
    await expectToolError('rabbit-encrypt', { text: 'x', key: 'short', keyFormat: 'utf8', outputFormat: 'base64' });
    await expectToolError('rabbit-decrypt', { text: 'aGVsbG8=', key: '0123456789abcdef', keyFormat: 'utf8', iv: '00' });
    await expectToolError('openssl-decrypt', { text: 'aGVsbG8=', key: 'pw' });
    await expectToolError('openssl-decrypt', { text: 'U2FsdGVkX1+truncated-equals', key: 'pw' });
    expect(() => ModernCiphers.opensslEncrypt('x', '')).toThrow();
    expect(() => ModernCiphers.opensslDecrypt('aGVsbG8=', '')).toThrow();
    expect(() => HashFunctions.hmac('x', 'k', 'NOPE')).toThrow('Unsupported');
    expect(() => HashFunctions.hmac('x', 'abc', 'SHA-256', 'hex')).toThrow();
    await expectToolError('hmac', { text: 'x', key: 'abc', algorithm: 'SHA-256', keyFormat: 'hex' });
  });
});

describe('adversarial: binary format decoders', () => {
  it('protobuf rejects empty, garbage and truncated input via the tool', async () => {
    await expectToolError('protobuf-decode', { text: 'zz', inputFormat: 'hex' });
    await expectToolError('protobuf-decode', { text: '08', inputFormat: 'hex' });
    await expectToolError('protobuf-decode', { text: '0f00', inputFormat: 'hex' });
    await expectToolError('protobuf-decode', { text: 'not!base64!', inputFormat: 'base64' });
  });

  it('CBOR rejects bare break, truncation and trailing bytes; depth bomb is capped', async () => {
    await expectToolError('cbor-decode', { text: 'ff', inputFormat: 'hex' });
    await expectToolError('cbor-decode', { text: '5f', inputFormat: 'hex' });
    const bomb = '9f'.repeat(150) + 'ff'.repeat(150);
    expect(() => decodeCbor(Uint8Array.from(Buffer.from(bomb, 'hex')))).toThrow(/deep|Truncated|break/i);
  });

  it('ASN.1 rejects empty INTEGER/OID and trailing garbage; empty SEQUENCE is valid', async () => {
    await expectToolError('asn1-decode', { text: '0200', inputFormat: 'hex' });
    await expectToolError('asn1-decode', { text: '0600', inputFormat: 'hex' });
    const emptySeq = JSON.parse(await runOk('asn1-decode', { text: '3000', inputFormat: 'hex' }));
    expect(emptySeq.children).toEqual([]);
  });

  it('MessagePack rejects truncated input', async () => {
    await expectToolError('msgpack-decode', { text: '81a161', inputFormat: 'hex' });
    await expectToolError('msgpack-decode', { text: 'zz', inputFormat: 'hex' });
  });

  it('large valid protobuf input decodes without timing out', async () => {
    const hexLarge = '0801'.repeat(25000);
    const fields = decodeProtobuf(Uint8Array.from(Buffer.from(hexLarge, 'hex')));
    expect(fields.length).toBe(25000);
    expect(fields[24999]).toEqual({ field: 1, wire: 0, value: 1 });
  });
});

describe('adversarial: validators and date parser', () => {
  it('Luhn handles formatting noise and rejects non-digits', () => {
    expect(validateLuhn('4111-1111-1111-1111').valid).toBe(true);
    expect(validateLuhn('4111a11111111111').valid).toBe(false);
    expect(validateLuhn('123').valid).toBe(false);
    expect(validateLuhn('').valid).toBe(false);
  });

  it('IBAN accepts lowercase/spaced input and rejects bad checksums', () => {
    expect(validateIban('gb29 nwbk 6016 1331 9268 19').valid).toBe(true);
    expect(validateIban('GB29NWBK60161331926818').valid).toBe(false);
    expect(validateIban('XX00INVALID').valid).toBe(false);
  });

  it('datetime parser rejects impossible times and dates instead of rolling over', () => {
    expect(() => parseDateTime('2024-01-15T25:00:00Z')).toThrow();
    expect(() => parseDateTime('2024-01-15T10:60:00Z')).toThrow();
    expect(() => parseDateTime('2024-01-15T10:30:60Z')).toThrow();
    expect(() => parseDateTime('2024-13-01T00:00:00Z')).toThrow();
    expect(() => parseDateTime('31/13/2024')).toThrow();
    expect(() => parseDateTime('2024-02-31T00:00:00Z')).toThrow();
  });

  it('datetime parser keeps fractional seconds and offsets exact', () => {
    expect(parseDateTime('2024-01-15T10:30:00.500Z').epochMs).toBe(Date.UTC(2024, 0, 15, 10, 30, 0, 500));
    expect(parseDateTime('2024-01-15T15:30:00+05:00').epochMs).toBe(Date.UTC(2024, 0, 15, 10, 30, 0));
    expect(parseDateTime('2024-01-15T05:30:00-0500').epochMs).toBe(Date.UTC(2024, 0, 15, 10, 30, 0));
  });
});

describe('adversarial: magic engine edge cases', () => {
  it('never crashes on garbage inputs', () => {
    for (const input of ['', '   ', '%zz%gg', '####', 'a', '..', '%', '====', '\x00\x01\x02']) {
      expect(() => runMagicChain(input)).not.toThrow();
      expect(() => detectEncoding(input)).not.toThrow();
    }
    expect(runMagicChain('').chain).toEqual([]);
    expect(runMagicChain('%zz%gg').chain).toEqual([]);
  });

  it('decodeJwtParts handles malformed tokens', () => {
    expect(decodeJwtParts('a.b')).toBeNull();
    expect(decodeJwtParts('..')).toBeNull();
    expect(decodeJwtParts('aGVsbG8.aGVsbG8.c2ln')).toBeNull();
    expect(decodeJwtParts('')).toBeNull();
  });
});
