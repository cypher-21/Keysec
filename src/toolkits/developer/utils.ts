/**
 * Developer utility functions for minification, beautification, markdown tables,
 * JSON schema validation, regex explanation, diff viewing, and ULID generation
 */

import { ulid } from 'ulid';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

// We'll dynamically import js-beautify to avoid build issues
// import beautify from 'js-beautify';

// ==================== MINIFICATION ====================

/**
 * Minify JavaScript code (lightweight, regex-based)
 * Note: This is a simplified minifier. For production use, use Terser.
 */
export function minifyJavaScript(code: string): string {
  if (!code) return '';

  let minified = code;

  // Remove single-line comments (but preserve URLs)
  minified = minified.replace(/([^:])\/\/.*$/gm, '$1');

  // Remove multi-line comments
  minified = minified.replace(/\/\*[\s\S]*?\*\//g, '');

  // Remove unnecessary whitespace
  minified = minified.replace(/\s+/g, ' ');

  // Remove spaces around operators
  minified = minified.replace(/\s*([{}();,:<>+\-*/%=&|!])\s*/g, '$1');

  // Remove spaces after keywords
  minified = minified.replace(/\b(return|var|let|const|if|else|for|while|function)\s+/g, '$1 ');

  return minified.trim();
}

/**
 * Minify CSS code
 */
export function minifyCSS(code: string): string {
  if (!code) return '';

  let minified = code;

  // Remove comments
  minified = minified.replace(/\/\*[\s\S]*?\*\//g, '');

  // Remove unnecessary whitespace
  minified = minified.replace(/\s+/g, ' ');

  // Remove spaces around {}: ; ,
  minified = minified.replace(/\s*([{}:;,])\s*/g, '$1');

  // Convert #ffffff to #fff
  minified = minified.replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/gi, '#$1$2$3');

  // Remove last semicolon before }
  minified = minified.replace(/;}/g, '}');

  // Remove units from 0 values
  minified = minified.replace(/\b0(px|em|%|rem|vh|vw|pt)/g, '0');

  return minified.trim();
}

/**
 * Minify HTML code
 */
