export class ClassicalCiphers {
  // ROT cipher (generalized Caesar with custom shift - letters only)
  static rot(input: string, shift: number): string {
    return input.replace(/[a-zA-Z]/g, (char) => {
      const isUpperCase = char === char.toUpperCase();
      const base = isUpperCase ? 65 : 97; // 'A' or 'a'
      const shifted = ((char.charCodeAt(0) - base + shift) % 26 + 26) % 26;
      return String.fromCharCode(shifted + base);
    });
  }

  // Caesar Cipher (ROT with shift 3 by default, but customizable)
  static caesar(input: string, shift: number = 3): string {
    return this.rot(input, shift);
  }

  // ROT13 (special case of Caesar)
  static rot13(input: string): string {
    return this.rot(input, 13);
  }

  // ROT5 (for digits only)
  static rot5(input: string): string {
    return input.replace(/[0-9]/g, (char) => {
      const shifted = (parseInt(char) + 5) % 10;
      return shifted.toString();
    });
  }

  // ROT47 (ASCII printable characters: ! to ~)
  static rot47(input: string): string {
    return input.replace(/[!-~]/g, (char) => {
      return String.fromCharCode(33 + ((char.charCodeAt(0) - 33 + 47) % 94));
    });
  }

  // ROT18 = ROT13 (letters) + ROT5 (digits)
  static rot18(input: string): string {
    return this.rot5(this.rot13(input));
  }

  // Custom ROT-N on full ASCII printable (customizable rotation)
  static rotN(input: string, shift: number, charset: 'letters' | 'digits' | 'printable' | 'all' = 'letters'): string {
    switch (charset) {
      case 'letters':
        return this.rot(input, shift);
      case 'digits':
        return input.replace(/[0-9]/g, (char) => {
          const shifted = ((parseInt(char) + shift) % 10 + 10) % 10;
          return shifted.toString();
        });
      case 'printable':
        // ASCII 33 (!) to 126 (~) - 94 characters
        return input.replace(/[!-~]/g, (char) => {
          return String.fromCharCode(33 + ((char.charCodeAt(0) - 33 + shift) % 94 + 94) % 94);
        });
      case 'all':
        // Apply to both letters and digits
        return this.rotN(this.rotN(input, shift, 'letters'), shift, 'digits');
      default:
        return this.rot(input, shift);
    }
  }

  // Atbash Cipher (A=Z, B=Y, etc.)
  static atbash(input: string): string {
    return input.replace(/[a-zA-Z]/g, (char) => {
      const isUpperCase = char === char.toUpperCase();
      const base = isUpperCase ? 65 : 97;
      const flipped = 25 - (char.charCodeAt(0) - base);
      return String.fromCharCode(flipped + base);
    });
  }

  // Vigenère Cipher
  static vigenereEncrypt(input: string, key: string): string {
    if (!key) throw new Error('Key is required for Vigenère cipher');

    const cleanKey = key.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (cleanKey.length === 0) throw new Error('Key must contain at least one letter');

    let result = '';
    let keyIndex = 0;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];

