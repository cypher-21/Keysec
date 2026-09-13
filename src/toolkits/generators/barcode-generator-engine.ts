/**
 * Multi-Symbology 1D Barcode Generator & Symbology Inspector Engine
 * Supports:
 * - Code 128 (ISO/IEC 15417) with Modulo 103 checksum
 * - EAN-13 (ISO/IEC 15420) with Modulo 10 weight-3 check digit & variable L/G/R parity
 * - UPC-A (12-digit standard) with Modulo 10 check digit
 * - Code 39 (ISO/IEC 16388, 3 of 9) with optional Modulo 43 check character
 * - ITF-14 (Interleaved 2 of 5) with heavy bearer bars
 * Strictly zero emojis.
 */

export type BarcodeSymbology = 'code128' | 'ean13' | 'upca' | 'code39' | 'itf14';

export interface BarcodeGeneratorOptions {
  data: string;
  symbology?: BarcodeSymbology;
  barHeight?: number;
  barWidth?: number;
  showText?: boolean;
  darkColor?: string;
  lightColor?: string;
  includeBearerBars?: boolean;
}

export interface CheckDigitAnalysis {
  required: boolean;
  computed: string;
  supplied: string;
  isValid: boolean;
  algorithm: string;
  formula: string;
  stepByStep: string[];
}

export interface ModuleMetrics {
  totalCount: number;
  darkCount: number;
  lightCount: number;
  darkRatio: number;
  quietZone: number;
  widthPx: number;
  heightPx: number;
}

export interface StructuralBreakdown {
  startGuard: string;
  leftData: string;
  centerGuard?: string;
  rightData?: string;
  checkCharacter: string;
  stopGuard: string;
}

export interface BarcodeGeneratorData {
  data: string;
  displayText: string;
  symbology: BarcodeSymbology;
  symbologyName: string;
  standard: string;
  checkDigit: CheckDigitAnalysis;
  modules: ModuleMetrics;
  structure: StructuralBreakdown;
  svgMarkup: string;
  dataUrl: string;
  terminalArt: string;
  executionTimeMs: number;
}

export interface BarcodeEngineResult {
  data: BarcodeGeneratorData;
  output: string;
}

// ==========================================
// CODE 128 TABLE (ISO/IEC 15417)
// ==========================================
const CODE128_PATTERNS: string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', // 0-9
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', // 10-19
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', // 20-29
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', // 30-39
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', // 40-49
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', // 50-59
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', // 60-69
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', // 70-79
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', // 80-89
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', // 90-99
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112' // 100-106 (103=StartA, 104=StartB, 105=StartC, 106=Stop)
];

// ==========================================
// EAN-13 & UPC-A TABLES (ISO/IEC 15420)
// ==========================================
const EAN_L_PATTERNS: Record<string, string> = {
  '0': '0001101', '1': '0011001', '2': '0010011', '3': '0111101', '4': '0100011',
  '5': '0110001', '6': '0101111', '7': '0111011', '8': '0110111', '9': '0001011',
};

const EAN_G_PATTERNS: Record<string, string> = {
  '0': '0100111', '1': '0110011', '2': '0011011', '3': '0100001', '4': '0011101',
  '5': '0111001', '6': '0000101', '7': '0010001', '8': '0001001', '9': '0010111',
};

const EAN_R_PATTERNS: Record<string, string> = {
  '0': '1110010', '1': '1100110', '2': '1101100', '3': '1000010', '4': '1011100',
  '5': '1001110', '6': '1010000', '7': '1000100', '8': '1001000', '9': '1110100',
};

const EAN_PARITY_TABLE = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
];

