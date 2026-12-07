import { graphemes } from './utils';
import { NetworkingUtils } from '@/toolkits/networking/utils';
export class TextUtilities {
  // Text Analysis Functions
  static analyzeText(input: string): {
    characters: number;
    charactersNoSpaces: number;
    words: number;
    lines: number;
    sentences: number;
    paragraphs: number;
    readingTime: number;
    uniqueWords: number;
    averageWordsPerSentence: number;
    averageCharsPerWord: number;
    mostCommonWords: Array<{word: string, count: number}>;
    characterFrequency: Array<{char: string, count: number, percentage: number}>;
  } {
    const characters = input.length;
    const charactersNoSpaces = input.replace(/\s/g, '').length;
    const words = input.trim() ? input.trim().split(/\s+/).length : 0;
    const lines = input.split(/\r?\n/).length;
    const sentences = input.split(/[.!?]+/).filter(s => s.trim()).length;
    const paragraphs = input.split(/\n\s*\n/).filter(p => p.trim()).length;
    const readingTime = Math.ceil(words / 200); // Average reading speed: 200 words per minute

    // Word analysis
    const wordList = input.toLowerCase().match(/\b\w+\b/g) || [];
    const uniqueWords = new Set(wordList).size;
    const averageWordsPerSentence = sentences > 0 ? Math.round(words / sentences * 10) / 10 : 0;
    const averageCharsPerWord = words > 0 ? Math.round(charactersNoSpaces / words * 10) / 10 : 0;

    // Most common words
    const wordFreq: {[key: string]: number} = {};
    wordList.forEach(word => {
      if (word.length > 2) { // Ignore short words
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });
    const mostCommonWords = Object.entries(wordFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word, count]) => ({word, count}));

    // Character frequency
    const charFreq: {[key: string]: number} = {};
    for (const char of input) {
      if (char !== ' ' && char !== '\n' && char !== '\r' && char !== '\t') {
        charFreq[char] = (charFreq[char] || 0) + 1;
      }
    }
    const totalChars = Object.values(charFreq).reduce((a, b) => a + b, 0);
    const characterFrequency = Object.entries(charFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 20)
      .map(([char, count]) => ({
        char, 
        count, 
        percentage: Math.round(count / totalChars * 1000) / 10
      }));

