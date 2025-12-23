/**
 * Blockchain utilities for handling common blockchain operations
 */

import { generateMnemonic, validateMnemonic, mnemonicToSeedSync } from '@scure/bip39';

export const BlockchainUtils = {
  /**
   * Generate a cryptocurrency address
   * @param {string} type - The type of cryptocurrency (e.g., 'bitcoin', 'ethereum')
   * @param {Object} options - Additional options for address generation
   * @returns {Object} Generated address information
   */
  generateAddress(type = 'ethereum') {
    try {
      if (!type || typeof type !== 'string') {
        throw new Error('Cryptocurrency type must be a non-empty string');
      }
      
      // This is a placeholder implementation
      // In a real implementation, this would use crypto libraries
      
      let address, privateKey, publicKey;
      
      switch (type.toLowerCase()) {
        case 'bitcoin':
          // Bitcoin address format (example)
          address = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
          privateKey = 'KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn';
          publicKey = '0250863ad64a87ae8a2fe83c1af1a8403cb53f53e486d8511dad8a04887e5b2352';
          break;
        case 'ethereum':
          // Ethereum address format (example)
          address = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
          privateKey = '0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
          publicKey = '0x04a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0';
          break;
        default:
          throw new Error(`Unsupported cryptocurrency type: ${type}`);
      }
      
      return {
        address,
        privateKey,
        publicKey,
        type
      };
    } catch (error) {
      throw new Error(`Failed to generate address: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  /**
   * Validate a blockchain address
   * @param {string} address - The address to validate
   * @param {string} type - The type of cryptocurrency (e.g., 'bitcoin', 'ethereum')
   * @returns {boolean} Whether the address is valid
   */
  validateAddress(address: string, type = 'ethereum') {
    try {
      if (!address || typeof address !== 'string') {
        throw new Error('Address must be a non-empty string');
      }
      
      if (!type || typeof type !== 'string') {
        throw new Error('Cryptocurrency type must be a non-empty string');
      }
      
      // This is a placeholder implementation with basic validation
      // In a real implementation, this would use proper validation libraries
      
      switch (type.toLowerCase()) {
        case 'bitcoin':
          // Basic Bitcoin address validation (simplified)
          return /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(address) || 
                 /^bc1[ac-hj-np-z02-9]{39,59}$/.test(address); // bech32
        case 'ethereum':
          // Basic Ethereum address validation
          return /^0x[a-fA-F0-9]{40}$/.test(address);
        default:
          throw new Error(`Unsupported cryptocurrency type: ${type}`);
      }
    } catch (error) {
      throw new Error(`Address validation failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
  
  /**
   * Validate an Ethereum address with checksum verification
   * @param {string} address - The Ethereum address to validate
   * @returns {Object} Validation result with valid status and additional info
   */
  validateEthereumAddress(address: string) {
    try {
      if (!address || typeof address !== 'string') {
        return { valid: false, error: 'Address must be a non-empty string' };
      }
      
      // Check basic format (0x followed by 40 hex characters)
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
        return { valid: false, error: 'Invalid Ethereum address format' };
      }
      
      // Check if address is checksummed
      const hasUpperCase = /[A-F]/.test(address);
      const hasLowerCase = /[a-f]/.test(address);
      const checksummed = hasUpperCase && hasLowerCase;
      
      // For a simple implementation, we're just checking format
      // A real implementation would verify the checksum using keccak256
      
      return { 
        valid: true, 
        checksummed: checksummed
      };
    } catch (error) {
      return { 
        valid: false, 
        error: `Validation error: ${error instanceof Error ? error.message : String(error)}` 
      };
    }
  },

  /**
   * Create a transaction
   * @param {Object} txData - Transaction data
   * @param {string} txData.from - Sender address
   * @param {string} txData.to - Recipient address
   * @param {string|number} txData.amount - Amount to send
   * @param {string} txData.privateKey - Private key for signing
   * @param {string} type - The type of cryptocurrency
   * @returns {Object} Transaction object
   */
  createTransaction(txData = {}, type = 'ethereum') {
    try {
      const { from, to, amount, privateKey } = txData as { from: string; to: string; amount: string | number; privateKey: string };
      
      if (!from || typeof from !== 'string') {
        throw new Error('Sender address must be a non-empty string');
      }
      
      if (!to || typeof to !== 'string') {
        throw new Error('Recipient address must be a non-empty string');
      }
      
      if (amount === undefined || amount === null || isNaN(Number(amount)) || Number(amount) <= 0) {
        throw new Error('Amount must be a positive number');
      }
      
      if (!privateKey || typeof privateKey !== 'string') {
        throw new Error('Private key must be a non-empty string');
      }
      
      // This is a placeholder implementation
      // In a real implementation, this would create and sign an actual transaction
      
      const txHash = '0x' + Array.from({ length: 64 }, () => 
        '0123456789abcdef'[Math.floor(Math.random() * 16)]
      ).join('');
      
      return {
        hash: txHash,
        from,
        to,
        amount: String(amount),
        timestamp: new Date().toISOString(),
        status: 'pending',
        type
      };
    } catch (error) {
      throw new Error(`Failed to create transaction: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  /**
   * Sign a message with a private key
   * @param {string} message - Message to sign
   * @param {string} privateKey - Private key for signing
   * @param {string} type - The type of cryptocurrency
   * @returns {Object} Signature information
   */
  signMessage(message: string, privateKey: string, type = 'ethereum') {
    try {
      if (!message || typeof message !== 'string') {
        throw new Error('Message must be a non-empty string');
      }
      
      if (!privateKey || typeof privateKey !== 'string') {
        throw new Error('Private key must be a non-empty string');
      }
      
      // This is a placeholder implementation
      // In a real implementation, this would use crypto libraries for actual signing
      
      // Generate a deterministic but fake signature based on inputs
      const messageHash = Array.from(message).reduce(
        (hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) | 0, 0
      ).toString(16);
      
      const signature = '0x' + Array.from({ length: 128 }, () => 
        '0123456789abcdef'[Math.floor(Math.random() * 16)]
      ).join('');
      
      return {
        message,
        messageHash: '0x' + messageHash,
        signature,
        type
      };
    } catch (error) {
      throw new Error(`Failed to sign message: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  /**
   * Verify a signed message
   * @param {string} message - Original message
   * @param {string} signature - Message signature
   * @param {string} address - Address that supposedly signed the message
   * @param {string} type - The type of cryptocurrency
   * @returns {boolean} Whether the signature is valid
   */
  verifyMessage(message: string, signature: string, address: string, type = 'ethereum') {
    try {
      if (!message || typeof message !== 'string') {
        throw new Error('Message must be a non-empty string');
      }
      
      if (!signature || typeof signature !== 'string') {
        throw new Error('Signature must be a non-empty string');
      }
      
      if (!address || typeof address !== 'string') {
        throw new Error('Address must be a non-empty string');
      }
      
      // This is a placeholder implementation
      // In a real implementation, this would use crypto libraries for actual verification
      
      // For the placeholder, we'll just validate the format of inputs
      let isValid = false;
      
      switch (type.toLowerCase()) {
        case 'bitcoin':
          isValid = signature.length >= 88 && this.validateAddress(address, 'bitcoin');
          break;
        case 'ethereum':
          isValid = signature.startsWith('0x') && signature.length === 132 && 
                   this.validateAddress(address, 'ethereum');
          break;
        default:
          throw new Error(`Unsupported cryptocurrency type: ${type}`);
      }
      
      return isValid;
    } catch (error) {
      throw new Error(`Failed to verify message: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  /**
   * Generate BIP39 mnemonic phrase
   * @param {number} wordCount - Number of words (12, 15, 18, or 24)
   * @returns {string} BIP39 mnemonic phrase
   */
  async generateBIP39Mnemonic(wordCount: 12 | 15 | 18 | 24 = 12): Promise<string> {
    try {
      // Validate word count
      if (![12, 15, 18, 24].includes(wordCount)) {
        throw new Error('Word count must be 12, 15, 18, or 24');
      }

      // Calculate entropy strength: 128 bits for 12 words, 160 for 15, 192 for 18, 256 for 24
      const entropyStrength = wordCount === 12 ? 128 : 
                             wordCount === 15 ? 160 :
                             wordCount === 18 ? 192 : 256;

      // Dynamically import wordlist to avoid build issues
      const { wordlist } = await import('@scure/bip39/wordlists/english.js');
      
      // Generate mnemonic
      const mnemonic = generateMnemonic(wordlist, entropyStrength);
      return mnemonic;
    } catch (error) {
      throw new Error(`Failed to generate BIP39 mnemonic: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  /**
   * Validate a BIP39 mnemonic phrase
   * @param {string} mnemonic - The mnemonic phrase to validate
   * @returns {boolean} Whether the mnemonic is valid
   */
  async validateBIP39Mnemonic(mnemonic: string): Promise<boolean> {
    try {
      if (!mnemonic || typeof mnemonic !== 'string') {
        return false;
      }
      const { wordlist } = await import('@scure/bip39/wordlists/english.js');
      return validateMnemonic(mnemonic, wordlist);
    } catch {
      return false;
    }
  },

  /**
   * Convert BIP39 mnemonic to seed
   * @param {string} mnemonic - The mnemonic phrase
   * @param {string} passphrase - Optional passphrase
   * @returns {string} Hex-encoded seed
   */
  async mnemonicToSeed(mnemonic: string, passphrase: string = ''): Promise<string> {
    try {
      if (!mnemonic || typeof mnemonic !== 'string') {
        throw new Error('Mnemonic must be a non-empty string');
      }
      
      const isValid = await this.validateBIP39Mnemonic(mnemonic);
      if (!isValid) {
        throw new Error('Invalid mnemonic phrase');
      }

      const seed = mnemonicToSeedSync(mnemonic, passphrase);
      // Convert Uint8Array to hex string
      return Array.from(seed)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    } catch (error) {
      throw new Error(`Failed to convert mnemonic to seed: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  /**
   * Validate a Bitcoin address
   * @param {string} address - The Bitcoin address to validate
   * @returns {Object} Validation result with valid status and address type
   */
  validateBitcoinAddress(address: string): { valid: boolean; type?: string; error?: string } {
    try {
      if (!address || typeof address !== 'string') {
        return { valid: false, error: 'Address must be a non-empty string' };
      }

      // Legacy P2PKH (starts with 1)
      if (/^1[a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(address)) {
        return { valid: true, type: 'Legacy (P2PKH)' };
      }

      // Legacy P2SH (starts with 3)
      if (/^3[a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(address)) {
        return { valid: true, type: 'Legacy (P2SH)' };
      }

      // Bech32 (starts with bc1)
      if (/^bc1[a-z0-9]{39,59}$/i.test(address)) {
        return { valid: true, type: 'Native Segwit (Bech32)' };
      }

      // Bech32m (for Taproot, starts with bc1p)
      if (/^bc1p[a-z0-9]{58}$/i.test(address)) {
        return { valid: true, type: 'Taproot (Bech32m)' };
      }

      return { valid: false, error: 'Invalid Bitcoin address format' };
    } catch (error) {
      return { 
        valid: false, 
        error: `Validation error: ${error instanceof Error ? error.message : String(error)}` 
      };
    }
  }
};

export default BlockchainUtils;