// ==========================================
// CODE 39 TABLE (ISO/IEC 16388)
// 9 elements: 5 bars, 4 spaces. 'N' = narrow (1), 'W' = wide (2 or 3).
// ==========================================
const CODE39_PATTERNS: Record<string, string> = {
  '0': 'NNNWWNWNN', '1': 'WNNWNNNNW', '2': 'NNWWNNNNW', '3': 'WNWWNNNNN', '4': 'NNNWWNNNW',
  '5': 'WNNWWNNNN', '6': 'NNWWWNNNN', '7': 'NNNWNNWNW', '8': 'WNNWNNWNN', '9': 'NNWWNNWNN',
  'A': 'WNNNNWNNW', 'B': 'NNWNNWNNW', 'C': 'WNWNNWNNN', 'D': 'NNNNWWNNW', 'E': 'WNNNWWNNN',
  'F': 'NNWNWWNNN', 'G': 'NNNNNWWNW', 'H': 'WNNNNWWNN', 'I': 'NNWNNWWNN', 'J': 'NNNNWWWNN',
  'K': 'WNNNNNNWW', 'L': 'NNWNNNNWW', 'M': 'WNWNNNNWN', 'N': 'NNNNWNNWW', 'O': 'WNNNWNNWN',
  'P': 'NNWNWNNWN', 'Q': 'NNNNNNWWW', 'R': 'WNNNNNWWN', 'S': 'NNWNNNWWN', 'T': 'NNNNWNWWN',
  'U': 'WWNNNNNNW', 'V': 'NWWNNNNNW', 'W': 'WWWNNNNNN', 'X': 'NWNNWNNNW', 'Y': 'WWNNWNNNN',
  'Z': 'NWWNWNNNN', '-': 'NWNNNNWNW', '.': 'WWNNNNWNN', ' ': 'NWWNNNWNN', '*': 'NWNNWNWNN',
  '$': 'NWNWNWNNN', '/': 'NWNWNNNWN', '+': 'NWNNNWNWN', '%': 'NNNWNWNWN',
};
const CODE39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';

// ==========================================
// ITF-14 (INTERLEAVED 2 OF 5) TABLE
// 5 elements: 2 wide (W=2), 3 narrow (N=1)
// ==========================================
const ITF_PATTERNS: Record<string, string> = {
  '0': 'NNWWN', '1': 'WNNNW', '2': 'NWNNW', '3': 'WWNNN', '4': 'NNWNW',
  '5': 'WNWNN', '6': 'NWWNN', '7': 'NNNWW', '8': 'WNNWN', '9': 'NWNWN',
};

// Modulo 10 Check Digit (Weight 1:3 for EAN-13, UPC-A, ITF-14)
export function calculateEanMod10(digits12: string): { checkDigit: number; formula: string; steps: string[] } {
  let oddSum = 0;
  let evenSum = 0;
  const steps: string[] = [];

  for (let i = 0; i < digits12.length; i++) {
    const d = parseInt(digits12[i], 10) || 0;
    // 0-indexed: even index is odd position (weight 1 in EAN-13), odd index is even position (weight 3)
    if (i % 2 === 0) {
      oddSum += d;
    } else {
      evenSum += d;
    }
  }

  const totalWeightedSum = oddSum * 1 + evenSum * 3;
  const mod10 = totalWeightedSum % 10;
  const checkDigit = (10 - mod10) % 10;

  steps.push(`Odd Positions Sum (x1): ${oddSum}`);
  steps.push(`Even Positions Sum (x3): ${evenSum} * 3 = ${evenSum * 3}`);
  steps.push(`Total Weighted Sum: ${oddSum} + ${evenSum * 3} = ${totalWeightedSum}`);
  steps.push(`Modulo 10: ${totalWeightedSum} % 10 = ${mod10}`);
  steps.push(`Check Digit = (10 - ${mod10}) % 10 = ${checkDigit}`);

  return {
    checkDigit,
    formula: '(10 - (Sum_Odd*1 + Sum_Even*3) % 10) % 10',
    steps,
  };
}

export function calculateUpcMod10(digits11: string): { checkDigit: number; formula: string; steps: string[] } {
  let oddSum = 0;
  let evenSum = 0;
  const steps: string[] = [];

  for (let i = 0; i < digits11.length; i++) {
    const d = parseInt(digits11[i], 10) || 0;
    if (i % 2 === 0) {
      oddSum += d;
    } else {
      evenSum += d;
    }
  }

  const totalWeightedSum = oddSum * 3 + evenSum * 1;
  const mod10 = totalWeightedSum % 10;
  const checkDigit = (10 - mod10) % 10;

  steps.push(`Odd Positions Sum (x3): ${oddSum} * 3 = ${oddSum * 3}`);
  steps.push(`Even Positions Sum (x1): ${evenSum}`);
  steps.push(`Total Weighted Sum: ${oddSum * 3} + ${evenSum} = ${totalWeightedSum}`);
  steps.push(`Modulo 10: ${totalWeightedSum} % 10 = ${mod10}`);
  steps.push(`Check Digit = (10 - ${mod10}) % 10 = ${checkDigit}`);

  return {
    checkDigit,
    formula: '(10 - (Sum_Odd*3 + Sum_Even*1) % 10) % 10',
    steps,
  };
}

