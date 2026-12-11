import Papa from 'papaparse';
/**
 * Developer utility functions for minification, beautification, markdown tables,
 * JSON schema validation, regex explanation, diff viewing, and ULID generation
 */

import { monotonicFactory, ulid } from 'ulid';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { ParseUtils } from '@/lib/parse';

export async function minifyJavaScript(code: string): Promise<string> {
  const { minify } = await import('terser');
  const result = await minify(code, { compress: false, mangle: false, format: { comments: 'some' } });
  return result.code ?? '';
}

export async function minifyCSS(code: string): Promise<string> {
  const { minify } = await import('csso');
  return minify(code, { restructure: false }).css;
}

export async function minifyHTML(code: string): Promise<string> {
  const { parse } = await import('parse5');
  const document = parse(code, { sourceCodeLocationInfo: true, scriptingEnabled: true });
  const comments: { startOffset: number; endOffset: number }[] = [];
  const pending: import('parse5').DefaultTreeAdapterTypes.Node[] = [document];
  while (pending.length) {
    const node = pending.pop()!;
    if ('childNodes' in node) for (const child of node.childNodes) pending.push(child);
    if ('content' in node && node.tagName === 'template') pending.push(node.content);
    if (node.nodeName !== '#comment' || !('data' in node) || /\[if\b|\[endif\]/i.test(node.data) || !node.sourceCodeLocation) continue;
    const { startOffset, endOffset } = node.sourceCodeLocation;
    // Removing a comment between text tokens can join them into an HTML entity.
    if ((startOffset === 0 || code[startOffset - 1] === '>') &&
        (endOffset === code.length || code[endOffset] === '<')) comments.push(node.sourceCodeLocation);
  }
  const parts: string[] = [];
  let offset = 0;
  for (const comment of comments.sort((a, b) => a.startOffset - b.startOffset)) {
    parts.push(code.slice(offset, comment.startOffset));
    offset = comment.endOffset;
  }
  parts.push(code.slice(offset));
  return parts.join('');
}

// ==================== BEAUTIFICATION ====================

/**
 * Beautify code using js-beautify library
 */
export async function beautifyCode(
  code: string,
  language: 'javascript' | 'html' | 'css' | 'json',
  options: {
    indentSize?: number;
    indentWithTabs?: boolean;
    maxLineLength?: number;
    preserveNewlines?: boolean;
  } = {}
): Promise<string> {
  try {
    // Dynamic import
    const beautifyLib = await import('js-beautify');

    const defaultOptions = {
      indent_size: options.indentSize || 2,
      indent_with_tabs: options.indentWithTabs || false,
      max_preserve_newlines: options.preserveNewlines ? 2 : 0,
      wrap_line_length: options.maxLineLength || 0,
    };

    switch (language) {
      case 'javascript':
        return beautifyLib.js(code, defaultOptions);
      case 'json':
        return options.indentWithTabs
          ? ParseUtils.formatJson(code, 1).replace(/^ +/gm, spaces => '\t'.repeat(spaces.length))
          : ParseUtils.formatJson(code, options.indentSize ?? 2);
      case 'html':
        return beautifyLib.html(code, defaultOptions);
      case 'css':
        return beautifyLib.css(code, defaultOptions);
      default:
        return code;
    }
  } catch (error) {
    throw new Error(`Beautification failed: ${(error as Error).message}`);
  }
}

// ==================== MARKDOWN TABLE GENERATOR ====================

/**
 * Convert CSV to Markdown table
 */
export function csvToMarkdownTable(
  csv: string,
  options: {
    hasHeader?: boolean;
    delimiter?: string;
    alignment?: 'left' | 'center' | 'right';
  } = {}
): string {
  const { hasHeader = true, delimiter = ',', alignment = 'left' } = options;

  const parsed = Papa.parse<string[]>(csv, { delimiter, skipEmptyLines: 'greedy' });
  if (parsed.errors.length) throw new Error(`Invalid CSV: ${parsed.errors[0].message}`);
  const rows = parsed.data;

  if (rows.length === 0) return '';

  const headers = hasHeader ? rows[0] : rows[0].map((_, i) => `Column ${i + 1}`);
  const dataRows = hasHeader ? rows.slice(1) : rows;

  if (dataRows.some(row => row.length !== headers.length)) throw new Error('CSV rows must have the same number of columns');
  return renderMarkdownTable(headers, dataRows, alignment);
}

/**
 * Convert array of objects to Markdown table
 */
export function arrayToMarkdownTable(
  data: Record<string, unknown>[],
  headers?: string[],
  alignment: 'left' | 'center' | 'right' = 'left'
): string {
  if (!data || data.length === 0) return '';

  if (data.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Expected a JSON array of objects');
  }
  const cols = headers ?? [...new Set(data.flatMap(Object.keys))];
  if (cols.length === 0) return '';
  return renderMarkdownTable(cols, data.map(row => cols.map(col => Object.hasOwn(row, col) ? row[col] : '')), alignment);
}

function renderMarkdownTable(cols: string[], data: unknown[][], alignment: 'left' | 'center' | 'right'): string {
  const alignChar = alignment === 'center' ? ':---:' : alignment === 'right' ? '---:' : ':---';

  // Escape pipe characters in cell content
  const escape = (str: unknown): string =>
    (str && typeof str === 'object' ? JSON.stringify(str) : String(str ?? '')).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

  // Header row
  let table = '| ' + cols.map(escape).join(' | ') + ' |\n';

  // Separator row
  table += '| ' + cols.map(() => alignChar).join(' | ') + ' |\n';

  // Data rows
  for (const row of data) {
    table += '| ' + row.map(escape).join(' | ') + ' |\n';
  }

  return table;
}

// ==================== JSON SCHEMA VALIDATION ====================

/**
 * Validate JSON against JSON Schema using AJV
 */
export function validateJSONSchema(
  dataStr: string,
  schemaStr: string
): {
  valid: boolean;
  errors?: Array<{
    path: string;
    message: string;
    keyword: string;
  }>;
} {
  try {
    const data = JSON.parse(dataStr);
    const schema = JSON.parse(schemaStr);

    const ajv = new Ajv({ allErrors: true, ownProperties: true });
    addFormats(ajv);

    const validate = ajv.compile(schema);
    const valid = validate(data);

    if (!valid && validate.errors) {
      return {
        valid: false,
        errors: validate.errors.map(err => ({
          path: err.instancePath || '(root)',
          message: err.message || 'Validation error',
          keyword: err.keyword,
        })),
      };
    }

    return { valid: true };
  } catch (error) {
    throw new Error(`Validation error: ${(error as Error).message}`);
  }
}

// ==================== REGEX EXPLAINER ====================

/**
 * Explain a regex pattern in human-readable language
 */
export function explainRegex(pattern: string, flags?: string): string {
  let explanation = 'Regular Expression Explanation:\n\n';

  // Explain flags
  if (flags) {
    explanation += 'Flags:\n';
    if (flags.includes('g')) explanation += '  • g - Global (find all matches)\n';
    if (flags.includes('i')) explanation += '  • i - Case-insensitive\n';
    if (flags.includes('m')) explanation += '  • m - Multiline (^ and $ match line breaks)\n';
    if (flags.includes('s')) explanation += '  • s - Dot matches newlines\n';
    if (flags.includes('u')) explanation += '  • u - Unicode mode\n';
    if (flags.includes('y')) explanation += '  • y - Sticky (match from lastIndex)\n';
    explanation += '\n';
  }

  explanation += 'Pattern Breakdown:\n';

  let i = 0;
  const chars = pattern.split('');

  while (i < chars.length) {
    const char = chars[i];

    // Anchors
    if (char === '^') {
      explanation += '  • ^ - Start of string/line\n';
      i++;
    }
    else if (char === '$') {
      explanation += '  • $ - End of string/line\n';
      i++;
    }
    // Word boundary
    else if (char === '\\' && chars[i + 1] === 'b') {
      explanation += '  • \\b - Word boundary\n';
      i += 2;
    }
    else if (char === '\\' && chars[i + 1] === 'B') {
      explanation += '  • \\B - Not a word boundary\n';
      i += 2;
    }
    // Character classes
    else if (char === '\\' && chars[i + 1] === 'd') {
      explanation += '  • \\d - Any digit (0-9)\n';
      i += 2;
    }
    else if (char === '\\' && chars[i + 1] === 'D') {
      explanation += '  • \\D - Any non-digit\n';
      i += 2;
    }
    else if (char === '\\' && chars[i + 1] === 'w') {
      explanation += '  • \\w - Any word character (a-z, A-Z, 0-9, _)\n';
      i += 2;
    }
    else if (char === '\\' && chars[i + 1] === 'W') {
      explanation += '  • \\W - Any non-word character\n';
      i += 2;
    }
    else if (char === '\\' && chars[i + 1] === 's') {
      explanation += '  • \\s - Any whitespace\n';
      i += 2;
    }
    else if (char === '\\' && chars[i + 1] === 'S') {
      explanation += '  • \\S - Any non-whitespace\n';
      i += 2;
    }
    // Quantifiers
    else if (char === '*') {
      explanation += '  • * - Match 0 or more times\n';
      i++;
    }
    else if (char === '+') {
      explanation += '  • + - Match 1 or more times\n';
      i++;
    }
    else if (char === '?') {
      explanation += '  • ? - Match 0 or 1 time (optional)\n';
      i++;
    }
    // Numeric quantifiers
    else if (char === '{') {
      let quantifier = '{';
      i++;
      while (i < chars.length && chars[i] !== '}') {
        quantifier += chars[i];
        i++;
      }
      quantifier += '}';
      i++;
      explanation += `  • ${quantifier} - Match exact count or range\n`;
    }
    // Character sets
    else if (char === '[') {
      let charSet = '[';
      i++;
      while (i < chars.length && chars[i] !== ']') {
        charSet += chars[i];
        i++;
      }
      charSet += ']';
      i++;
      explanation += `  • ${charSet} - Match any character in set\n`;
    }
    // Groups
    else if (char === '(') {
      if (chars[i + 1] === '?') {
        if (chars[i + 2] === ':') {
          explanation += '  • (?:...) - Non-capturing group\n';
        } else if (chars[i + 2] === '=') {
          explanation += '  • (?=...) - Positive lookahead\n';
        } else if (chars[i + 2] === '!') {
          explanation += '  • (?!...) - Negative lookahead\n';
        } else if (chars[i + 2] === '<' && chars[i + 3] === '=') {
          explanation += '  • (?<=...) - Positive lookbehind\n';
        } else if (chars[i + 2] === '<' && chars[i + 3] === '!') {
          explanation += '  • (?<!...) - Negative lookbehind\n';
        }
      } else {
        explanation += '  • (...) - Capturing group\n';
      }
      // Skip to end of group (simplified)
      let depth = 1;
      i++;
      while (i < chars.length && depth > 0) {
        if (chars[i] === '(' && chars[i - 1] !== '\\') depth++;
        if (chars[i] === ')' && chars[i - 1] !== '\\') depth--;
        i++;
      }
    }
    // Alternation
    else if (char === '|') {
      explanation += '  • | - Alternation (OR)\n';
      i++;
    }
    // Dot
    else if (char === '.') {
      explanation += '  • . - Match any character (except newline)\n';
      i++;
    }
    // Escaped special characters
    else if (char === '\\' && i + 1 < chars.length) {
      explanation += `  • \\${chars[i + 1]} - Literal '${chars[i + 1]}'\n`;
      i += 2;
    }
    // Literal character
    else {
      if (i + 1 < chars.length && ['.', '*', '+', '?', '{', '[', '(', '|', '^', '$'].includes(chars[i])) {
        // Skip already handled
        i++;
      } else {
        // Group consecutive literals
        let literal = char;
        i++;
        while (i < chars.length && !['.', '*', '+', '?', '{', '[', '(', '|', '^', '$', '\\', ')'].includes(chars[i])) {
          literal += chars[i];
          i++;
        }
        if (literal.length > 0) {
          explanation += `  • "${literal}" - Match literal text\n`;
        }
      }
    }
  }

  return explanation;
}




// ==================== ULID GENERATOR ====================

/**
 * Generate ULID (Universally Unique Lexicographically Sortable Identifier)
 */
export function generateULID(): string {
  return ulid();
}

/**
 * Generate multiple ULIDs
 */
export function generateULIDs(count: number): string[] {
  const next = monotonicFactory();
  const result: string[] = [];
  for (let i = 0; i < Math.min(count, 100); i++) {
    result.push(next());
  }
  return result;
}

/**
 * Extract timestamp from ULID
 */
export function extractULIDTimestamp(ulidStr: string): {
  timestamp: number;
  date: string;
} {
  // ULID first 10 characters encode timestamp
  const timestampPart = ulidStr.substring(0, 10);

  // Decode from Crockford Base32
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let timestamp = 0;

  for (const char of timestampPart) {
    timestamp = timestamp * 32 + alphabet.indexOf(char);
  }

  return {
    timestamp,
    date: new Date(timestamp).toISOString(),
  };
}

/**
 * Validate a payment-card number with the Luhn checksum (format check only;
 * never an authorization or network check).
 */
export function validateLuhn(input: string): { valid: boolean; brand: string; reason?: string } {
  const digits = input.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(digits)) return { valid: false, brand: 'Unknown', reason: 'Card number must contain digits only (spaces and dashes allowed)' };
  if (digits.length < 12 || digits.length > 19) return { valid: false, brand: 'Unknown', reason: 'Card number must be 12 to 19 digits' };
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  const brand = /^4/.test(digits) ? 'Visa'
    : /^5[1-5]/.test(digits) || /^2[2-7]/.test(digits) ? 'Mastercard'
    : /^3[47]/.test(digits) ? 'American Express'
    : /^(6011|65|64[4-9])/.test(digits) ? 'Discover'
    : 'Unknown';
  return sum % 10 === 0
    ? { valid: true, brand }
    : { valid: false, brand, reason: 'Luhn checksum failed' };
}

