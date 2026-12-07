/**
 * String utility functions for text manipulation
 * All operations are client-side only
 */

const graphemeSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : undefined;
export function graphemes(text: string): string[] {
  return graphemeSegmenter ? Array.from(graphemeSegmenter.segment(text), item => item.segment) : [...text];
}

export function splitLines(text: string) {
  const delimiter = text.match(/\r\n|\n|\r/)?.[0] ?? '\n';
  const lines = text.split(/\r\n|\n|\r/);
  const terminated = /[\r\n]$/.test(text);
  if (terminated) lines.pop();
  return {
    lines,
    join: (output: string[]) => output.length ? output.join(delimiter) + (terminated ? delimiter : '') : '',
  };
}

export function editDistance(left: ArrayLike<string>, right: ArrayLike<string>): number {
  const [wide, short] = left.length >= right.length ? [left, right] : [right, left];
  if (!short.length) return wide.length;
  const row = Uint32Array.from({ length: short.length + 1 }, (_, index) => index);
  for (let i = 1; i <= wide.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= short.length; j++) {
      const previous = row[j];
      row[j] = Math.min(previous + 1, row[j - 1] + 1, diagonal + Number(wide[i - 1] !== short[j - 1]));
      diagonal = previous;
    }
  }
  return row[short.length];
}

