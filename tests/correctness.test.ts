import { describe, it, expect } from 'vitest';
import { createHash, scryptSync, pbkdf2Sync } from 'node:crypto';
import { HashFunctions } from '@/toolkits/hash/utils';
import { PasswordHash } from '@/toolkits/password-hashing/utils';
import { BlockchainUtils, ethereumChecksum } from '@/toolkits/blockchain/utils';
import { bech32, bech32m } from '@scure/base';
import { allTools } from '@/core/registry';
import { RecipeEngine } from '@/core/recipe/engine';
import { isToolRecipeCompatible } from '@/core/recipe/compatibility';
import { executeTool } from '@/core/execution';
import { decodeState } from '@/core/privacy';
import { argon2id } from '@noble/hashes/argon2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

describe('independent cryptographic results', () => {
  it.each([256, 512] as const)('SHA3-%i matches standardized Node output', bits => {
    for (const text of ['', 'abc', 'नमस्ते 🔐']) expect(HashFunctions.sha3(text, bits)).toBe(createHash(`sha3-${bits}`).update(text).digest('hex'));
  });
  it('scrypt matches OpenSSL and respects r and p', async () => {
    for (const [r, p] of [[8, 1], [4, 2]]) expect(await PasswordHash.scrypt('password', 'salt', 1024, r, p)).toBe(scryptSync('password', 'salt', 32, { N: 1024, r, p }).toString('hex'));
    await expect(PasswordHash.scrypt('p', 's', 1025)).rejects.toThrow('power of two');
  });
  it('Argon2id matches the independent reference fixture', async () => {
    expect(await PasswordHash.argon2('password', 'somesalt')).toBe(bytesToHex(argon2id('password', 'somesalt', { t: 3, m: 4096, p: 1, dkLen: 32 })));
    expect(await PasswordHash.argon2('password', 'somesalt')).toBe('a8b9a5e5c6ea1403ba63154786b4811cfd1459dc6b23190d70cf1a317ddb9735');
    expect(await PasswordHash.argon2('password', 'somesalt', 2)).not.toBe(await PasswordHash.argon2('password', 'somesalt', 3));
  });
  it('PBKDF2 output retains everything needed to reproduce it', async () => {
    const result = await executeTool(allTools.find(t => t.id === 'pbkdf2')!, { text: 'secret', iterations: 1000, keyLength: 32, algorithm: 'SHA-256' });
    expect(result.success).toBe(true);
    const record = JSON.parse(result.output as string);
    expect(record.derivedKey).toBe(pbkdf2Sync('secret', record.salt, record.iterations, record.keyLength, 'sha256').toString('hex'));
  });
});
describe('address validation', () => {
  it('matches EIP-55 vectors and rejects changed mixed case', () => {
    for (const address of ['0x52908400098527886E0F7030069857D2E4169EE7', '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed']) {
      expect(ethereumChecksum(address.toLowerCase())).toBe(address);
      expect(BlockchainUtils.validateEthereumAddress(address).checksummed).toBe(true);
    }
    expect(BlockchainUtils.validateEthereumAddress('0x52908400098527886e0F7030069857D2E4169EE7').valid).toBe(false);
  });
  it('verifies Base58 checksums and witness encoding versions', () => {
    expect(BlockchainUtils.validateBitcoinAddress('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb').valid).toBe(false);
    expect(BlockchainUtils.validateBitcoinAddress('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa').valid).toBe(true);
    expect(BlockchainUtils.validateBitcoinAddress('1BoatSLRHtKNngkdXEeobR76b53LETtpyT').valid).toBe(true);
    const words = [1, ...bech32.toWords(new Uint8Array(32))];
    expect(BlockchainUtils.validateBitcoinAddress(bech32m.encode('bc', words)).valid).toBe(true);
    expect(BlockchainUtils.validateBitcoinAddress(bech32.encode('bc', words)).valid).toBe(false);
  });
  it('checks decoded Solana length', () => {
    expect(BlockchainUtils.validateSolanaAddress('1'.repeat(32))).toBe(true);
    expect(BlockchainUtils.validateSolanaAddress('1'.repeat(33))).toBe(false);
  });
});
describe('registry and recipe contracts', () => {
  it('has unique IDs and declared compatible input targets', () => {
    expect(new Set(allTools.map(t => t.id)).size).toBe(allTools.length);
    for (const tool of allTools.filter(isToolRecipeCompatible)) expect(tool.inputs.some(f => f.name === tool.primaryInput)).toBe(true);
  });
  it('pipes into log rather than a hardcoded text field', async () => {
    const engine = new RecipeEngine(); const recipe = engine.createEmptyRecipe();
    engine.addOperationToRecipe(recipe, allTools.find(t => t.id === 'log-analyzer')!);
    const result = await engine.executeRecipe(recipe, '192.168.1.1');
    expect(result.success).toBe(true); expect(result.output).toContain('192.168.1.1');
    expect(recipe.operations[0].result).toBeUndefined();
  });
  it('excludes source text and secrets from sharing, export and import', () => {
    const engine = new RecipeEngine(); const recipe = engine.createEmptyRecipe();
    engine.addOperationToRecipe(recipe, allTools.find(t => t.id === 'bcrypt-hash')!, undefined, { text: 'DO-NOT-SHARE', rounds: 10 });
    const exported = engine.exportRecipe(recipe);
    expect(exported).not.toContain('DO-NOT-SHARE');
    expect(JSON.stringify(decodeState(engine.serializeToUrl(recipe, 'DO-NOT-SHARE')))).not.toContain('DO-NOT-SHARE');
    expect(engine.generateShareUrl(recipe)).toContain('/recipes#r=');
    expect(engine.importRecipe(exported).operations[0].inputs.rounds).toBe(10);
  });
  it('validates parameters on the shared execution path', async () => {
    const tool = allTools.find(t => t.id === 'bcrypt-hash')!;
    expect((await executeTool(tool, { text: 'p', rounds: 99 })).success).toBe(false);
  });
});