      if (/[a-zA-Z]/.test(char)) {
        const isUpperCase = char === char.toUpperCase();
        const charBase = isUpperCase ? 65 : 97;
        const keyShift = cleanKey.charCodeAt(keyIndex % cleanKey.length) - 65;

        const shifted = ((char.charCodeAt(0) - charBase + keyShift) % 26 + 26) % 26;
        result += String.fromCharCode(shifted + charBase);
        keyIndex++;
      } else {
        result += char;
      }
    }

    return result;
  }

  static vigenereDecrypt(input: string, key: string): string {
    if (!key) throw new Error('Key is required for Vigenère cipher');

    const cleanKey = key.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (cleanKey.length === 0) throw new Error('Key must contain at least one letter');

    let result = '';
    let keyIndex = 0;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];

      if (/[a-zA-Z]/.test(char)) {
        const isUpperCase = char === char.toUpperCase();
        const charBase = isUpperCase ? 65 : 97;
        const keyShift = cleanKey.charCodeAt(keyIndex % cleanKey.length) - 65;

        const shifted = ((char.charCodeAt(0) - charBase - keyShift) % 26 + 26) % 26;
        result += String.fromCharCode(shifted + charBase);
        keyIndex++;
      } else {
        result += char;
      }
    }

    return result;
  }

  // Rail Fence Cipher (Transposition)
  static railFenceEncrypt(input: string, rails: number): string {
    if (rails <= 1) return input;

    const fence: string[][] = Array(rails).fill(null).map(() => []);
    let rail = 0;
    let direction = 1;

    for (let i = 0; i < input.length; i++) {
      fence[rail].push(input[i]);

      rail += direction;
      if (rail === rails - 1 || rail === 0) {
        direction *= -1;
      }
    }

    return fence.map(row => row.join('')).join('');
  }

  static railFenceDecrypt(input: string, rails: number): string {
    if (rails <= 1) return input;

    // Calculate the pattern
    const pattern: number[] = [];
    let rail = 0;
    let direction = 1;

    for (let i = 0; i < input.length; i++) {
      pattern.push(rail);

      rail += direction;
      if (rail === rails - 1 || rail === 0) {
        direction *= -1;
      }
    }

    // Count characters per rail
    const railCounts = Array(rails).fill(0);
    pattern.forEach(r => railCounts[r]++);

    // Fill the fence
    const fence: string[] = Array(rails).fill('');
    let index = 0;

    for (let r = 0; r < rails; r++) {
      fence[r] = input.slice(index, index + railCounts[r]);
      index += railCounts[r];
    }

    // Read off the message
    let result = '';
    const railIndices = Array(rails).fill(0);

    for (const rail of pattern) {
      result += fence[rail][railIndices[rail]];
      railIndices[rail]++;
    }

    return result;
  }

  // Columnar Transposition Cipher
  static columnarTranspositionEncrypt(input: string, key: string): string {
    if (!key) throw new Error('Key is required for columnar transposition');

    const cleanKey = key.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (cleanKey.length === 0) throw new Error('Key must contain at least one letter');

    // Create column order based on alphabetical sorting of key
    const keyOrder = Array.from(cleanKey)
      .map((char, index) => ({ char, index }))
      .sort((a, b) => a.char.localeCompare(b.char))
      .map(item => item.index);

    const numCols = cleanKey.length;
    const numRows = Math.ceil(input.length / numCols);

    // Fill the grid
    const grid: string[][] = Array(numRows).fill(null).map(() => Array(numCols).fill(''));

    let index = 0;
    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < numCols && index < input.length; col++) {
        grid[row][col] = input[index++];
      }
    }

    // Read columns in key order
    let result = '';
    keyOrder.forEach(colIndex => {
      for (let row = 0; row < numRows; row++) {
        if (grid[row][colIndex]) {
          result += grid[row][colIndex];
        }
      }
    });

    return result;
  }

  static columnarTranspositionDecrypt(input: string, key: string): string {
    if (!key) throw new Error('Key is required for columnar transposition');

    const cleanKey = key.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (cleanKey.length === 0) throw new Error('Key must contain at least one letter');

    const keyOrder = Array.from(cleanKey)
      .map((char, index) => ({ char, index }))
      .sort((a, b) => a.char.localeCompare(b.char))
      .map(item => item.index);

    const numCols = cleanKey.length;
    const numRows = Math.ceil(input.length / numCols);
    const colLengths = Array(numCols).fill(numRows);

    // Adjust for incomplete last row
    const remainder = input.length % numCols;
    if (remainder > 0) {
      for (let i = remainder; i < numCols; i++) {
        colLengths[i]--;
      }
    }

    // Fill columns
    const grid: string[][] = Array(numRows).fill(null).map(() => Array(numCols).fill(''));
    let index = 0;

    keyOrder.forEach(colIndex => {
      for (let row = 0; row < colLengths[colIndex]; row++) {
        grid[row][colIndex] = input[index++];
      }
    });

    // Read row by row
    let result = '';
    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < numCols; col++) {
        if (grid[row][col]) {
          result += grid[row][col];
        }
      }
    }

    return result;
  }

  // Simple XOR Stream Cipher
  static xorCipher(input: string, key: string): string {
    if (!key) throw new Error('Key is required for XOR cipher');

    let result = '';
    for (let i = 0; i < input.length; i++) {
      const inputChar = input.charCodeAt(i);
      const keyChar = key.charCodeAt(i % key.length);
      result += String.fromCharCode(inputChar ^ keyChar);
    }

    return result;
  }

  // Playfair Cipher
  static playfairEncrypt(input: string, key: string): string {
    if (!key) throw new Error('Key is required for Playfair cipher');

    const matrix = this.createPlayfairMatrix(key);
    const pairs = this.preparePlayfairText(input);
    if (!pairs.length) throw new Error('Input must contain at least one letter');

    let result = '';
    for (const pair of pairs) {
      result += this.encryptPlayfairPair(pair, matrix);
    }

    return result;
  }

  static playfairDecrypt(input: string, key: string): string {
    if (!key) throw new Error('Key is required for Playfair cipher');

    const ciphertext = input.toUpperCase().replace(/\s/g, '');
    const pairs = ciphertext.match(/[A-IK-Z]{2}/g);
    if (!pairs || pairs.length * 2 !== ciphertext.length) {
      throw new Error('Playfair ciphertext must contain complete letter pairs from the I/J alphabet (use I)');
    }
    const matrix = this.createPlayfairMatrix(key);

    let result = '';
    for (const pair of pairs) {
      result += this.decryptPlayfairPair(pair, matrix);
    }

    return result;
  }

  private static createPlayfairMatrix(key: string): string[][] {
    const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');
    const alphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'; // No J

    let matrixString = '';
    const used = new Set<string>();

    // Add key characters
    for (const char of cleanKey) {
      if (!used.has(char)) {
        matrixString += char;
        used.add(char);
      }
    }

    // Add remaining alphabet
    for (const char of alphabet) {
      if (!used.has(char)) {
        matrixString += char;
      }
    }

    // Create 5x5 matrix
    const matrix: string[][] = [];
    for (let i = 0; i < 5; i++) {
      matrix[i] = [];
      for (let j = 0; j < 5; j++) {
        matrix[i][j] = matrixString[i * 5 + j];
      }
    }

    return matrix;
  }

  private static preparePlayfairText(text: string): string[] {
    const cleanText = text.toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');
    const pairs: string[] = [];

    for (let i = 0; i < cleanText.length; i += 2) {
      let pair = cleanText[i];
      const filler = pair === 'X' ? 'Q' : 'X';
      if (i + 1 < cleanText.length) {
        if (cleanText[i] === cleanText[i + 1]) {
          pair += filler;
          i--; // Process the same character again
        } else {
          pair += cleanText[i + 1];
        }
      } else {
        pair += filler;
      }
      pairs.push(pair);
    }

    return pairs;
  }

  private static encryptPlayfairPair(pair: string, matrix: string[][]): string {
    const [char1, char2] = pair;
    let row1 = -1, col1 = -1, row2 = -1, col2 = -1;

    // Find positions in matrix
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        if (matrix[i][j] === char1) {
          row1 = i;
          col1 = j;
        }
        if (matrix[i][j] === char2) {
          row2 = i;
          col2 = j;
        }
      }
    }

    if (row1 === row2) {
      // Same row: move right
      return matrix[row1][(col1 + 1) % 5] + matrix[row2][(col2 + 1) % 5];
    } else if (col1 === col2) {
      // Same column: move down
      return matrix[(row1 + 1) % 5][col1] + matrix[(row2 + 1) % 5][col2];
    } else {
      // Rectangle: swap columns
      return matrix[row1][col2] + matrix[row2][col1];
    }
  }

  private static decryptPlayfairPair(pair: string, matrix: string[][]): string {
    const [char1, char2] = pair;
    let row1 = -1, col1 = -1, row2 = -1, col2 = -1;

    // Find positions in matrix
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        if (matrix[i][j] === char1) {
          row1 = i;
          col1 = j;
        }
        if (matrix[i][j] === char2) {
          row2 = i;
          col2 = j;
        }
      }
    }

    if (row1 === row2) {
      // Same row: move left
      return matrix[row1][(col1 + 4) % 5] + matrix[row2][(col2 + 4) % 5];
    } else if (col1 === col2) {
      // Same column: move up
      return matrix[(row1 + 4) % 5][col1] + matrix[(row2 + 4) % 5][col2];
    } else {
      // Rectangle: swap columns
      return matrix[row1][col2] + matrix[row2][col1];
    }
  }

  // Hill Cipher
  static hillEncrypt(input: string, keyMatrix: number[][]): string {
    this.matrixInverse(keyMatrix);
    const cleanText = input.toUpperCase().replace(/[^A-Z]/g, '');
    const remainder = cleanText.length % keyMatrix.length;
    const padding = remainder ? keyMatrix.length - remainder : 0;
    return this.applyHillMatrix(cleanText + 'X'.repeat(padding), keyMatrix);
  }

  private static applyHillMatrix(text: string, matrix: number[][]): string {
    if (!text) throw new Error('Input must contain at least one letter');
    const n = matrix.length;
    let result = '';

    for (let i = 0; i < text.length; i += n) {
      const block = text.slice(i, i + n);
      const vector = block.split('').map(char => char.charCodeAt(0) - 65);

      // Matrix multiplication
      const resultVector = new Array(n).fill(0);
      for (let j = 0; j < n; j++) {
        for (let k = 0; k < n; k++) {
          resultVector[j] = ((resultVector[j] + (matrix[j][k] % 26) * vector[k]) % 26 + 26) % 26;
        }
      }

      result += resultVector.map(num => String.fromCharCode(num + 65)).join('');
    }

    return result;
  }

  static hillDecrypt(input: string, keyMatrix: number[][]): string {
    const inverseMatrix = this.matrixInverse(keyMatrix);
    const text = input.toUpperCase().replace(/[^A-Z]/g, '');
    if (text.length % keyMatrix.length !== 0) throw new Error('Ciphertext must contain complete matrix blocks');
    return this.applyHillMatrix(text, inverseMatrix);
  }

  private static matrixInverse(matrix: number[][]): number[][] {
    if (![2, 3].includes(matrix.length) || !matrix.every(row => row.length === matrix.length && row.every(Number.isSafeInteger))) {
      throw new Error('The key must be a 2 × 2 or 3 × 3 matrix of integers');
    }
    const normalized = matrix.map(row => row.map(value => (value % 26 + 26) % 26));
    const det = this.matrixDeterminant(normalized) % 26;
    const detInv = this.modInverse(det, 26);

    if (detInv === -1) {
      throw new Error('Matrix is not invertible in mod 26');
    }

    const adjugate = this.matrixAdjugate(normalized);
    const inverse = adjugate.map(row =>
      row.map(val => (val * detInv) % 26)
    );

    return inverse;
  }

  private static matrixDeterminant(matrix: number[][]): number {
    const n = matrix.length;
    if (n === 1) return matrix[0][0];
    if (n === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];

    let det = 0;
    for (let i = 0; i < n; i++) {
      const subMatrix = matrix.slice(1).map(row =>
        row.filter((_, j) => j !== i)
      );
      det += Math.pow(-1, i) * matrix[0][i] * this.matrixDeterminant(subMatrix);
    }

    return det;
  }

  private static matrixAdjugate(matrix: number[][]): number[][] {
    const n = matrix.length;
    const adj: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const subMatrix = matrix
          .filter((_, row) => row !== i)
          .map(row => row.filter((_, col) => col !== j));

        adj[j][i] = Math.pow(-1, i + j) * this.matrixDeterminant(subMatrix);
      }
    }

    return adj;
  }

  private static modInverse(a: number, m: number): number {
    a = ((a % m) + m) % m;
    for (let i = 1; i < m; i++) {
      if ((a * i) % m === 1) {
        return i;
      }
    }
    return -1;
  }

  // Affine Cipher
  static affineEncrypt(input: string, a: number, b: number): string {
    if (this.gcd(a, 26) !== 1) {
      throw new Error('Parameter a must be coprime to 26');
    }

    return input.replace(/[A-Za-z]/g, (char) => {
      const isUpperCase = char === char.toUpperCase();
      const base = isUpperCase ? 65 : 97;
      const x = char.charCodeAt(0) - base;
      const y = (a * x + b) % 26;
      return String.fromCharCode(y + base);
    });
  }

  static affineDecrypt(input: string, a: number, b: number): string {
    const aInv = this.modInverse(a, 26);
    if (aInv === -1) {
      throw new Error('Parameter a must be coprime to 26');
    }

    return input.replace(/[A-Za-z]/g, (char) => {
      const isUpperCase = char === char.toUpperCase();
      const base = isUpperCase ? 65 : 97;
      const y = char.charCodeAt(0) - base;
      const x = (aInv * (y - b + 26)) % 26;
      return String.fromCharCode(x + base);
    });
  }

  private static gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }

  // Polybius Square Cipher
  static polybiusEncode(input: string, key: string = ''): string {
    // Build 5x5 grid (I/J share a cell)
    const alphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'; // No J
    let grid = '';
    const used = new Set<string>();

    // Add key characters first
    const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');
    for (const char of cleanKey) {
      if (!used.has(char)) {
        grid += char;
        used.add(char);
      }
    }

    // Add remaining alphabet
    for (const char of alphabet) {
      if (!used.has(char)) {
        grid += char;
        used.add(char);
      }
    }

    // Encode: convert each letter to row-column numbers (1-5)
    const cleanText = input.toUpperCase().replace(/J/g, 'I');
    let result = '';

    for (const char of cleanText) {
      if (/[A-Z]/.test(char)) {
        const index = grid.indexOf(char);
        if (index !== -1) {
          const row = Math.floor(index / 5) + 1;
          const col = (index % 5) + 1;
          result += `${row}${col} `;
        }
      } else {
        result += char;
      }
    }

    return result.trim();
  }

  static polybiusDecode(input: string, key: string = ''): string {
    // Build 5x5 grid (I/J share a cell)
    const alphabet = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'; // No J
    let grid = '';
    const used = new Set<string>();

    // Add key characters first
    const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');
    for (const char of cleanKey) {
      if (!used.has(char)) {
        grid += char;
        used.add(char);
      }
    }

    // Add remaining alphabet
    for (const char of alphabet) {
      if (!used.has(char)) {
        grid += char;
        used.add(char);
      }
    }

    const groups = input.match(/\d+/g) ?? [];
    if (!groups.length || groups.some(group => !/^(?:[1-5]{2})+$/.test(group))) {
      throw new Error('Enter complete Polybius pairs using digits 1 through 5');
    }
    const pairs = groups.flatMap(group => group.match(/../g)!);
    let result = '';

    for (const pair of pairs) {
      const row = parseInt(pair[0], 10) - 1;
      const col = parseInt(pair[1], 10) - 1;
      const index = row * 5 + col;
      if (index >= 0 && index < 25) {
        result += grid[index];
      }
    }

    return result;
  }

  // A1Z26 Cipher (A=1, B=2, ..., Z=26)
  static a1z26Encode(input: string, delimiter: string = ' '): string {
    const parts: string[] = [];

    for (const char of input) {
      if (/[a-zA-Z]/.test(char)) {
        const code = char.toUpperCase().charCodeAt(0) - 64; // A=1, Z=26
        parts.push(delimiter ? String(code) : String(code).padStart(2, '0'));
      } else {
        // Preserve non-letter characters (spaces, punctuation, etc.)
        parts.push(char);
      }
    }

    // Join letter numbers with delimiter, but keep non-letter chars inline
    let result = '';
    let firstLetter = true;

    for (const part of parts) {
      const isNumber = /^\d+$/.test(part);
      if (isNumber) {
        if (!firstLetter) {
          result += delimiter;
        }
        result += part;
        firstLetter = false;
      } else {
        result += part;
        firstLetter = true; // Reset after non-letter so next letter doesn't get extra delimiter
      }
    }

    return result;
  }

  static a1z26Decode(input: string, delimiter: string = ' '): string {
    const parts = delimiter
      ? input.split(delimiter === ' ' ? /\s+/ : delimiter)
      : [input];
    let result = '';

    for (const part of parts) {
      result += part.trim().replace(/\d+/g, digits => {
        if (!delimiter && digits.length % 2) throw new Error('With no delimiter, use two digits per letter');
        const letters = delimiter ? [digits] : digits.match(/../g)!;
        return letters.map(token => {
          const value = Number(token);
          if (value < 1 || value > 26) throw new Error(`Invalid A1Z26 value: "${token}" (must be 1-26)`);
          return String.fromCharCode(value + 64);
        }).join('');
      });
    }

    return result;
  }
}