const IBAN_LENGTHS: Record<string, number> = {
  AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BY: 28, BE: 16, BA: 20, BR: 29, BG: 22,
  CR: 22, HR: 21, CY: 28, CZ: 24, DK: 18, DO: 28, EG: 29, EE: 20, FO: 18, FI: 18,
  FR: 27, GE: 22, DE: 22, GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26, IQ: 23,
  IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20, XK: 20, KW: 30, LV: 21, LB: 28, LY: 25,
  LI: 21, LT: 20, LU: 20, MT: 31, MR: 27, MU: 30, MD: 24, MC: 27, ME: 22, NL: 18,
  MK: 19, NO: 15, PK: 24, PS: 29, PL: 28, PT: 25, QA: 29, RO: 24, LC: 32, SM: 27,
  ST: 25, SA: 24, RS: 22, SK: 29, SI: 19, ES: 24, SE: 24, CH: 21, TL: 23, TN: 24,
  TR: 26, UA: 29, AE: 23, GB: 22, VG: 24
};

/**
 * Validate an IBAN structure and MOD-97 checksum (format check only;
 * it does not prove the account exists).
 */
export function validateIban(input: string): { valid: boolean; country: string; expectedLength?: number; reason?: string } {
  const compact = input.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(compact)) {
    return { valid: false, country: compact.slice(0, 2) || 'Unknown', reason: 'IBAN must start with a 2-letter country code and 2 check digits, followed by alphanumeric characters' };
  }
  const country = compact.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[country];
  if (expectedLength !== undefined && compact.length !== expectedLength) {
    return { valid: false, country, expectedLength, reason: `IBANs for ${country} must be ${expectedLength} characters` };
  }
  if (compact.length < 15 || compact.length > 34) {
    return { valid: false, country, expectedLength, reason: 'IBAN length must be between 15 and 34 characters' };
  }
  const rearranged = compact.slice(4) + compact.slice(0, 4);
  let numeric = '';
  for (const ch of rearranged) numeric += ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
  const remainder = BigInt(numeric) % 97n;
  return remainder === 1n
    ? { valid: true, country, expectedLength }
    : { valid: false, country, expectedLength, reason: 'MOD-97 checksum failed' };
}

