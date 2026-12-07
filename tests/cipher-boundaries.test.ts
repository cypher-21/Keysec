import { createCipheriv } from 'node:crypto';
import { expect, test } from 'vitest';
import { executeTool } from '@/core/execution';
import { cipherTools } from '@/toolkits/cipher/tools';

function run(id: string, inputs: Record<string, unknown>) {
  return executeTool(cipherTools.find(tool => tool.id === id)!, inputs);
}

test('AES rejects malformed ciphertext and IVs', async () => {
  const key = '0123456789abcdef';
  const iv = '00'.repeat(16);
  await expect(run('aes-decrypt', { text: 'AAAA==', key, iv, inputFormat: 'base64' })).resolves.toMatchObject({success:false});
  await expect(run('aes-decrypt', {
    text: 'g0'.repeat(16) + ':' + iv, key,
  })).resolves.toMatchObject({success:false, error:expect.stringMatching(/hexadecimal/)});
  await expect(run('aes-decrypt', {
    text: 'f', key, iv, inputFormat:'hex',
  })).resolves.toMatchObject({success:false, error:expect.stringMatching(/hexadecimal/)});
});

test('DES rejects padding longer than one eight-byte block', async () => {
  const key = '12345678';
  const iv = Buffer.alloc(8);
  // Repeating a single DES key three times gives the same block transform.
  const cipher = createCipheriv('des-ede3-cbc', key.repeat(3), iv).setAutoPadding(false);
  const block = Buffer.concat([Buffer.alloc(7), Buffer.alloc(9, 9)]);
  const text = cipher.update(block).toString('hex') + cipher.final('hex');
  await expect(run('des-decrypt', {text, key, iv:iv.toString('hex')})).resolves.toMatchObject({
    success:false, error:expect.stringMatching(/Invalid padding/),
  });
});

test('XOR treats Unicode as UTF-8 and rejects invalid byte values', async () => {
  const key = 'ff';
  const keyFormat = 'hex';
  const text = '\uFEFFΩ';
  const encoded = Buffer.from(Buffer.from(text).map(byte => byte ^ 255)).toString('hex');
  await expect(run('xor-cipher', {text, key, keyFormat})).resolves.toMatchObject({success:true, output:encoded});
  await expect(run('xor-cipher', {text:encoded, key, keyFormat, direction:'decode'})).resolves.toMatchObject({success:true, output:text});
  await expect(run('xor-cipher', {text:'a', key, keyFormat, direction:'decode'})).resolves.toMatchObject({success:false});
  await expect(run('xor-cipher', {text, key:'256', keyFormat:'decimal'})).resolves.toMatchObject({success:false});
});

test('Hill validates matrix entries, invertibility and complete blocks', async () => {
  await expect(run('hill-cipher-encrypt', {text:'HELP', matrix:'3.5 3\n2 5'})).resolves.toMatchObject({success:false});
  await expect(run('hill-cipher-encrypt', {text:'HELP', matrix:'1 1\n2 2'})).resolves.toMatchObject({success:false});
  await expect(run('hill-cipher-decrypt', {text:'HIA', matrix:'3 3\n2 5'})).resolves.toMatchObject({success:false});
  await expect(run('hill-cipher-encrypt', {text:'HELP', matrix:'-23 3\n2 5'})).resolves.toMatchObject({success:true, output:'HIAT'});
});

test('Playfair preserves real X characters and rejects incomplete pairs', async () => {
  // With the standard square, AX is the rectangle CV.
  await expect(run('playfair-decrypt', {text:'c v', key:'A'})).resolves.toMatchObject({success:true, output:'AX'});
  await expect(run('playfair-decrypt', {text:'CVK', key:'A'})).resolves.toMatchObject({success:false});
});

test('Polybius rejects input with partial or out-of-range coordinates', async () => {
  await expect(run('polybius-decode', {text:'2324'})).resolves.toMatchObject({success:true, output:'HI'});
  await expect(run('polybius-decode', {text:'23 4'})).resolves.toMatchObject({success:false});
  await expect(run('polybius-decode', {text:'23 60'})).resolves.toMatchObject({success:false});
});

test('A1Z26 preserves punctuation around numbers and supports fixed-width input', async () => {
  await expect(run('a1z26-decode', {text:'8 9!'})).resolves.toMatchObject({success:true, output:'HI!'});
  await expect(run('a1z26-encode', {text:'AZ!', delimiter:''})).resolves.toMatchObject({success:true, output:'0126!'});
  await expect(run('a1z26-decode', {text:'0126!', delimiter:''})).resolves.toMatchObject({success:true, output:'AZ!'});
  await expect(run('a1z26-decode', {text:'126', delimiter:''})).resolves.toMatchObject({success:false});
});