    return {
      characters,
      charactersNoSpaces,
      words,
      lines,
      sentences,
      paragraphs,
      readingTime,
      uniqueWords,
      averageWordsPerSentence,
      averageCharsPerWord,
      mostCommonWords,
      characterFrequency
    };
  }

  // Text Formatting Functions
  static toUpperCase(input: string): string {
    return input.toUpperCase();
  }

  static toLowerCase(input: string): string {
    return input.toLowerCase();
  }

  static toTitleCase(input: string): string {
    return input.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase()
    );
  }

  static toCamelCase(input: string): string {
    return input
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => 
        index === 0 ? word.toLowerCase() : word.toUpperCase()
      )
      .replace(/\s+/g, '');
  }

  static toPascalCase(input: string): string {
    return input
      .replace(/(?:^\w|[A-Z]|\b\w)/g, (word) => word.toUpperCase())
      .replace(/\s+/g, '');
  }

  static toKebabCase(input: string): string {
    return input
      .replace(/\s+/g, '-')
      .replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())
      .replace(/^-/, '')
      .toLowerCase();
  }

  static toSnakeCase(input: string): string {
    return input
      .replace(/\s+/g, '_')
      .replace(/[A-Z]/g, letter => '_' + letter.toLowerCase())
      .replace(/^_/, '')
      .toLowerCase();
  }

  // Text Transformation Functions
  static reverseText(input: string): string {
    return graphemes(input).reverse().join('');
  }

  static reverseWords(input: string): string {
    return input.split(' ').reverse().join(' ');
  }

  static reverseLines(input: string): string {
    return input.split('\n').reverse().join('\n');
  }

  static sortLines(input: string, ascending = true): string {
    const lines = input.split('\n');
    lines.sort((a, b) => {
      const comparison = a.localeCompare(b);
      return ascending ? comparison : -comparison;
    });
    return lines.join('\n');
  }

  static removeDuplicateLines(input: string): string {
    const lines = input.split('\n');
    const uniqueLines = Array.from(new Set(lines));
    return uniqueLines.join('\n');
  }

  static removeEmptyLines(input: string): string {
    return input.split('\n').filter(line => line.trim() !== '').join('\n');
  }

  static addLineNumbers(input: string, startFrom = 1): string {
    const lines = input.split('\n');
    return lines.map((line, index) => `${index + startFrom}. ${line}`).join('\n');
  }

  // Text Extraction Functions
  static extractEmails(input: string): string[] {
    const candidates = input.match(/[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?/g) ?? [];
    return candidates.filter(address => address.slice(address.lastIndexOf('@') + 1).includes('.') &&
      NetworkingUtils.validateEmail(address).valid);
  }

  static extractUrls(input: string): string[] {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return input.match(urlRegex) || [];
  }

  static extractPhoneNumbers(input: string): string[] {
    const phoneRegex = /(\+?\d{1,4}?[-.\s]?\(?\d{1,3}?\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9})/g;
    return input.match(phoneRegex) || [];
  }

  static extractIpAddresses(input: string): string[] {
    const ipRegex = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
    return input.match(ipRegex) || [];
  }

  // Text Cleaning Functions
  static removeExtraWhitespace(input: string): string {
    return input.replace(/\s+/g, ' ').trim();
  }

  static removeSpecialCharacters(input: string): string {
    return input.replace(/[^\w\s]/gi, '');
  }

  static removeNumbers(input: string): string {
    return input.replace(/\d/g, '');
  }

  static removeLetters(input: string): string {
    return input.replace(/[a-zA-Z]/g, '');
  }

  static escapeHtml(input: string): string {
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
  }

  static unescapeHtml(input: string): string {
    const div = document.createElement('div');
    div.innerHTML = input;
    return div.textContent || div.innerText || '';
  }

  // Simple Compression Algorithms
  static runLengthEncode(input: string): string {
    const runs: [string, number][] = [];
    for (const character of input) {
      const last = runs.at(-1);
      if (last && last[0] === character) last[1]++;
      else runs.push([character, 1]);
    }
    return JSON.stringify({ runs });
  }

  static runLengthDecode(input: string): string {
    if (input.startsWith('{"runs":')) {
      const { runs } = JSON.parse(input) as { runs: unknown };
      if (!Array.isArray(runs)) throw new Error('Invalid run-length record');
      let length = 0;
      return runs.map(run => {
        if (!Array.isArray(run) || typeof run[0] !== 'string' || [...run[0]].length !== 1 ||
            !Number.isSafeInteger(run[1]) || run[1] < 1) throw new Error('Invalid run-length pair');
        length += run[0].length * run[1];
        if (length > 32 * 1024 * 1024) throw new Error('Decoded text exceeds 32 MiB');
        return run[0].repeat(run[1]) as string;
      }).join('');
    }
    let result = '';
    let i = 0;

    while (i < input.length) {
      const char = input[i];
      i++;

      if (i < input.length && /\d/.test(input[i])) {
        let numStr = '';
        while (i < input.length && /\d/.test(input[i])) {
          numStr += input[i];
          i++;
        }
        const count = parseInt(numStr);
        if (result.length + count > 32 * 1024 * 1024) throw new Error('Decoded text exceeds 32 MiB');
        result += char.repeat(count);
      } else {
        result += char;
      }
    }

    return result;
  }

  // Dictionary-based compression (simplified)
  static dictionaryCompress(input: string): {compressed: string, dictionary: string[]} {
    const words = input.split(/(\s+)/);
    const dictionary: string[] = [];
    const compressed: string[] = [];

    for (const word of words) {
      if (word.trim() === '') {
        compressed.push(word);
        continue;
      }

      let index = dictionary.indexOf(word);
      if (index === -1) {
        dictionary.push(word);
        index = dictionary.length - 1;
      }
      compressed.push(`{${index}}`);
    }

    return {
      compressed: compressed.join(''),
      dictionary
    };
  }

  static dictionaryDecompress(compressed: string, dictionary: string[]): string {
    return compressed.replace(/\{(\d+)\}/g, (match, index) => {
      const idx = parseInt(index);
      return dictionary[idx] || match;
    });
  }

  // Word Counting and Statistics
  static countWords(input: string): {[word: string]: number} {
    const words = input.toLowerCase().match(/\b\w+\b/g) || [];
    const wordCount: {[word: string]: number} = {};
    
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    return wordCount;
  }

  // Text Transformation Utilities
  static padLines(input: string, width: number, char = ' '): string {
    return input.split('\n')
      .map(line => line.padEnd(width, char))
      .join('\n');
  }

  static truncateWords(input: string, maxLength: number): string {
    return input.split(' ')
      .map(word => word.length > maxLength ? word.slice(0, maxLength) + '...' : word)
      .join(' ');
  }

  static wrapText(input: string, width: number): string {
    const words = input.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + word).length <= width) {
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    
    if (currentLine) lines.push(currentLine);
    return lines.join('\n');
  }
}
