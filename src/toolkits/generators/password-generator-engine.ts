/**
 * Password Generator Engine & Cryptographic Inspector
 * Client-side only, high-entropy CSPRNG generation with unbiased rejection sampling.
 * Strictly ZERO emojis.
 */

export interface PasswordGeneratorOptions {
  length?: number;
  count?: number;
  lowercase?: boolean;
  uppercase?: boolean;
  numbers?: boolean;
  symbols?: boolean;
  excludeAmbiguous?: boolean;
}

export interface PasswordCharToken {
  char: string;
  type: 'lowercase' | 'uppercase' | 'number' | 'symbol' | 'other';
}

export interface PasswordComposition {
  lowercaseCount: number;
  lowercasePercent: number;
  uppercaseCount: number;
  uppercasePercent: number;
  numbersCount: number;
  numbersPercent: number;
  symbolsCount: number;
  symbolsPercent: number;
  uniqueCharsCount: number;
  uniqueRatio: number;
}

export interface CrackTimeBenchmark {
  tier: string;
  hashRate: string;
  timeString: string;
  seconds: number;
  isVulnerable: boolean;
}

export interface SecurityCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface SinglePasswordData {
  password: string;
  tokens: PasswordCharToken[];
  length: number;
  poolSize: number;
  poolEntropyBits: number;
  shannonEntropyPerChar: number;
  shannonEntropyTotal: number;
  strengthGrade: 'Weak' | 'Moderate' | 'Strong' | 'Very Strong' | 'Fortress';
  composition: PasswordComposition;
  crackTimes: CrackTimeBenchmark[];
  securityChecks: SecurityCheckItem[];
}

export interface PasswordGeneratorData {
  primary: SinglePasswordData;
  passwords: string[];
  totalCount: number;
  options: {
    length: number;
    count: number;
    lowercase: boolean;
    uppercase: boolean;
    numbers: boolean;
    symbols: boolean;
    excludeAmbiguous: boolean;
  };
}

export interface PasswordGeneratorResult {
  output: string;
  data: PasswordGeneratorData;
}

// Character sets
const CHARSETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  lowercaseNoAmbiguous: 'abcdefghjkmnpqrstuvwxyz', // excludes i, l
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  uppercaseNoAmbiguous: 'ABCDEFGHJKLMNPQRSTUVWXYZ', // excludes I, O
  numbers: '0123456789',
  numbersNoAmbiguous: '23456789', // excludes 0, 1
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
  symbolsNoAmbiguous: '!@#$%^&*-_+=?',
};

/**
 * Unbiased CSPRNG random integer generator in [0, max)
 * Uses rejection sampling to eliminate modulo bias.
 */
function getSecureRandomInt(max: number): number {
  if (max <= 0) return 0;
  if (max === 1) return 0;

  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let val: number;
  do {
    crypto.getRandomValues(buffer);
    val = buffer[0];
  } while (val >= limit);

  return val % max;
}

/**
 * Categorize a character into its token type
 */