export function minifyHTML(code: string): string {
  if (!code) return '';

  let minified = code;

  // Remove HTML comments
  minified = minified.replace(/<!--[\s\S]*?-->/g, '');

  // Collapse whitespace between tags (but preserve content)
  minified = minified.replace(/>\s+</g, '><');

  // Remove leading/trailing whitespace
  minified = minified.replace(/^\s+|\s+$/gm, '');

  return minified.trim();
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
      case 'json':
        return beautifyLib.js(code, defaultOptions);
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

  const lines = csv.trim().split('\n');
  if (lines.length === 0) return '';

  // Parse CSV (simple implementation, doesn't handle quoted values with commas)
  const rows = lines.map(line =>
    line.split(delimiter).map(cell => cell.trim().replace(/^"|"$/g, ''))
  );

  if (rows.length === 0) return '';

  const headers = hasHeader ? rows[0] : rows[0].map((_, i) => `Column ${i + 1}`);
  const dataRows = hasHeader ? rows.slice(1) : rows;

  return arrayToMarkdownTable(
    dataRows.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i] || '']))),
    headers,
    alignment
  );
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

  const cols = headers || Object.keys(data[0]);
  const alignChar = alignment === 'center' ? ':---:' : alignment === 'right' ? '---:' : ':---';

  // Escape pipe characters in cell content
  const escape = (str: unknown): string =>
    String(str ?? '').replace(/\|/g, '\\|');

  // Header row
  let table = '| ' + cols.map(escape).join(' | ') + ' |\n';

  // Separator row
  table += '| ' + cols.map(() => alignChar).join(' | ') + ' |\n';

  // Data rows
  for (const row of data) {
    table += '| ' + cols.map(col => escape(row[col])).join(' | ') + ' |\n';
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

    const ajv = new Ajv({ allErrors: true });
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

// ==================== DIFF VIEWER ====================

interface DiffLine {
  type: 'add' | 'remove' | 'unchanged';
  lineNumber1?: number;
  lineNumber2?: number;
  content: string;
}

/**
 * Compute diff between two texts using Myers' diff algorithm (simplified)
 */
export function computeDiff(text1: string, text2: string): DiffLine[] {
  const lines1 = text1.split('\n');
  const lines2 = text2.split('\n');

  // Simple line-by-line diff (simplified Myers algorithm)
  const diff: DiffLine[] = [];
  let i = 0, j = 0;

  while (i < lines1.length || j < lines2.length) {
    if (i >= lines1.length) {
      // Remaining lines in text2 are additions
      diff.push({
        type: 'add',
        lineNumber2: j + 1,
        content: lines2[j],
      });
      j++;
    } else if (j >= lines2.length) {
      // Remaining lines in text1 are removals
      diff.push({
        type: 'remove',
        lineNumber1: i + 1,
        content: lines1[i],
      });
      i++;
    } else if (lines1[i] === lines2[j]) {
      // Lines are the same
      diff.push({
        type: 'unchanged',
        lineNumber1: i + 1,
        lineNumber2: j + 1,
        content: lines1[i],
      });
      i++;
      j++;
    } else {
      // Lines differ - look ahead to see if we can find a match
      const lookahead = 5;
      let foundMatch = false;

      // Check if next line in text2 matches current line in text1 (deletion)
      for (let k = 1; k <= lookahead && j + k < lines2.length; k++) {
        if (lines1[i] === lines2[j + k]) {
          // Mark intermediate lines as additions
          for (let l = 0; l < k; l++) {
            diff.push({
              type: 'add',
              lineNumber2: j + 1,
              content: lines2[j],
            });
            j++;
          }
          foundMatch = true;
          break;
        }
      }

      if (!foundMatch) {
        // Check if next line in text1 matches current line in text2 (insertion)
        for (let k = 1; k <= lookahead && i + k < lines1.length; k++) {
          if (lines1[i + k] === lines2[j]) {
            // Mark intermediate lines as removals
            for (let l = 0; l < k; l++) {
              diff.push({
                type: 'remove',
                lineNumber1: i + 1,
                content: lines1[i],
              });
              i++;
            }
            foundMatch = true;
            break;
          }
        }
      }

      if (!foundMatch) {
        // No match found - treat as replacement (remove + add)
        diff.push({
          type: 'remove',
          lineNumber1: i + 1,
          content: lines1[i],
        });
        diff.push({
          type: 'add',
          lineNumber2: j + 1,
          content: lines2[j],
        });
        i++;
        j++;
      }
    }
  }

  return diff;
}

/**
 * Format diff output for display
 */
export function formatDiff(
  diff: DiffLine[],
  format: 'unified' | 'side-by-side' | 'inline' = 'unified'
): string {
  if (format === 'unified') {
    return diff.map(line => {
      const prefix = line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' ';
      const lineNum = line.lineNumber1 || line.lineNumber2 || '';
      return `${prefix} ${String(lineNum).padStart(4)} | ${line.content}`;
    }).join('\n');
  } else if (format === 'side-by-side') {
    let result = '';
    for (const line of diff) {
      if (line.type === 'unchanged') {
        const num1 = String(line.lineNumber1 || '').padStart(4);
        const num2 = String(line.lineNumber2 || '').padStart(4);
        result += `${num1} | ${line.content.padEnd(40)} | ${num2} | ${line.content}\n`;
      } else if (line.type === 'remove') {
        const num1 = String(line.lineNumber1 || '').padStart(4);
        result += `${num1} | ${line.content.padEnd(40)} |  -   |\n`;
      } else {
        const num2 = String(line.lineNumber2 || '').padStart(4);
        result += ` -   | ${''.padEnd(40)} | ${num2} | ${line.content}\n`;
      }
    }
    return result;
  } else { // inline
    return diff.map(line => {
      if (line.type === 'add') {
        return `+ ${line.content} `;
      } else if (line.type === 'remove') {
        return `- ${line.content} `;
      } else {
        return `  ${line.content} `;
      }
    }).join('\n');
  }
}

/**
 * Get diff statistics
 */
export function getDiffStats(diff: DiffLine[]): {
  added: number;
  removed: number;
  unchanged: number;
  similarity: number;
} {
  const added = diff.filter(l => l.type === 'add').length;
  const removed = diff.filter(l => l.type === 'remove').length;
  const unchanged = diff.filter(l => l.type === 'unchanged').length;
  const total = added + removed + unchanged;
  const similarity = total > 0 ? (unchanged / total) * 100 : 100;

  return { added, removed, unchanged, similarity };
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
  const result: string[] = [];
  for (let i = 0; i < Math.min(count, 100); i++) {
    result.push(ulid());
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
