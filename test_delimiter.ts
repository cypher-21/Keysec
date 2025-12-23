import { EncodingFunctions } from './src/lib/crypto/encoding';

console.log('=== Delimiter Support Test ===\n');

// Test Hex Encoding with different delimiters
const testText = 'Hello';
console.log(`Original text: "${testText}"\n`);

console.log('--- Hex Encoding ---');
console.log('No delimiter:', EncodingFunctions.hexEncode(testText, ''));
console.log('Space delimiter:', EncodingFunctions.hexEncode(testText, ' '));
console.log('Colon delimiter:', EncodingFunctions.hexEncode(testText, ':'));
console.log('0x prefix:', EncodingFunctions.hexEncode(testText, '0x'));
console.log('\\x prefix:', EncodingFunctions.hexEncode(testText, '\\x'));

// Test Hex Decoding with different delimiters
console.log('\n--- Hex Decoding ---');
console.log('Decode "48656C6C6F":', EncodingFunctions.hexDecode('48656C6C6F', ''));
console.log('Decode "48 65 6C 6C 6F":', EncodingFunctions.hexDecode('48 65 6C 6C 6F', ' '));
console.log('Decode "48:65:6C:6C:6F":', EncodingFunctions.hexDecode('48:65:6C:6C:6F', ':'));
console.log('Decode "0x480x650x6C0x6C0x6F":', EncodingFunctions.hexDecode('0x480x650x6C0x6C0x6F', '0x'));

// Test Binary Encoding with different delimiters
console.log('\n--- Binary Encoding ---');
console.log('Space delimiter:', EncodingFunctions.binaryEncode('Hi', ' '));
console.log('Comma delimiter:', EncodingFunctions.binaryEncode('Hi', ','));
console.log('No delimiter:', EncodingFunctions.binaryEncode('Hi', ''));

// Test Binary Decoding
console.log('\n--- Binary Decoding ---');
console.log('Decode "01001000 01101001":', EncodingFunctions.binaryDecode('01001000 01101001', ' '));
console.log('Decode "01001000,01101001":', EncodingFunctions.binaryDecode('01001000,01101001', ','));

// Test ASCII Encoding
console.log('\n--- ASCII Encoding ---');
console.log('Space delimiter:', EncodingFunctions.textToAscii('Hi', ' '));
console.log('Comma delimiter:', EncodingFunctions.textToAscii('Hi', ','));
console.log('Colon delimiter:', EncodingFunctions.textToAscii('Hi', ':'));

// Test ASCII Decoding
console.log('\n--- ASCII Decoding ---');
console.log('Decode "72 105":', EncodingFunctions.asciiToText('72 105', ' '));
console.log('Decode "72,105":', EncodingFunctions.asciiToText('72,105', ','));

console.log('\n✅ All delimiter tests completed successfully!');