export function calculateItfMod10(digits13: string): { checkDigit: number; formula: string; steps: string[] } {
  let oddSum = 0;
  let evenSum = 0;
  const steps: string[] = [];

  for (let i = 0; i < digits13.length; i++) {
    const d = parseInt(digits13[i], 10) || 0;
    if (i % 2 === 0) {
      oddSum += d; // Weight 3 for positions 1, 3, 5... from right
    } else {
      evenSum += d;
    }
  }

  const totalWeightedSum = oddSum * 3 + evenSum * 1;
  const mod10 = totalWeightedSum % 10;
  const checkDigit = (10 - mod10) % 10;

  steps.push(`Odd Positions Sum (x3): ${oddSum} * 3 = ${oddSum * 3}`);
  steps.push(`Even Positions Sum (x1): ${evenSum}`);
  steps.push(`Total Weighted Sum: ${totalWeightedSum}`);
  steps.push(`Check Digit = (10 - (${totalWeightedSum} % 10)) % 10 = ${checkDigit}`);

  return {
    checkDigit,
    formula: '(10 - (Sum_Odd*3 + Sum_Even*1) % 10) % 10',
    steps,
  };
}

export function calculateCode39Mod43(text: string): { checkChar: string; formula: string; steps: string[] } {
  let sum = 0;
  const steps: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const val = CODE39_CHARS.indexOf(text[i]);
    if (val >= 0) {
      sum += val;
    }
  }
  const mod = sum % 43;
  const checkChar = CODE39_CHARS[mod] || '0';
  steps.push(`Sum of Character Values: ${sum}`);
  steps.push(`Modulo 43: ${sum} % 43 = ${mod}`);
  steps.push(`Check Character: '${checkChar}' (Index ${mod})`);
  return {
    checkChar,
    formula: 'Sum(CharValues) % 43',
    steps,
  };
}

// Convert 1D binary module string ('1100101') to terminal UTF-8 ASCII art
export function generateTerminal1DArt(binaryModules: string, displayText: string, quietZone: number = 10): string {
  const padded = '0'.repeat(quietZone) + binaryModules + '0'.repeat(quietZone);
  let barLine = '';
  for (let i = 0; i < padded.length; i++) {
    barLine += padded[i] === '1' ? '\u2588' : ' ';
  }

  const lines: string[] = [];
  for (let r = 0; r < 5; r++) {
    lines.push(barLine);
  }

  // Center display text beneath barcode
  const textPad = Math.max(0, Math.floor((padded.length - displayText.length) / 2));
  lines.push(' '.repeat(textPad) + displayText);

  return lines.join('\n');
}

/**
 * Primary Engine: Generates barcode with full symbology analysis and vector SVG
 */
