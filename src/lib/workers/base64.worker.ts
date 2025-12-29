/**
 * Web Worker for Base64 encoding/decoding
 * Handles CPU-intensive operations off the main thread
 */

import { EncodingFunctions, BASE64_ALPHABETS } from '@/toolkits/encoding/encoding-functions';

// Define the message types
type WorkerRequest = {
  id: string;
  action: 'encode' | 'decode';
  input: string | Uint8Array;
  options?: { alphabet?: string; urlSafe?: boolean; removePadding?: boolean; removeNonAlphChars?: boolean; strictMode?: boolean };
};

type WorkerResponse = {
  id: string;
  success: boolean;
  output?: string | Uint8Array;
  error?: string;
  metadata?: Record<string, unknown>;
};

// Listen for messages from the main thread
self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const { id, action, input, options } = event.data;

  try {
    // Determine alphabet to use
    const alphabet: string = options?.alphabet
      || (options?.urlSafe ? BASE64_ALPHABETS.urlSafe : BASE64_ALPHABETS.standard);

    if (action === 'encode') {
      // Support string or Uint8Array input
      let inputStr: string;
      if (typeof input === 'string') {
        inputStr = input;
      } else {
        // Convert bytes to a binary string for encoding
        inputStr = Array.from(input as Uint8Array).map(ch => String.fromCharCode(ch)).join('');
      }

      let output = EncodingFunctions.base64EncodeAdvanced(inputStr, alphabet);
      if (options?.removePadding) {
        output = output.replace(/=+$/g, '');
      }

      self.postMessage({ id, success: true, output } as WorkerResponse);
      return;
    }

    // Decode branch
    if (typeof input !== 'string') {
      throw new Error('Decode expects Base64 string input');
    }

    const decodedText = EncodingFunctions.base64DecodeAdvanced(
      input,
      alphabet,
      options?.removeNonAlphChars ?? true,
      options?.strictMode ?? false
    );
    const outputBytes = new TextEncoder().encode(decodedText);

    self.postMessage({ id, success: true, output: outputBytes } as WorkerResponse);
  } catch (error) {
    // Handle any unexpected errors
    self.postMessage({
      id,
      success: false,
      error: error instanceof Error ? error.message : String(error)
    } as WorkerResponse);
  }
});

// Export empty type for TypeScript
export { };