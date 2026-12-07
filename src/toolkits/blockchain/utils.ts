import { generateMnemonic, validateMnemonic, mnemonicToSeedSync } from '@scure/bip39';
import { base58, base58check, bech32, bech32m } from '@scure/base';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex } from '@noble/hashes/utils.js';

export function ethereumChecksum(address: string): string {
  if (!/^0x[\da-f]{40}$/i.test(address)) throw new Error('Expected a 20-byte Ethereum address');
  const lower = address.slice(2).toLowerCase();
  const hash = bytesToHex(keccak_256(new TextEncoder().encode(lower)));
  return '0x' + [...lower].map((c, i) => parseInt(hash[i], 16) >= 8 ? c.toUpperCase() : c).join('');
}
export const BlockchainUtils = {
  validateEthereumAddress(address: string): { valid: boolean; checksummed?: boolean; error?: string } {
    if (!/^0x[\da-f]{40}$/i.test(address)) return { valid: false, error: 'Invalid Ethereum address format' };
    const body = address.slice(2);
    const expected = ethereumChecksum(address).slice(2);
    const mixed = body !== body.toLowerCase() && body !== body.toUpperCase();
    if (mixed && body !== expected) return { valid: false, error: 'Invalid EIP-55 checksum' };
    return { valid: true, checksummed: body === expected };
  },
  validateBitcoinAddress(address: string): { valid: boolean; type?: string; error?: string } {
    try {
      if (/^[13]/.test(address)) {
        const decoded = base58check(sha256).decode(address);
        if (decoded.length !== 21 || ![0, 5].includes(decoded[0])) throw new Error('Invalid mainnet address payload');
        return { valid: true, type: decoded[0] === 0 ? 'P2PKH' : 'P2SH' };
      }
      let decoded: ReturnType<typeof bech32.decode>;
      let encoding: 'bech32' | 'bech32m';
      try { decoded = bech32.decode(address as `${string}1${string}`); encoding = 'bech32'; }
      catch { decoded = bech32m.decode(address as `${string}1${string}`); encoding = 'bech32m'; }
      if (decoded.prefix !== 'bc') throw new Error('Only Bitcoin mainnet addresses are supported');
      const version = decoded.words[0];
      const program = bech32.fromWords(decoded.words.slice(1));
      if (version === undefined || version > 16 || program.length < 2 || program.length > 40) throw new Error('Invalid witness program');
      if (version === 0 && (encoding !== 'bech32' || ![20, 32].includes(program.length))) throw new Error('Invalid witness v0 address');
      if (version !== 0 && encoding !== 'bech32m') throw new Error('Witness v1+ requires Bech32m');
      return { valid: true, type: version === 0 ? 'SegWit v0' : version === 1 && program.length === 32 ? 'Taproot' : `Witness v${version}` };
    } catch (error) { return { valid: false, error: error instanceof Error ? error.message : 'Invalid Bitcoin address' }; }
  },
  validateSolanaAddress(address: string): boolean {
    try { return base58.decode(address).length === 32; } catch { return false; }
  },
  async generateBIP39Mnemonic(wordCount: 12 | 15 | 18 | 21 | 24 = 12): Promise<string> {
    if (![12, 15, 18, 21, 24].includes(wordCount)) throw new Error('Unsupported mnemonic word count');
    const { wordlist } = await import('@scure/bip39/wordlists/english.js');
    return generateMnemonic(wordlist, wordCount / 3 * 32);
  },
  async validateBIP39Mnemonic(mnemonic: string): Promise<boolean> {
    const { wordlist } = await import('@scure/bip39/wordlists/english.js');
    return validateMnemonic(mnemonic, wordlist);
  },
  async mnemonicToSeed(mnemonic: string, passphrase = ''): Promise<string> {
    if (!await this.validateBIP39Mnemonic(mnemonic)) throw new Error('Invalid mnemonic');
    return bytesToHex(mnemonicToSeedSync(mnemonic, passphrase));
  },
};
export default BlockchainUtils;
