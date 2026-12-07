import { checkGenerator } from './generator-vectors';
import { readFile } from 'node:fs/promises';
import { checkCompressionVector } from './compression-vectors';
import { parserVectors } from './parser-vectors';
import { createHash, createHmac, createPublicKey } from 'node:crypto';
import { it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { allTools } from '@/core/registry';
import { executeTool } from '@/core/execution';
import { keyFixture } from './catalog-key-fixtures';
it('executes available catalog examples and records missing fixtures honestly', async () => {
  const digests: Record<string, string> = {
    md5: 'md5', sha1: 'sha1', sha224: 'sha224', sha256: 'sha256', sha384: 'sha384',
    sha512: 'sha512', 'sha3-256': 'sha3-256', ripemd160: 'ripemd160',
    sm3: 'sm3', blake2b: 'blake2b512', blake2s: 'blake2s256',
  };
  // Known answers for the fixed inputs in catalog-fixtures, independent of tool output.
  const expected: Record<string, string | Uint8Array> = {
    'base64-encode': Buffer.from('Hello world').toString('base64'), 'base64-decode': 'Hello',
    'url-encode': encodeURIComponent('Hello world'), 'url-decode': 'Hello world',
    'hex-encode': '48 65 6C 6C 6F 20 77 6F 72 6C 64', 'hex-decode': 'Hello',
    'hex-to-bytes': Uint8Array.of(72,105), 'bytes-to-hex': '4869', 'bytes-to-base64': 'SGk=', 'bytes-to-utf8': 'Hi',
    'html-encode': 'Hello world', 'html-decode': '<test>', 'binary-decode': 'Hi',
    'ascii-decode': 'Hi', 'decimal-decode': 'Hi', 'octal-decode': 'Hi', 'morse-code-decode': 'HI',
    'base32-decode': 'Hi', 'base85-decode': 'Hello', 'base58check-decode': 'hello world',
    'base-n-decode': '255', 'brainfuck-decode': 'A', 'unicode-decode': 'Hi', 'uudecode': 'Cat',
    'quoted-printable-decode': 'hello world', 'gzip-decompress': 'Hello world',
    'zlib-inflate': 'Hello world', 'raw-inflate': 'Hello world', 'brotli-decompress': 'Hello world',
  };
  const headers: Record<string, Record<string, unknown>> = {
    'pe-parser': {machine:'Intel 386', numberOfSections:0, isDLL:false},
    'elf-parser': {class:'64-bit', endianness:'Little-endian', osABI:'System V'},
    'macho-parser': {architecture:'64-bit', endianness:'Little-endian', cpuType:'x86_64', fileType:'Executable'},
  };
  const hashes: Record<string, {inputs: Record<string, unknown>; output: string}> = JSON.parse(await readFile('tests/fixtures/hash-answers.json', 'utf8'));
  const encodings: Record<string, {inputs: Record<string, unknown>; output: string | number[]; file?: string}> =
    JSON.parse(await readFile('tests/fixtures/encoding-answers.json', 'utf8'));
  const ciphers: Record<string, {inputs: Record<string, unknown>; output: string}> =
    JSON.parse(await readFile('tests/fixtures/cipher-answers.json', 'utf8'));
  const rows = [];
  for (const tool of allTools) {
    if (process.env.KEYSEC_AUDIT_SCOPE === 'defensive' && tool.category === 'security') {
      rows.push({ id: tool.id, status: 'needs-fixture', reason: 'Generation excluded from defensive audit' });
      continue;
    }
    const inputs = await keyFixture(tool);
    const missing = tool.inputs.filter(f => f.required && (inputs[f.name] === '' || inputs[f.name] === undefined));
    if (tool.execution === 'main' || tool.customComponent || missing.length) {
      rows.push({id:tool.id,status:'needs-fixture',reason: tool.execution === 'main' ? 'browser required' : tool.customComponent ? 'custom interface' : missing.map(f=>f.name).join(', ')}); continue;
    }
    const result = await executeTool(tool,inputs);
    const hashVector = hashes[tool.id];
    if (hashVector) {
      const actual = await executeTool(tool, hashVector.inputs);
      expect(actual, tool.id).toMatchObject({ success: true, output: hashVector.output });
    }
    if (tool.category === 'hash') expect(hashVector, tool.id).toBeDefined();
    const encoding = encodings[tool.id];
    if (tool.category === 'encoding') expect(encoding, tool.id).toBeDefined();
    if (encoding) {
      const values = { ...encoding.inputs };
      if (encoding.file) values.file = new File([await readFile(encoding.file)], 'icon.png', { type: 'image/png' });
      const actual = await executeTool(tool, values);
      const output = Array.isArray(encoding.output) ? Uint8Array.from(encoding.output) : encoding.output;
      expect(actual, tool.id).toMatchObject({ success: true, output });
    }
    const cipher = ciphers[tool.id];
    if (tool.category === 'cipher') expect(cipher, tool.id).toBeDefined();
    if (cipher) {
      const actual = await executeTool(tool, cipher.inputs);
      expect(actual, tool.id).toMatchObject({ success: true, output: cipher.output });
    }
    const algorithm = digests[tool.id];
    if (algorithm) {
      expect(result.output, tool.id).toBe(createHash(algorithm).update(String(inputs.text)).digest('hex'));
    }
    if (tool.id in expected) expect(result.output, tool.id).toEqual(expected[tool.id]);
    const hmac = tool.id === 'hmac-sha256' || tool.id === 'hmac-md5';
    if (hmac) {
      expect(result.output, tool.id).toBe(createHmac(tool.id.slice(5), String(inputs.key)).update(String(inputs.text)).digest('hex'));
    }
    const vector = parserVectors[tool.id];
    if (vector) {
      const checked = await executeTool(tool, { ...inputs, text: vector.input, ...vector.options });
      expect(checked.success, tool.id + ': ' + checked.error).toBe(true);
      if (vector.output instanceof RegExp) expect(checked.output, tool.id).toMatch(vector.output);
      else expect(checked.output, tool.id).toEqual(vector.output);
      if (vector.invalid !== undefined) {
        const invalid = await executeTool(tool, { ...inputs, text: vector.invalid, ...vector.invalidOptions });
        expect(invalid.success, tool.id + ' accepted malformed input').toBe(false);
      }
    }
    const header = headers[tool.id];
    if (header) {
      expect(JSON.parse(String(result.output)), tool.id).toMatchObject(header);
      const file = inputs.file as File;
      const truncated = await executeTool(tool, { file: new File([file.slice(0, 4)], file.name) });
      expect(truncated.success, tool.id).toBe(false);
    }
    const isExif = tool.id === 'exif-extractor';
    if (isExif) {
      for (const [extension, fileType] of [['jpg', 'JPEG'], ['png', 'PNG'], ['webp', 'WebP']]) {
        const data = await readFile(`tests/fixtures/exif/camera.${extension}`);
        const run = await executeTool(tool, { file: new File([data], `camera.${extension}`) });
        expect(run.success, run.error).toBe(true);
        expect(JSON.parse(String(run.output))).toMatchObject({
          fileType,
          exif: {
            Make: { description: 'KeySec Fixture' },
            Model: { description: 'Synthetic Camera' },
            DateTimeOriginal: { description: '2020:01:02 03:04:05' },
          },
          gps: { Latitude: 12.5, Longitude: -45.25 },
        });
      }
      const clean = await readFile('tests/fixtures/exif/clean.jpg');
      const noExif = await executeTool(tool, { file: new File([clean], 'clean.jpg') });
      expect(JSON.parse(String(noExif.output))).toEqual({ fileType: 'JPEG', exif: {} });
      const invalid = await executeTool(tool, { file: new File(['not an image'], 'invalid.jpg') });
      expect(invalid.success).toBe(false);
    }
    const checkedGenerator = tool.category === 'generators' && await checkGenerator(tool);
    const checkedCompression = tool.category === 'compression' && await checkCompressionVector(tool);
    let checkedJwt = false;
    if (tool.category === 'jwt' && result.success) {
      if (tool.id === 'jwt-decode') {
        expect(JSON.parse(String(result.output))).toEqual({ header: { alg: 'HS256' }, payload: { sub: '123' }, signature: 'c2ln' });
        checkedJwt = true;
      } else if (tool.id === 'jwt-rs256-verify' || tool.id === 'jwt-es256-verify') {
        expect(JSON.parse(String(result.output))).toMatchObject({ signatureValid: true, payload: { sub: 'fixture' } });
        checkedJwt = true;
      } else if (tool.id === 'jwk-to-pem') {
        expect(String(result.output)).toMatch(/^-----BEGIN PUBLIC KEY-----\n/);
        expect(createPublicKey(String(result.output)).export({ type: 'spki', format: 'pem' })).toBeDefined();
        checkedJwt = true;
      } else if (tool.id === 'pem-to-jwk') {
        expect(JSON.parse(String(result.output))).toMatchObject(createPublicKey(String(inputs.pem)).export({ format: 'jwk' }));
        checkedJwt = true;
      }
    }
    rows.push({id:tool.id,referenceChecked: Boolean(cipher) || Boolean(encoding) || Boolean(hashVector) || isExif || Boolean(header) || hmac || checkedGenerator || checkedCompression || checkedJwt || Boolean(algorithm) || tool.id in expected || Boolean(vector),
      status:result.success?'executed':'failed',error:result.error});
  }
  writeFileSync('docs/tool-audit-baseline.json',JSON.stringify(rows,null,2));
  expect(rows.length).toBe(allTools.length);
  expect(rows.filter(row=>row.status==='failed')).toEqual([]);
},120000);