function categorizeChar(char: string): PasswordCharToken['type'] {
  if (/[a-z]/.test(char)) return 'lowercase';
  if (/[A-Z]/.test(char)) return 'uppercase';
  if (/[0-9]/.test(char)) return 'number';
  if (/[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(char)) return 'symbol';
  return 'other';
}

/**
 * Format crack duration in human-readable terms
 */
function formatCrackTime(seconds: number): string {
  if (seconds < 1) return 'Instant (< 1s)';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 86400 * 365) return `${Math.round(seconds / 86400)} days`;
  const years = seconds / (86400 * 365);
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1e6) return `${Math.round(years / 1000)}k years`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)}M years`;
  if (years < 1e12) return `${(years / 1e9).toFixed(1)}B years`;
  return '> 1,000B years';
}

/**
 * Analyze a generated password's cryptographic attributes
 */
export function analyzeSinglePassword(password: string, poolSize: number, excludeAmbiguous: boolean): SinglePasswordData {
  const len = password.length;
  const tokens: PasswordCharToken[] = [];
  const charFreq: Record<string, number> = {};

  let lower = 0;
  let upper = 0;
  let nums = 0;
  let syms = 0;

  for (let i = 0; i < len; i++) {
    const ch = password[i];
    const type = categorizeChar(ch);
    tokens.push({ char: ch, type });

    charFreq[ch] = (charFreq[ch] || 0) + 1;

    if (type === 'lowercase') lower++;
    else if (type === 'uppercase') upper++;
    else if (type === 'number') nums++;
    else if (type === 'symbol') syms++;
  }

  const uniqueCharsCount = Object.keys(charFreq).length;
  const uniqueRatio = len > 0 ? uniqueCharsCount / len : 0;

  // Composition
  const composition: PasswordComposition = {
    lowercaseCount: lower,
    lowercasePercent: len > 0 ? Math.round((lower / len) * 100) : 0,
    uppercaseCount: upper,
    uppercasePercent: len > 0 ? Math.round((upper / len) * 100) : 0,
    numbersCount: nums,
    numbersPercent: len > 0 ? Math.round((nums / len) * 100) : 0,
    symbolsCount: syms,
    symbolsPercent: len > 0 ? Math.round((syms / len) * 100) : 0,
    uniqueCharsCount,
    uniqueRatio: Math.round(uniqueRatio * 100) / 100,
  };

  // Theoretical pool entropy: E = L * log2(R)
  const safePool = Math.max(poolSize, 1);
  const poolEntropyBits = Math.round(len * Math.log2(safePool) * 10) / 10;

  // Observed Shannon character entropy
  let shannonPerChar = 0;
  if (len > 0) {
    for (const ch in charFreq) {
      const p = charFreq[ch] / len;
      shannonPerChar -= p * Math.log2(p);
    }
  }
  const shannonEntropyPerChar = Math.round(shannonPerChar * 100) / 100;
  const shannonEntropyTotal = Math.round(len * shannonPerChar * 10) / 10;

  // Strength tier classification
  let strengthGrade: SinglePasswordData['strengthGrade'] = 'Weak';
  if (poolEntropyBits >= 128) strengthGrade = 'Fortress';
  else if (poolEntropyBits >= 80) strengthGrade = 'Very Strong';
  else if (poolEntropyBits >= 64) strengthGrade = 'Strong';
  else if (poolEntropyBits >= 40) strengthGrade = 'Moderate';
  else strengthGrade = 'Weak';

  // Hardware crack time estimates: 2^(entropy - 1) / rate
  const log2Guesses = Math.max(0, poolEntropyBits - 1);
  const calcTime = (hashRate: number): { timeString: string; seconds: number } => {
    const log2Rate = Math.log2(hashRate);
    const exponent = log2Guesses - log2Rate;
    if (exponent > 100) return { timeString: '> 1,000B years', seconds: Infinity };
    if (exponent <= 0) return { timeString: 'Instant (< 1s)', seconds: 0.1 };
    const seconds = Math.pow(2, exponent);
    return { timeString: formatCrackTime(seconds), seconds };
  };

  const onlineCrack = calcTime(100);
  const cpuCrack = calcTime(1e7);
  const gpuCrack = calcTime(1e11);
  const supercomputerCrack = calcTime(1e13);

  const crackTimes: CrackTimeBenchmark[] = [
    { tier: 'Online Throttled', hashRate: '100 guesses/sec', timeString: onlineCrack.timeString, seconds: onlineCrack.seconds, isVulnerable: onlineCrack.seconds < 86400 },
    { tier: 'Fast CPU Hash', hashRate: '10M guesses/sec', timeString: cpuCrack.timeString, seconds: cpuCrack.seconds, isVulnerable: cpuCrack.seconds < 86400 * 30 },
    { tier: 'Multi-GPU Rig (RTX 4090)', hashRate: '100B guesses/sec', timeString: gpuCrack.timeString, seconds: gpuCrack.seconds, isVulnerable: gpuCrack.seconds < 86400 * 365 },
    { tier: 'Supercomputer Cluster', hashRate: '10T guesses/sec', timeString: supercomputerCrack.timeString, seconds: supercomputerCrack.seconds, isVulnerable: supercomputerCrack.seconds < 86400 * 365 * 10 },
  ];

  // Security checks
  const securityChecks: SecurityCheckItem[] = [
    {
      id: 'length',
      label: 'Length Requirement (12+ characters)',
      passed: len >= 12,
      detail: `${len} characters (minimum 12 recommended)`,
    },
    {
      id: 'diversity',
      label: 'Character Diversity (3+ classes)',
      passed: [lower > 0, upper > 0, nums > 0, syms > 0].filter(Boolean).length >= 3,
      detail: `${[lower > 0 ? 'lowercase' : '', upper > 0 ? 'uppercase' : '', nums > 0 ? 'digits' : '', syms > 0 ? 'symbols' : ''].filter(Boolean).join(', ')} active`,
    },
    {
      id: 'entropy',
      label: 'Cryptographic Entropy (64+ bits)',
      passed: poolEntropyBits >= 64,
      detail: `${poolEntropyBits} bits (NIST SP 800-63B baseline: 64 bits)`,
    },
    {
      id: 'ambiguity',
      label: 'Ambiguous Character Exclusion',
      passed: excludeAmbiguous ? !/[0O1lI]/.test(password) : true,
      detail: excludeAmbiguous ? 'Excluded confusing glyphs (0, O, 1, l, I)' : 'Standard character set',
    },
  ];

  return {
    password,
    tokens,
    length: len,
    poolSize,
    poolEntropyBits,
    shannonEntropyPerChar,
    shannonEntropyTotal,
    strengthGrade,
    composition,
    crackTimes,
    securityChecks,
  };
}

/**
 * Generate a single password with guaranteed character set inclusion and Fisher-Yates shuffle
 */
function generateSingleString(options: {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  enabledPools: string[];
  combinedPool: string;
}): string {
  const { length, enabledPools, combinedPool } = options;
  const chars: string[] = [];

  // Guarantee at least one character from each enabled pool
  for (const pool of enabledPools) {
    if (chars.length < length) {
      const idx = getSecureRandomInt(pool.length);
      chars.push(pool[idx]);
    }
  }

  // Fill remainder from combined pool
  while (chars.length < length) {
    const idx = getSecureRandomInt(combinedPool.length);
    chars.push(combinedPool[idx]);
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const temp = chars[i];
    chars[i] = chars[j];
    chars[j] = temp;
  }

  return chars.join('');
}

/**
 * Main execution engine for Password Generator
 */
export function generatePasswordWithAnalysis(rawOptions: PasswordGeneratorOptions): PasswordGeneratorResult {
  const length = Math.max(4, Math.min(128, Math.round(Number(rawOptions.length) || 16)));
  const count = Math.max(1, Math.min(50, Math.round(Number(rawOptions.count) || 1)));
  const lowercase = rawOptions.lowercase !== false;
  const uppercase = rawOptions.uppercase !== false;
  const numbers = rawOptions.numbers !== false;
  const symbols = rawOptions.symbols !== false;
  const excludeAmbiguous = rawOptions.excludeAmbiguous === true;

  const enabledPools: string[] = [];

  if (lowercase) {
    enabledPools.push(excludeAmbiguous ? CHARSETS.lowercaseNoAmbiguous : CHARSETS.lowercase);
  }
  if (uppercase) {
    enabledPools.push(excludeAmbiguous ? CHARSETS.uppercaseNoAmbiguous : CHARSETS.uppercase);
  }
  if (numbers) {
    enabledPools.push(excludeAmbiguous ? CHARSETS.numbersNoAmbiguous : CHARSETS.numbers);
  }
  if (symbols) {
    enabledPools.push(excludeAmbiguous ? CHARSETS.symbolsNoAmbiguous : CHARSETS.symbols);
  }

  if (enabledPools.length === 0) {
    throw new Error('At least one character type (lowercase, uppercase, numbers, or symbols) must be selected');
  }

  const combinedPool = enabledPools.join('');
  const poolSize = combinedPool.length;

  const passwords: string[] = [];
  for (let i = 0; i < count; i++) {
    passwords.push(
      generateSingleString({
        length,
        lowercase,
        uppercase,
        numbers,
        symbols,
        excludeAmbiguous,
        enabledPools,
        combinedPool,
      })
    );
  }

  const primaryAnalysis = analyzeSinglePassword(passwords[0], poolSize, excludeAmbiguous);

  const data: PasswordGeneratorData = {
    primary: primaryAnalysis,
    passwords,
    totalCount: count,
    options: {
      length,
      count,
      lowercase,
      uppercase,
      numbers,
      symbols,
      excludeAmbiguous,
    },
  };

  // Generate plain-text output with dynamic \n\n dividers (STRICTLY ZERO EMOJIS)
  const sections: string[] = [];

  if (count === 1) {
    sections.push(`GENERATED PASSWORD\n  ${primaryAnalysis.password}`);

    sections.push(
      `METRICS SUMMARY\n` +
      `  Length:             ${primaryAnalysis.length} characters\n` +
      `  Character Pool:     ${primaryAnalysis.poolSize} characters\n` +
      `  Theoretical Pool:   ${primaryAnalysis.poolEntropyBits} bits\n` +
      `  Shannon Entropy:    ${primaryAnalysis.shannonEntropyTotal} bits (${primaryAnalysis.shannonEntropyPerChar} bits/char)\n` +
      `  Strength Grade:     ${primaryAnalysis.strengthGrade}`
    );

    sections.push(
      `CHARACTER COMPOSITION\n` +
      `  Lowercase (a-z):    ${primaryAnalysis.composition.lowercaseCount} (${primaryAnalysis.composition.lowercasePercent}%)\n` +
      `  Uppercase (A-Z):    ${primaryAnalysis.composition.uppercaseCount} (${primaryAnalysis.composition.uppercasePercent}%)\n` +
      `  Numbers (0-9):      ${primaryAnalysis.composition.numbersCount} (${primaryAnalysis.composition.numbersPercent}%)\n` +
      `  Symbols:            ${primaryAnalysis.composition.symbolsCount} (${primaryAnalysis.composition.symbolsPercent}%)\n` +
      `  Unique Characters:  ${primaryAnalysis.composition.uniqueCharsCount}/${primaryAnalysis.length} (${Math.round(primaryAnalysis.composition.uniqueRatio * 100)}%)`
    );

    const crackLines = primaryAnalysis.crackTimes
      .map(c => `  ${(c.tier + ':').padEnd(26)} ${c.timeString.padEnd(20)} (${c.hashRate})`)
      .join('\n');
    sections.push(`ESTIMATED CRACK TIMES\n${crackLines}`);

    const checkLines = primaryAnalysis.securityChecks
      .map(c => `  [${c.passed ? 'PASS' : 'FAIL'}] ${c.label}: ${c.detail}`)
      .join('\n');
    sections.push(`SECURITY AUDIT CRITERIA\n${checkLines}`);
  } else {
    sections.push(
      `GENERATED PASSWORDS (${count} BATCH)\n` +
      passwords.map((p, idx) => `  ${String(idx + 1).padStart(2, ' ')}. ${p}`).join('\n')
    );

    sections.push(
      `BATCH METRICS\n` +
      `  Quantity:           ${count} passwords\n` +
      `  Length per Item:    ${primaryAnalysis.length} characters\n` +
      `  Character Pool:     ${primaryAnalysis.poolSize} characters\n` +
      `  Entropy per Item:   ${primaryAnalysis.poolEntropyBits} bits\n` +
      `  Strength Rating:    ${primaryAnalysis.strengthGrade}`
    );

    sections.push(
      `PRIMARY SPECIMEN BREAKDOWN\n` +
      `  Specimen:           ${primaryAnalysis.password}\n` +
      `  Lowercase:          ${primaryAnalysis.composition.lowercaseCount} (${primaryAnalysis.composition.lowercasePercent}%)\n` +
      `  Uppercase:          ${primaryAnalysis.composition.uppercaseCount} (${primaryAnalysis.composition.uppercasePercent}%)\n` +
      `  Numbers:            ${primaryAnalysis.composition.numbersCount} (${primaryAnalysis.composition.numbersPercent}%)\n` +
      `  Symbols:            ${primaryAnalysis.composition.symbolsCount} (${primaryAnalysis.composition.symbolsPercent}%)`
    );

    const crackLines = primaryAnalysis.crackTimes
      .map(c => `  ${(c.tier + ':').padEnd(26)} ${c.timeString.padEnd(20)} (${c.hashRate})`)
      .join('\n');
    sections.push(`ESTIMATED CRACK TIMES\n${crackLines}`);
  }

  const output = sections.join('\n\n');

  return {
    output,
    data,
  };
}
