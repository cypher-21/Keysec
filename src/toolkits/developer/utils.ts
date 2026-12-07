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
