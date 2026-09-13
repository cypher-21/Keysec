/**
 * ISO/IEC 18004 QR Code Generator & Matrix Inspector Engine
 * Features:
 * - Reed-Solomon error correction level selection (L, M, Q, H)
 * - Matrix architecture inspector (Version 1-40, S x S grid, Mask Pattern 0-7)
 * - Module density analytics (dark/light count, ratio)
 * - WCAG luminance contrast calculation & scannability scoring
 * - Multi-format export: SVG string & PNG Data URL
 * - Scan-ready Unicode UTF-8 half-block & full-block matrix art
 * - Strictly zero emojis
 */

import QRCode from 'qrcode';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QRCodeGeneratorOptions {
  text: string;
  errorCorrectionLevel?: ErrorCorrectionLevel;
  size?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
}

export interface ContrastAnalysis {
  darkColor: string;
  lightColor: string;
  contrastRatio: number;
  isOptimal: boolean;
  isAcceptable: boolean;
  isLow: boolean;
  isInverted: boolean;
  scoreLabel: 'Optimal' | 'Acceptable' | 'Low Contrast Warning' | 'Inverted Polarity Warning';
}

export interface FunctionalPatternBreakdown {
  finderModules: number;
  timingModules: number;
  alignmentModules: number;
  formatModules: number;
  versionModules: number;
  dataAndEccModules: number;
}

export interface QRCodeGeneratorData {
  text: string;
  version: number;
  matrixSize: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  errorCorrectionPercent: number;
  maskPattern: number;
  maskCondition: string;
  totalModules: number;
  darkModules: number;
  lightModules: number;
  darkModuleRatio: number;
  payloadBytes: number;
  maxDataCapacityBytes: number;
  capacityUtilizationPct: number;
  functionalPatterns: FunctionalPatternBreakdown;
  contrast: ContrastAnalysis;
  svgMarkup: string;
  dataUrl: string;
  asciiArt: string;
  executionTimeMs: number;
}

export interface QRCodeEngineResult {
  data: QRCodeGeneratorData;
  output: string;
}

// Canonical ISO/IEC 18004 Total Data Codewords (Bytes) per Version and EC Level
const QR_DATA_CODEWORD_CAPACITIES: Record<number, Record<ErrorCorrectionLevel, number>> = {
  1: { L: 19, M: 16, Q: 13, H: 9 },
  2: { L: 34, M: 28, Q: 22, H: 16 },
  3: { L: 55, M: 44, Q: 34, H: 26 },
  4: { L: 80, M: 64, Q: 48, H: 36 },
  5: { L: 108, M: 86, Q: 62, H: 46 },
  6: { L: 136, M: 108, Q: 76, H: 60 },
  7: { L: 156, M: 124, Q: 88, H: 66 },
  8: { L: 194, M: 154, Q: 110, H: 86 },
  9: { L: 232, M: 182, Q: 132, H: 100 },
  10: { L: 274, M: 216, Q: 154, H: 122 },
  11: { L: 324, M: 254, Q: 180, H: 140 },
  12: { L: 370, M: 290, Q: 206, H: 158 },
  13: { L: 428, M: 334, Q: 244, H: 180 },
  14: { L: 461, M: 365, Q: 261, H: 197 },
  15: { L: 523, M: 415, Q: 295, H: 223 },
  16: { L: 589, M: 453, Q: 325, H: 253 },
  17: { L: 647, M: 507, Q: 367, H: 283 },
  18: { L: 721, M: 563, Q: 397, H: 313 },
  19: { L: 795, M: 627, Q: 445, H: 341 },
  20: { L: 861, M: 669, Q: 485, H: 385 },
  21: { L: 932, M: 714, Q: 512, H: 406 },
  22: { L: 1006, M: 782, Q: 568, H: 442 },
  23: { L: 1094, M: 860, Q: 614, H: 464 },
  24: { L: 1174, M: 914, Q: 664, H: 514 },
  25: { L: 1276, M: 1000, Q: 718, H: 538 },
  26: { L: 1370, M: 1062, Q: 754, H: 596 },
  27: { L: 1468, M: 1128, Q: 808, H: 628 },
  28: { L: 1531, M: 1193, Q: 871, H: 661 },
  29: { L: 1631, M: 1267, Q: 911, H: 701 },
  30: { L: 1735, M: 1373, Q: 985, H: 745 },
  31: { L: 1843, M: 1455, Q: 1033, H: 793 },
  32: { L: 1955, M: 1541, Q: 1115, H: 845 },
  33: { L: 2071, M: 1631, Q: 1171, H: 901 },
  34: { L: 2191, M: 1725, Q: 1231, H: 961 },
  35: { L: 2306, M: 1812, Q: 1286, H: 986 },
  36: { L: 2434, M: 1914, Q: 1354, H: 1054 },
  37: { L: 2566, M: 1992, Q: 1426, H: 1096 },
  38: { L: 2702, M: 2102, Q: 1502, H: 1142 },
  39: { L: 2812, M: 2216, Q: 1582, H: 1222 },
  40: { L: 2956, M: 2334, Q: 1666, H: 1276 },
};