export async function generateBarcodeWithAnalysis(
  options: BarcodeGeneratorOptions
): Promise<BarcodeEngineResult> {
  const startTime = performance.now();

  const rawInput = (options.data || '').trim();
  if (!rawInput) {
    throw new Error('Barcode input data cannot be empty');
  }

  const symbology: BarcodeSymbology = options.symbology || 'code128';
  const barHeight = Math.min(300, Math.max(40, options.barHeight || 100));
  const barWidth = Math.min(5, Math.max(1, options.barWidth || 2));
  const showText = options.showText !== false;
  const darkColor = options.darkColor || '#000000';
  const lightColor = options.lightColor || '#ffffff';

  let binaryModules = '';
  let displayText = rawInput;
  let symbologyName = '';
  let standard = '';
  let checkAnalysis: CheckDigitAnalysis = {
    required: true,
    computed: '',
    supplied: '',
    isValid: true,
    algorithm: '',
    formula: '',
    stepByStep: [],
  };
  let structure: StructuralBreakdown = {
    startGuard: '',
    leftData: '',
    checkCharacter: '',
    stopGuard: '',
  };

  const quietZoneModules = symbology === 'code128' ? 10 : symbology === 'code39' ? 10 : 9;

  // =========================================================================
  // 1. CODE 128 (ISO/IEC 15417)
  // =========================================================================
  if (symbology === 'code128') {
    symbologyName = 'Code 128 (Subset B)';
    standard = 'ISO/IEC 15417';

    // Verify ASCII characters 32..126
    for (let i = 0; i < rawInput.length; i++) {
      const code = rawInput.charCodeAt(i);
      if (code < 32 || code > 126) {
        throw new Error(`Character '${rawInput[i]}' (ASCII ${code}) is outside standard Code 128 Subset B range`);
      }
    }

    const startVal = 104; // Start B
    let checksumSum = startVal;
    const stepLines: string[] = [`Start Code B Value = ${startVal}`];

    let widths = CODE128_PATTERNS[startVal]; // '211214'
    structure.startGuard = 'Start B (11 modules)';

    for (let i = 0; i < rawInput.length; i++) {
      const val = rawInput.charCodeAt(i) - 32;
      widths += CODE128_PATTERNS[val];
      const weight = i + 1;
      checksumSum += weight * val;
      stepLines.push(`Pos ${weight}: '${rawInput[i]}' (Val ${val}) * ${weight} = ${weight * val}`);
    }
    structure.leftData = `${rawInput.length} Characters (${rawInput.length * 11} modules)`;

    const checkVal = checksumSum % 103;
    stepLines.push(`Total Sum: ${checksumSum}`);
    stepLines.push(`Modulo 103 Checksum = ${checksumSum} % 103 = ${checkVal}`);

    widths += CODE128_PATTERNS[checkVal];
    structure.checkCharacter = `Pattern ${checkVal} (11 modules)`;

    widths += CODE128_PATTERNS[106]; // Stop code '2331112'
    structure.stopGuard = 'Stop Code + Termination Bar (13 modules)';

    checkAnalysis = {
      required: true,
      computed: String(checkVal),
      supplied: String(checkVal),
      isValid: true,
      algorithm: 'Modulo 103 Weighted Sum',
      formula: '(StartVal + Sum(Pos_i * Val_i)) % 103',
      stepByStep: stepLines,
    };

    // Convert widths string ('211214...') to binary modules ('110110000...')
    let isBar = true;
    for (let i = 0; i < widths.length; i++) {
      const w = parseInt(widths[i], 10);
      binaryModules += (isBar ? '1' : '0').repeat(w);
      isBar = !isBar;
    }
  }

  // =========================================================================
  // 2. EAN-13 (ISO/IEC 15420)
  // =========================================================================
  else if (symbology === 'ean13') {
    symbologyName = 'EAN-13 (GTIN-13)';
    standard = 'ISO/IEC 15420';

    const cleanDigits = rawInput.replace(/\D/g, '');
    if (cleanDigits.length < 12) {
      throw new Error('EAN-13 requires at least 12 digits (or 13 digits with check digit)');
    }

    const base12 = cleanDigits.substring(0, 12);
    const mod10Result = calculateEanMod10(base12);
    const computedCheck = String(mod10Result.checkDigit);
    const suppliedCheck = cleanDigits.length >= 13 ? cleanDigits[12] : '';
    const full13 = base12 + computedCheck;
    displayText = full13;

    checkAnalysis = {
      required: true,
      computed: computedCheck,
      supplied: suppliedCheck || computedCheck,
      isValid: suppliedCheck ? suppliedCheck === computedCheck : true,
      algorithm: 'Modulo 10 (1:3 Weighting)',
      formula: mod10Result.formula,
      stepByStep: mod10Result.steps,
    };

    const firstDigit = parseInt(full13[0], 10);
    const parity = EAN_PARITY_TABLE[firstDigit];

    // Left Guard: 101 (3 modules)
    binaryModules = '101';
    structure.startGuard = 'Left Guard 101 (3 modules)';

    // Left 6 digits (modules 4 to 45)
    let leftBits = '';
    for (let i = 1; i <= 6; i++) {
      const d = full13[i];
      const p = parity[i - 1];
      leftBits += p === 'L' ? EAN_L_PATTERNS[d] : EAN_G_PATTERNS[d];
    }
    binaryModules += leftBits;
    structure.leftData = `Left 6 Digits [${full13.substring(1, 7)}] (${parity} Parity, 42 modules)`;

    // Center Guard: 01010 (5 modules)
    binaryModules += '01010';
    structure.centerGuard = 'Center Guard 01010 (5 modules)';

    // Right 6 digits (modules 51 to 92) - R patterns
    let rightBits = '';
    for (let i = 7; i <= 12; i++) {
      const d = full13[i];
      rightBits += EAN_R_PATTERNS[d];
    }
    binaryModules += rightBits;
    structure.rightData = `Right 6 Digits [${full13.substring(7, 13)}] (R Parity, 42 modules)`;

    // Right Guard: 101 (3 modules)
    binaryModules += '101';
    structure.stopGuard = 'Right Guard 101 (3 modules)';
    structure.checkCharacter = `Check Digit ${computedCheck} (7 modules)`;
  }

  // =========================================================================
  // 3. UPC-A
  // =========================================================================
  else if (symbology === 'upca') {
    symbologyName = 'UPC-A (Universal Product Code)';
    standard = 'ISO/IEC 15420 / GS1';

    const cleanDigits = rawInput.replace(/\D/g, '');
    if (cleanDigits.length < 11) {
      throw new Error('UPC-A requires at least 11 digits (or 12 digits with check digit)');
    }

    const base11 = cleanDigits.substring(0, 11);
    const mod10Result = calculateUpcMod10(base11);
    const computedCheck = String(mod10Result.checkDigit);
    const suppliedCheck = cleanDigits.length >= 12 ? cleanDigits[11] : '';
    const full12 = base11 + computedCheck;
    displayText = full12;

    checkAnalysis = {
      required: true,
      computed: computedCheck,
      supplied: suppliedCheck || computedCheck,
      isValid: suppliedCheck ? suppliedCheck === computedCheck : true,
      algorithm: 'Modulo 10 (3:1 Weighting)',
      formula: mod10Result.formula,
      stepByStep: mod10Result.steps,
    };

    // UPC-A encodes as EAN-13 with prefix 0 ('LLLLLL')
    binaryModules = '101'; // Left guard
    structure.startGuard = 'Left Guard 101 (3 modules)';

    let leftBits = '';
    for (let i = 0; i < 6; i++) {
      leftBits += EAN_L_PATTERNS[full12[i]];
    }
    binaryModules += leftBits;
    structure.leftData = `Left 6 Digits [${full12.substring(0, 6)}] (L Parity, 42 modules)`;

    binaryModules += '01010'; // Center guard
    structure.centerGuard = 'Center Guard 01010 (5 modules)';

    let rightBits = '';
    for (let i = 6; i < 12; i++) {
      rightBits += EAN_R_PATTERNS[full12[i]];
    }
    binaryModules += rightBits;
    structure.rightData = `Right 6 Digits [${full12.substring(6, 12)}] (R Parity, 42 modules)`;

    binaryModules += '101'; // Right guard
    structure.stopGuard = 'Right Guard 101 (3 modules)';
    structure.checkCharacter = `Check Digit ${computedCheck} (7 modules)`;
  }

  // =========================================================================
  // 4. CODE 39 (ISO/IEC 16388)
  // =========================================================================
  else if (symbology === 'code39') {
    symbologyName = 'Code 39 (3 of 9)';
    standard = 'ISO/IEC 16388';

    const upper = rawInput.toUpperCase().replace(/^\*|\*$/g, '');
    for (let i = 0; i < upper.length; i++) {
      if (CODE39_CHARS.indexOf(upper[i]) === -1) {
        throw new Error(`Character '${upper[i]}' is not supported in Code 39 (valid: 0-9, A-Z, -. $/+%)`);
      }
    }

    const mod43 = calculateCode39Mod43(upper);
    displayText = `*${upper}*`;

    checkAnalysis = {
      required: false,
      computed: mod43.checkChar,
      supplied: upper,
      isValid: true,
      algorithm: 'Optional Modulo 43',
      formula: mod43.formula,
      stepByStep: mod43.steps,
    };

    function encodeCode39Pattern(pattern: string): string {
      // 9 elements: 5 bars (odd indices), 4 spaces (even indices)
      // 'N' = narrow (1 module), 'W' = wide (2 modules)
      let bits = '';
      for (let i = 0; i < 9; i++) {
        const isBar = i % 2 === 0;
        const width = pattern[i] === 'W' ? 2 : 1;
        bits += (isBar ? '1' : '0').repeat(width);
      }
      return bits + '0'; // Inter-character gap (1 narrow space)
    }

    // Start Asterisk '*'
    binaryModules = encodeCode39Pattern(CODE39_PATTERNS['*']);
    structure.startGuard = 'Start Delimiter * (13 modules)';

    let dataBits = '';
    for (let i = 0; i < upper.length; i++) {
      dataBits += encodeCode39Pattern(CODE39_PATTERNS[upper[i]]);
    }
    binaryModules += dataBits;
    structure.leftData = `${upper.length} Characters (${dataBits.length} modules)`;

    // Stop Asterisk '*'
    const stopBits = encodeCode39Pattern(CODE39_PATTERNS['*']);
    binaryModules += stopBits;
    structure.stopGuard = 'Stop Delimiter * (13 modules)';
    structure.checkCharacter = `Optional Modulo 43 Char: '${mod43.checkChar}'`;
  }

  // =========================================================================
  // 5. ITF-14 (INTERLEAVED 2 OF 5)
  // =========================================================================
  else if (symbology === 'itf14') {
    symbologyName = 'ITF-14 (Interleaved 2 of 5)';
    standard = 'GS1 Shipping Container / ISO/IEC 16390';

    const cleanDigits = rawInput.replace(/\D/g, '');
    if (cleanDigits.length < 13) {
      throw new Error('ITF-14 requires at least 13 digits (or 14 digits with check digit)');
    }

    const base13 = cleanDigits.substring(0, 13);
    const mod10Result = calculateItfMod10(base13);
    const computedCheck = String(mod10Result.checkDigit);
    const suppliedCheck = cleanDigits.length >= 14 ? cleanDigits[13] : '';
    const full14 = base13 + computedCheck;
    displayText = full14;

    checkAnalysis = {
      required: true,
      computed: computedCheck,
      supplied: suppliedCheck || computedCheck,
      isValid: suppliedCheck ? suppliedCheck === computedCheck : true,
      algorithm: 'Modulo 10 (Weight 3:1)',
      formula: mod10Result.formula,
      stepByStep: mod10Result.steps,
    };

    // Start pattern: '1010' (narrow bar, narrow space, narrow bar, narrow space)
    binaryModules = '1010';
    structure.startGuard = 'Start Pattern 1010 (4 modules)';

    // Encode interleaved pairs
    let dataBits = '';
    for (let i = 0; i < 14; i += 2) {
      const barDigit = full14[i];
      const spaceDigit = full14[i + 1];
      const barPattern = ITF_PATTERNS[barDigit];
      const spacePattern = ITF_PATTERNS[spaceDigit];

      for (let j = 0; j < 5; j++) {
        const barWidth = barPattern[j] === 'W' ? 2 : 1;
        const spaceWidth = spacePattern[j] === 'W' ? 2 : 1;
        dataBits += '1'.repeat(barWidth) + '0'.repeat(spaceWidth);
      }
    }
    binaryModules += dataBits;
    structure.leftData = `7 Interleaved Pairs [${full14}] (${dataBits.length} modules)`;

    // Stop pattern: '1101' (wide bar, narrow space, narrow bar)
    binaryModules += '1101';
    structure.stopGuard = 'Stop Pattern 1101 (4 modules)';
    structure.checkCharacter = `Check Digit ${computedCheck}`;
  }

  // Calculate module statistics
  const totalModulesCount = binaryModules.length;
  let darkModules = 0;
  for (let i = 0; i < totalModulesCount; i++) {
    if (binaryModules[i] === '1') darkModules++;
  }
  const lightModules = totalModulesCount - darkModules;
  const darkRatio = parseFloat(((darkModules / totalModulesCount) * 100).toFixed(1));

  const totalWidthPx = (totalModulesCount + quietZoneModules * 2) * barWidth;
  const totalHeightPx = barHeight + (showText ? 24 : 0);

  const modules: ModuleMetrics = {
    totalCount: totalModulesCount,
    darkCount: darkModules,
    lightCount: lightModules,
    darkRatio,
    quietZone: quietZoneModules,
    widthPx: totalWidthPx,
    heightPx: totalHeightPx,
  };

  // =========================================================================
  // Generate Vector SVG Markup
  // =========================================================================
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidthPx} ${totalHeightPx}" width="100%" height="${totalHeightPx}" shape-rendering="crispEdges">`;
  svg += `<rect width="100%" height="100%" fill="${lightColor}"/>`;

  // Draw ITF-14 Bearer Bars if requested or ITF-14 symbology
  if (symbology === 'itf14' && options.includeBearerBars !== false) {
    const bearerThick = barWidth * 2;
    svg += `<rect x="0" y="0" width="${totalWidthPx}" height="${bearerThick}" fill="${darkColor}"/>`;
    svg += `<rect x="0" y="${barHeight - bearerThick}" width="${totalWidthPx}" height="${bearerThick}" fill="${darkColor}"/>`;
  }

  let currentX = quietZoneModules * barWidth;
  let i = 0;
  while (i < binaryModules.length) {
    const isDark = binaryModules[i] === '1';
    let span = 0;
    while (i < binaryModules.length && (binaryModules[i] === '1') === isDark) {
      span++;
      i++;
    }
    const width = span * barWidth;
    if (isDark) {
      svg += `<rect x="${currentX}" y="4" width="${width}" height="${barHeight - 8}" fill="${darkColor}"/>`;
    }
    currentX += width;
  }

  if (showText) {
    svg += `<text x="${totalWidthPx / 2}" y="${barHeight + 16}" text-anchor="middle" font-family="monospace" font-size="14" font-weight="600" fill="${darkColor}" letter-spacing="2">${displayText}</text>`;
  }
  svg += '</svg>';

  // Base64 Data URL
  const dataUrl = 'data:image/svg+xml;base64,' + (typeof btoa === 'function' ? btoa(svg) : Buffer.from(svg).toString('base64'));

  // UTF-8 Terminal Art
  const terminalArt = generateTerminal1DArt(binaryModules, displayText, quietZoneModules);

  const executionTimeMs = parseFloat((performance.now() - startTime).toFixed(2));

  const data: BarcodeGeneratorData = {
    data: rawInput,
    displayText,
    symbology,
    symbologyName,
    standard,
    checkDigit: checkAnalysis,
    modules,
    structure,
    svgMarkup: svg,
    dataUrl,
    terminalArt,
    executionTimeMs,
  };

  // Structured Plain Text Output with Keyora \n\n dividers
  const output = [
    `BARCODE SYMBOLOGY REPORT\n` +
      `Symbology: ${symbologyName} (${standard})\n` +
      `Payload: ${rawInput}\n` +
      `Human-Readable Text: ${displayText}\n` +
      `Execution Time: ${executionTimeMs} ms`,

    `CHECK DIGIT MATHEMATICAL AUDIT\n` +
      `Algorithm: ${checkAnalysis.algorithm}\n` +
      `Formula: ${checkAnalysis.formula}\n` +
      `Computed Check Digit: ${checkAnalysis.computed}\n` +
      `Supplied Check Digit: ${checkAnalysis.supplied || 'None (Auto-computed)'}\n` +
      `Validation Status: ${checkAnalysis.isValid ? 'VALID' : 'MISMATCH WARNING'}\n` +
      `Calculation Steps:\n  ` +
      checkAnalysis.stepByStep.join('\n  '),

    `DIMENSIONAL & MODULE METRICS\n` +
      `Total Barcode Modules: ${modules.totalCount} modules (excluding quiet zones)\n` +
      `Dark Bars: ${modules.darkCount} (${modules.darkRatio}%)\n` +
      `Light Spaces: ${modules.lightCount} (${(100 - modules.darkRatio).toFixed(1)}%)\n` +
      `Quiet Zone Margins: ${modules.quietZone} modules left/right\n` +
      `Rendered Dimensions: ${modules.widthPx} x ${modules.heightPx} px (Module Width: ${barWidth}px)`,

    `SYMBOLOGY STRUCTURAL BREAKDOWN\n` +
      `Start Guard: ${structure.startGuard}\n` +
      `Left Data Chunk: ${structure.leftData}\n` +
      (structure.centerGuard ? `Center Divider: ${structure.centerGuard}\n` : '') +
      (structure.rightData ? `Right Data Chunk: ${structure.rightData}\n` : '') +
      `Check Character: ${structure.checkCharacter}\n` +
      `Stop Guard: ${structure.stopGuard}`,

    `SCAN-READY TERMINAL 1D BARCODE ART (UTF-8)\n` +
      `[Monospace Font Preview]\n\n` +
      terminalArt,

    `EXPORT ASSETS\n` +
      `SVG Vector Code: ${svg.length.toLocaleString()} bytes\n` +
      `Data URL URI: ${dataUrl.substring(0, 60)}...`,
  ].join('\n\n');

  return {
    data,
    output,
  };
}