export class StringUtils {
  /**
   * Convert string to camelCase
   */
  static toCamelCase(input: string): string {
    return input
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (letter, index) => {
        return index === 0 ? letter.toLowerCase() : letter.toUpperCase();
      })
      .replace(/\s+/g, '')
      .replace(/[-_]/g, '');
  }

  /**
   * Convert string to PascalCase
   */
  static toPascalCase(input: string): string {
    return input
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (letter) => letter.toUpperCase())
      .replace(/\s+/g, '')
      .replace(/[-_]/g, '');
  }

  /**
   * Convert string to snake_case
   */
  static toSnakeCase(input: string): string {
    return input
      .replace(/([A-Z])/g, '_$1')
      .replace(/\s+/g, '_')
      .replace(/-/g, '_')
      .replace(/__+/g, '_')
      .toLowerCase()
      .replace(/^_/, '');
  }

  /**
   * Convert string to kebab-case
   */
  static toKebabCase(input: string): string {
    return input
      .replace(/([A-Z])/g, '-$1')
      .replace(/\s+/g, '-')
      .replace(/_/g, '-')
      .replace(/--+/g, '-')
      .toLowerCase()
      .replace(/^-/, '');
  }

  /**
   * Convert string to CONSTANT_CASE
   */
  static toConstantCase(input: string): string {
    return input
      .replace(/([A-Z])/g, '_$1')
      .replace(/\s+/g, '_')
      .replace(/-/g, '_')
      .replace(/__+/g, '_')
      .toUpperCase()
      .replace(/^_/, '');
  }

  /**
   * Convert string to Title Case
   */
  static toTitleCase(input: string): string {
    const minorWords = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'by', 'in', 'of']);

    return input
      .toLowerCase()
      .split(' ')
      .map((word, index) => {
        if (index === 0 || !minorWords.has(word)) {
          return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return word;
      })
      .join(' ');
  }

  /**
   * Convert string to Sentence case
   */
  static toSentenceCase(input: string): string {
    return input
      .toLowerCase()
      .replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase());
  }

  /**
   * Generate URL-safe slug
   */
  static toSlug(input: string, separator: string = '-'): string {
    return input
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
      .replace(/[^\w\s-]/g, '') // Remove special chars
      .replace(/[\s_]+/g, separator) // Replace spaces/underscores with separator
      .replace(new RegExp(`${separator}+`, 'g'), separator) // Remove consecutive separators
      .replace(new RegExp(`^${separator}|${separator}$`, 'g'), ''); // Trim separators
  }

  /**
   * Generate Lorem Ipsum text
   * @param paragraphs - Number of paragraphs (1-15)
   * @param wordsPerParagraph - Words per paragraph (10-500)
   */
  static generateLoremIpsum(paragraphs: number = 1, wordsPerParagraph: number = 50): string {
    // Validate and clamp inputs to safe limits
    const safeParagraphs = Math.max(1, Math.min(15, Math.floor(paragraphs) || 1));
    const safeWords = Math.max(10, Math.min(500, Math.floor(wordsPerParagraph) || 50));

    const words = [
      'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
      'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
      'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation',
      'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo', 'consequat', 'duis',
      'aute', 'irure', 'in', 'reprehenderit', 'voluptate', 'velit', 'esse', 'cillum',
      'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint', 'occaecat', 'cupidatat', 'non',
      'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt', 'mollit', 'anim', 'id',
      'est', 'laborum', 'unde', 'omnis', 'iste', 'natus', 'error', 'accusantium', 'doloremque',
      'laudantium', 'totam', 'rem', 'aperiam', 'eaque', 'ipsa', 'quae', 'ab', 'illo',
      'inventore', 'veritatis', 'quasi', 'architecto', 'beatae', 'vitae', 'dicta', 'explicabo'
    ];

    const result: string[] = [];

    for (let p = 0; p < safeParagraphs; p++) {
      const para: string[] = [];
      for (let w = 0; w < safeWords; w++) {
        const word = words[Math.floor(Math.random() * words.length)];
        para.push(w === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word);
      }
      result.push(para.join(' ') + '.');
    }

    return result.join('\n\n');
  }

  /**
   * Sort lines alphabetically
   */
  static sortLines(input: string, descending: boolean = false): string {
    const lines = input.split('\n');
    lines.sort((a, b) => {
      const compare = a.localeCompare(b);
      return descending ? -compare : compare;
    });
    return lines.join('\n');
  }

  /**
   * Reverse lines
   */
  static reverseLines(input: string): string {
    const { lines, join } = splitLines(input);
    return join(lines.reverse());
  }

  /**
   * Remove duplicate lines
   */
  static removeDuplicateLines(input: string, caseSensitive: boolean = true): string {
    const { lines, join } = splitLines(input);
    const seen = new Set<string>();
    const result: string[] = [];

    for (const line of lines) {
      const key = caseSensitive ? line : line.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(line);
      }
    }

    return join(result);
  }

  /**
   * Remove empty lines
   */
  static removeEmptyLines(input: string, trimLines: boolean = true): string {
    const { lines, join } = splitLines(input);
    return join(lines.filter(line => trimLines ? line.trim().length > 0 : line.length > 0));
  }

  /**
   * Trim whitespace (advanced)
   */
  static trimWhitespace(input: string, options: {
    start?: boolean;
    end?: boolean;
    lines?: boolean;
    multiple?: boolean;
  } = {}): string {
    const { start = true, end = true, lines = false, multiple = false } = options;

    let result = input;

    // Trim start
    if (start) {
      result = result.replace(/^\s+/, '');
    }

    // Trim end
    if (end) {
      result = result.replace(/\s+$/, '');
    }

    // Trim each line
    if (lines) {
      result = result.split('\n').map(line => line.trim()).join('\n');
    }

    // Replace multiple spaces with single space
    if (multiple) {
      result = result.replace(/\s+/g, ' ');
    }

    return result;
  }

  /**
   * Count words
   */
  static countWords(input: string): number {
    return input.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Count characters (with/without spaces)
   */
  static countCharacters(input: string, includeSpaces: boolean = true): number {
    return includeSpaces ? input.length : input.replace(/\s/g, '').length;
  }

  /**
   * Calculate Levenshtein distance
   */
  static levenshteinDistance(str1: string, str2: string): number {
    return editDistance(str1, str2);
  }

  /**
   * Calculate similarity percentage
   */
  static similarity(str1: string, str2: string): number {
    const distance = this.levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);
    if (maxLength === 0) return 100;
    return ((1 - distance / maxLength) * 100);
  }

  /**
   * String diff (simple character-by-character)
   */
  static diff(str1: string, str2: string): { additions: number; deletions: number; changes: number } {
    const minLen = Math.min(str1.length, str2.length);

    let changes = 0;
    for (let i = 0; i < minLen; i++) {
      if (str1[i] !== str2[i]) changes++;
    }

    const additions = Math.max(0, str2.length - str1.length);
    const deletions = Math.max(0, str1.length - str2.length);

    return { additions, deletions, changes };
  }

  /**
   * Wrap text to specified width
   */
  static wrapText(input: string, width: number): string {
    const words = input.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + word).length > width && currentLine.length > 0) {
        lines.push(currentLine.trim());
        currentLine = word + ' ';
      } else {
        currentLine += word + ' ';
      }
    }

    if (currentLine.trim().length > 0) {
      lines.push(currentLine.trim());
    }

    return lines.join('\n');
  }

  /**
   * Extract emails from text
   */
  static extractEmails(input: string): string[] {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return input.match(emailRegex) || [];
  }

  /**
   * Extract URLs from text
   */
  static extractUrls(input: string): string[] {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return input.match(urlRegex) || [];
  }

  /**
   * Escape HTML
   */
  static escapeHtml(input: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return input.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Unescape HTML
   */
  static unescapeHtml(input: string): string {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = input;
    return textarea.value;
  }

  /**
   * Add line numbers
   */
  static addLineNumbers(input: string, startFrom: number = 1, padding: number = 0): string {
    if (!Number.isInteger(startFrom) || startFrom < 0) throw new Error('Start number must be a non-negative whole number');
    const { lines, join } = splitLines(input);
    const maxDigits = padding || String(lines.length + startFrom - 1).length;
    return join(lines.map((line, index) => {
      const lineNum = (index + startFrom).toString().padStart(maxDigits, ' ');
      return `${lineNum}  ${line}`;
    }));
  }

  /**
   * Remove line numbers
   */
  static removeLineNumbers(input: string): string {
    return input
      .split('\n')
      .map(line => line.replace(/^\s*\d+\s+/, ''))
      .join('\n');
  }
}
