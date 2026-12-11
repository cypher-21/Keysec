import { describe, it, expect } from 'vitest';
import { pbkdf2Sync, scryptSync, argon2Sync } from 'node:crypto';
import { PasswordHash } from '@/toolkits/password-hashing/utils';
import { passwordHashingTools } from '@/toolkits/password-hashing/tools';
import { executeTool } from '@/core/execution';

const b64 = (bytes: Buffer | string) => Buffer.from(bytes).toString('base64').replace(/=+$/, '');
const password = 'correct horse battery staple';

function tool(id: string) {
  const found = passwordHashingTools.find((t) => t.id === id);
  if (!found) throw new Error(`missing tool ${id}`);
  return found;
}

async function run(id: string, inputs: Record<string, unknown>) {
  const result = await executeTool(tool(id), inputs);
  expect(result.success, result.error).toBe(true);
  return String(result.output);
}

describe('password hashing tool defaults', () => {
  it('uses OWASP-aligned PBKDF2 and Argon2 defaults', () => {
    const pbkdf2Iterations = tool('pbkdf2').inputs.find((i) => i.name === 'iterations');
    const argonTime = tool('argon2').inputs.find((i) => i.name === 'iterations');
    const argonMemory = tool('argon2').inputs.find((i) => i.name === 'memory');
    expect(pbkdf2Iterations?.defaultValue).toBe(600000);
    expect(argonTime?.defaultValue).toBe(2);
    expect(argonMemory?.defaultValue).toBe(19456);
  });
});

describe('PHC output and verification', () => {
  it('PBKDF2: tool emits PHC matching Node OpenSSL; verify accepts PHC and JSON, rejects wrong password', async () => {
    const output = await run('pbkdf2', { text: password, salt: 'fixture-salt', iterations: 1000, keyLength: 32, algorithm: 'SHA-256' });
    const record = JSON.parse(output);
    expect(record.derivedKey).toBe(pbkdf2Sync(password, 'fixture-salt', 1000, 32, 'sha256').toString('hex'));
    expect(record.phc).toBe(`$pbkdf2-sha256$i=1000,l=32$${b64('fixture-salt')}$${b64(pbkdf2Sync(password, 'fixture-salt', 1000, 32, 'sha256'))}`);
    expect(PasswordHash.verifyPbkdf2(password, record.phc)).resolves.toBe(true);
    expect(await run('pbkdf2-verify', { password, hash: record.phc })).toBe('VALID');
    expect(await run('pbkdf2-verify', { password, hash: output })).toBe('VALID');
    expect(await run('pbkdf2-verify', { password: 'wrong', hash: record.phc })).toBe('INVALID');
    // an externally built PHC (binary salt bytes as produced by other libraries)
    const salt = Buffer.from([0, 1, 2, 3, 250, 251, 252, 253, 254, 255, 10, 20]);
    const external = `$pbkdf2-sha512$i=5000,l=32$${b64(salt)}$${b64(pbkdf2Sync(password, salt, 5000, 32, 'sha512'))}`;
    expect(await PasswordHash.verifyPbkdf2(password, external)).toBe(true);
  });

  it('Argon2: tool emits PHC; verify accepts PHC and JSON; rejects wrong password and version 16', async () => {
    const output = await run('argon2', { text: password, salt: 'fixture-salt', iterations: 1, memory: 1024, parallelism: 1 });
    const record = JSON.parse(output);
    expect(record.phc).toMatch(/^\$argon2id\$v=19\$m=1024,t=1,p=1\$/);
    expect(await run('argon2-verify', { password, hash: record.phc })).toBe('VALID');
    expect(await run('argon2-verify', { password, hash: output })).toBe('VALID');
    expect(await run('argon2-verify', { password: 'wrong', hash: record.phc })).toBe('INVALID');
    await expect(PasswordHash.verifyArgon2(password, record.phc.replace('$v=19$', '$v=16$'))).rejects.toThrow('version 19');
    // externally produced Argon2id PHC (Node reference implementation)
    const salt = Buffer.from('external-salt-16!');
    const hash = argon2Sync('argon2id', { message: Buffer.from(password), nonce: salt, parallelism: 1, tagLength: 32, memory: 4096, passes: 1 });
    const external = `$argon2id$v=19$m=4096,t=1,p=1$${b64(salt)}$${b64(hash)}`;
    expect(await PasswordHash.verifyArgon2(password, external)).toBe(true);
    expect(await PasswordHash.verifyArgon2('wrong', external)).toBe(false);
  });

  it('scrypt: tool emits PHC matching Node OpenSSL; verify accepts PHC and JSON, rejects wrong password', async () => {
    const output = await run('scrypt', { text: password, salt: 'fixture-salt', N: 1024, r: 8, p: 1 });
    const record = JSON.parse(output);
    expect(record.derivedKey).toBe(scryptSync(password, 'fixture-salt', 32, { N: 1024, r: 8, p: 1 }).toString('hex'));
    expect(record.phc).toBe(`$scrypt$ln=10,r=8,p=1$${b64('fixture-salt')}$${b64(scryptSync(password, 'fixture-salt', 32, { N: 1024, r: 8, p: 1 }))}`);
    expect(await run('scrypt-verify', { password, hash: record.phc })).toBe('VALID');
    expect(await run('scrypt-verify', { password, hash: output })).toBe('VALID');
    expect(await run('scrypt-verify', { password: 'wrong', hash: record.phc })).toBe('INVALID');
  });
});

describe('verify rejects malformed stored values', () => {
  it('throws a clear error instead of silently succeeding', async () => {
    await expect(PasswordHash.verifyPbkdf2(password, 'garbage')).rejects.toThrow();
    await expect(PasswordHash.verifyArgon2(password, 'garbage')).rejects.toThrow();
    await expect(PasswordHash.verifyScrypt(password, 'garbage')).rejects.toThrow();
    await expect(PasswordHash.verifyPbkdf2(password, '{"algorithm":"PBKDF2"}')).rejects.toThrow();
  });
});