function utcMs(year: number, month1: number, day: number, hour: number, minute: number, second: number, ms: number): number {
  if (hour > 23 || minute > 59 || second > 59) throw new Error('Invalid time of day');
  const date = new Date(Date.UTC(year, month1 - 1, day, hour, minute, second, ms));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month1 - 1 || date.getUTCDate() !== day) {
    throw new Error('Invalid calendar date');
  }
  return date.getTime();
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
};

/**
 * Parse a human date/time string in a supported log/RFC format (interpreted as UTC)
 * into epoch values. Slash dates: a component over 12 decides day/month order;
 * otherwise MM/DD is assumed and reported in the matched format name.
 */
export function parseDateTime(input: string): { format: string; epochSeconds: number; epochMs: number; iso: string; rfc2822: string } {
  const text = input.trim();
  const finish = (format: string, ms: number) => {
    const date = new Date(ms);
    return { format, epochSeconds: Math.floor(ms / 1000), epochMs: ms, iso: date.toISOString(), rfc2822: date.toUTCString() };
  };

  let match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?\s*(Z|[+-]\d{2}:?\d{2})?)?$/.exec(text);
  if (match) {
    const [, y, mo, d, h = '0', mi = '0', s = '0', frac = '', zone] = match;
    let ms = utcMs(Number(y), Number(mo), Number(d), Number(h), Number(mi), Number(s), Number((frac + '000').slice(0, 3) || 0));
    if (zone && zone !== 'Z') {
      const sign = zone.startsWith('-') ? -1 : 1;
      const digits = zone.slice(1).replace(':', '');
      const offsetHour = Number(digits.slice(0, 2));
      const offsetMinute = Number(digits.slice(2));
      if (offsetHour > 23 || offsetMinute > 59) throw new Error('Invalid UTC offset');
      ms -= sign * (offsetHour * 60 + offsetMinute) * 60000;
    }
    return finish('ISO 8601', ms);
  }

  match = /^(\d{1,2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})$/.exec(text);
  if (match) {
    const month = MONTHS[match[2].toLowerCase()];
    if (!month) throw new Error(`Unknown month name: ${match[2]}`);
    return finish('dd/MMM/yyyy:HH:mm:ss (log format)', utcMs(Number(match[3]), month, Number(match[1]), Number(match[4]), Number(match[5]), Number(match[6]), 0));
  }

  match = /^(\d{4})-(\d{1,2})-(\d{1,2})[ ](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(text);
  if (match) {
    return finish('yyyy-MM-dd HH:mm:ss', utcMs(Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] ?? 0), 0));
  }

  match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(text);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    const dayFirst = a > 12;
    const month = dayFirst ? b : a;
    const day = dayFirst ? a : b;
    return finish(dayFirst ? 'DD/MM/YYYY' : 'MM/DD/YYYY', utcMs(Number(match[3]), month, day, Number(match[4] ?? 0), Number(match[5] ?? 0), Number(match[6] ?? 0), 0));
  }

  const parsed = /^[A-Z][a-z]{2}, \d{1,2} [A-Z][a-z]{2} \d{4} /.test(text) ? Date.parse(text) : NaN;
  if (!Number.isNaN(parsed)) return finish('RFC 2822', parsed);

  throw new Error('Unsupported date/time format. Try ISO 8601, RFC 2822, dd/MMM/yyyy:HH:mm:ss, yyyy-MM-dd HH:mm:ss, or MM/DD/YYYY.');
}