// ISO/IEC 18004 Mask Condition Descriptions
const MASK_CONDITIONS: Record<number, string> = {
  0: '(row + column) % 2 === 0',
  1: 'row % 2 === 0',
  2: 'column % 3 === 0',
  3: '(row + column) % 3 === 0',
  4: '(floor(row / 2) + floor(column / 3)) % 2 === 0',
  5: '((row * column) % 2) + ((row * column) % 3) === 0',
  6: '(((row * column) % 2) + ((row * column) % 3)) % 2 === 0',
  7: '(((row + column) % 2) + ((row * column) % 3)) % 2 === 0',
};

const EC_PERCENTS: Record<ErrorCorrectionLevel, number> = {
  L: 7,
  M: 15,
  Q: 25,
  H: 30,
};

// Number of alignment patterns per version (0 for V1, 1 for V2-V6, etc.)
function getAlignmentPatternCount(version: number): number {
  if (version < 2) return 0;
  if (version <= 6) return 1;
  const numCoords = Math.floor(version / 7) + 2;
  return numCoords * numCoords - 3;
}

/**
 * Calculates WCAG relative luminance and contrast ratio between dark and light colors
 */
export function calculateContrast(darkHex: string, lightHex: string): ContrastAnalysis {
  function hexToRgb(hex: string): { r: number; g: number; b: number } {
    let clean = hex.trim().replace(/^#/, '');
    if (clean.length === 3) {
      clean = clean.split('').map((c) => c + c).join('');
    }
    const num = parseInt(clean, 16);
    if (isNaN(num)) {
      return { r: 0, g: 0, b: 0 };
    }
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function getLuminance(r: number, g: number, b: number): number {
    const [rs, gs, bs] = [r, g, b].map((val) => {
      const v = val / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  }

  const darkRgb = hexToRgb(darkHex);
  const lightRgb = hexToRgb(lightHex);

  const lDark = getLuminance(darkRgb.r, darkRgb.g, darkRgb.b);
  const lLight = getLuminance(lightRgb.r, lightRgb.g, lightRgb.b);

  const maxL = Math.max(lDark, lLight);
  const minL = Math.min(lDark, lLight);
  const ratio = parseFloat(((maxL + 0.05) / (minL + 0.05)).toFixed(2));

  const isInverted = lDark > lLight;
  const isOptimal = ratio >= 4.5 && !isInverted;
  const isAcceptable = ratio >= 3.0 && ratio < 4.5 && !isInverted;
  const isLow = ratio < 3.0;

  let scoreLabel: ContrastAnalysis['scoreLabel'] = 'Optimal';
  if (isInverted) {
    scoreLabel = 'Inverted Polarity Warning';
  } else if (isLow) {
    scoreLabel = 'Low Contrast Warning';
  } else if (isAcceptable) {
    scoreLabel = 'Acceptable';
  }

  return {
    darkColor: darkHex,
    lightColor: lightHex,
    contrastRatio: ratio,
    isOptimal,
    isAcceptable,
    isLow,
    isInverted,
    scoreLabel,
  };
}

/**
 * Generates compact, scan-ready UTF-8 half-block matrix art
 */
export function generateAsciiArt(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  qrModules: any,
  matrixSize: number,
  margin: number = 2
): string {
  const fullSize = matrixSize + margin * 2;
  const lines: string[] = [];

  for (let r = 0; r < fullSize; r += 2) {
    let line = '';
    for (let c = 0; c < fullSize; c++) {
      const row1 = r - margin;
      const row2 = r + 1 - margin;
      const col = c - margin;

      const topDark =
        row1 >= 0 && row1 < matrixSize && col >= 0 && col < matrixSize
          ? Boolean(qrModules.get(row1, col))
          : false;

      const bottomDark =
        row2 >= 0 && row2 < matrixSize && col >= 0 && col < matrixSize
          ? Boolean(qrModules.get(row2, col))
          : false;

      if (topDark && bottomDark) {
        line += '\u2588'; // Full block
      } else if (topDark && !bottomDark) {
        line += '\u2580'; // Top half block
      } else if (!topDark && bottomDark) {
        line += '\u2584'; // Bottom half block
      } else {
        line += ' '; // Empty space
      }
    }
    lines.push(line);
  }

  return lines.join('\n');
}

/**
 * Primary Engine: Generate QR code with comprehensive matrix inspection
 */
export async function generateQRCodeWithAnalysis(
  options: QRCodeGeneratorOptions
): Promise<QRCodeEngineResult> {
  const startTime = performance.now();

  const text = (options.text || '').trim();
  if (!text) {
    throw new Error('QR code input text cannot be empty');
  }

  const errorCorrectionLevel: ErrorCorrectionLevel =
    options.errorCorrectionLevel && ['L', 'M', 'Q', 'H'].includes(options.errorCorrectionLevel)
      ? options.errorCorrectionLevel
      : 'M';

  const size = Math.min(1024, Math.max(128, options.size || 300));
  const margin = Math.min(10, Math.max(0, options.margin ?? 2));
  const darkColor = options.darkColor || '#000000';
  const lightColor = options.lightColor || '#ffffff';

  // 1. Create QR Code object for matrix inspection
  const qr = QRCode.create(text, {
    errorCorrectionLevel,
  });

  const version = qr.version;
  const matrixSize = qr.modules.size;
  const totalModules = matrixSize * matrixSize;

  let darkModules = 0;
  for (let r = 0; r < matrixSize; r++) {
    for (let c = 0; c < matrixSize; c++) {
      if (qr.modules.get(r, c)) {
        darkModules++;
      }
    }
  }
  const lightModules = totalModules - darkModules;
  const darkModuleRatio = parseFloat(((darkModules / totalModules) * 100).toFixed(1));

  // 2. Functional Patterns Breakdown
  const finderModules = 3 * 49; // 3 x (7 x 7)
  const timingModules = 2 * (matrixSize - 16);
  const alignmentCount = getAlignmentPatternCount(version);
  const alignmentModules = alignmentCount * 25; // 5 x 5 each
  const formatModules = 30; // 15 modules near finders x 2
  const versionModules = version >= 7 ? 36 : 0; // 2 x (3 x 6)
  const overheadModules =
    finderModules + timingModules + alignmentModules + formatModules + versionModules;
  const dataAndEccModules = Math.max(0, totalModules - overheadModules);

  // 3. Data Capacity Calculations
  const payloadBytes = new TextEncoder().encode(text).length;
  // Calculate exact bits consumed by the QR code's segment encoding
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const encodedDataBits = (qr.segments || []).reduce((acc: number, s: any) => {
    return acc + (typeof s.getBitsLength === 'function' ? s.getBitsLength(version) : 0);
  }, 0);
  const maxDataCapacityBytes =
    QR_DATA_CODEWORD_CAPACITIES[version]?.[errorCorrectionLevel] ??
    Math.floor(dataAndEccModules / 10);
  const maxDataCapacityBits = maxDataCapacityBytes * 8;
  const capacityUtilizationPct = parseFloat(
    Math.min(
      100,
      encodedDataBits > 0
        ? (encodedDataBits / maxDataCapacityBits) * 100
        : (payloadBytes / maxDataCapacityBytes) * 100
    ).toFixed(1)
  );

  // 4. Contrast & Scannability Verification
  const contrast = calculateContrast(darkColor, lightColor);

  // 5. Generate Vector SVG & PNG Data URL
  const svgMarkup = await QRCode.toString(text, {
    type: 'svg',
    margin,
    width: size,
    errorCorrectionLevel,
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });

  const dataUrl = await QRCode.toDataURL(text, {
    margin,
    width: size,
    errorCorrectionLevel,
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });

  // 6. Generate scan-ready UTF-8 ASCII art
  const asciiArt = generateAsciiArt(qr.modules, matrixSize, margin);

  const executionTimeMs = parseFloat((performance.now() - startTime).toFixed(2));

  const maskPattern = typeof qr.maskPattern === 'number' ? qr.maskPattern : 0;
  const maskCondition = MASK_CONDITIONS[maskPattern] || 'Unknown Mask Formula';

  const data: QRCodeGeneratorData = {
    text,
    version,
    matrixSize,
    errorCorrectionLevel,
    errorCorrectionPercent: EC_PERCENTS[errorCorrectionLevel],
    maskPattern,
    maskCondition,
    totalModules,
    darkModules,
    lightModules,
    darkModuleRatio,
    payloadBytes,
    maxDataCapacityBytes,
    capacityUtilizationPct,
    functionalPatterns: {
      finderModules,
      timingModules,
      alignmentModules,
      formatModules,
      versionModules,
      dataAndEccModules,
    },
    contrast,
    svgMarkup,
    dataUrl,
    asciiArt,
    executionTimeMs,
  };

  // 7. Structured Plain Text Output with dynamic \n\n dividers
  const output = [
    `ISO/IEC 18004 QR CODE REPORT\n` +
      `Payload: ${text.length > 80 ? text.substring(0, 80) + '...' : text}\n` +
      `Payload Length: ${payloadBytes} bytes (${text.length} characters)\n` +
      `Error Correction: Level ${errorCorrectionLevel} (~${EC_PERCENTS[errorCorrectionLevel]}% Codeword Recovery Tolerance)\n` +
      `Execution Time: ${executionTimeMs} ms`,

    `MATRIX ARCHITECTURE & GRID ANALYTICS\n` +
      `Version: ${version} (Grid Dimension: ${matrixSize} x ${matrixSize} modules)\n` +
      `Total Grid Modules: ${totalModules.toLocaleString()}\n` +
      `Dark Modules: ${darkModules.toLocaleString()} (${darkModuleRatio}%)\n` +
      `Light Modules: ${lightModules.toLocaleString()} (${(100 - darkModuleRatio).toFixed(1)}%)\n` +
      `Applied Mask Pattern: Pattern ${maskPattern} [Condition: ${maskCondition}]\n` +
      `Alignment Patterns: ${alignmentCount} (Version ${version})`,

    `DATA CAPACITY & REED-SOLOMON CODEWORDS\n` +
      `Raw Payload Size: ${payloadBytes} bytes\n` +
      `Max Capacity (Version ${version}, Level ${errorCorrectionLevel}): ${maxDataCapacityBytes} bytes\n` +
      `Capacity Utilization: ${capacityUtilizationPct}%\n` +
      `Remaining Headroom: ${Math.max(0, maxDataCapacityBytes - payloadBytes)} bytes available\n` +
      `Data & ECC Codewords Area: ${dataAndEccModules.toLocaleString()} modules`,

    `COLOR CONTRAST & SCANNABILITY RATING\n` +
      `Foreground (Dark): ${darkColor.toUpperCase()}\n` +
      `Background (Light): ${lightColor.toUpperCase()}\n` +
      `Luminance Contrast Ratio: ${contrast.contrastRatio}:1\n` +
      `Scannability Status: ${contrast.scoreLabel}` +
      (contrast.isInverted
        ? `\nWarning: Inverted color polarity detected. Some traditional barcode/CCD scanners fail on inverted QR codes.`
        : contrast.isLow
        ? `\nWarning: Low contrast ratio (< 3.0:1) may degrade camera detection in low-light environments.`
        : ''),

    `SCAN-READY UNICODE QR MATRIX ART (UTF-8)\n` +
      `[Monospace Font Preview - Scan directly with mobile camera]\n\n` +
      asciiArt,

    `EXPORT ASSETS\n` +
      `SVG Vector Code: ${svgMarkup.length.toLocaleString()} bytes\n` +
      `PNG Data URL (${size}x${size} px): ${dataUrl.substring(0, 60)}...`,
  ].join('\n\n');

  return {
    data,
    output,
  };
}
