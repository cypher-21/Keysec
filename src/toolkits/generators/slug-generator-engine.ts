/**
 * Slug Generator Engine & SEO URL Inspector
 * Client-side only, Unicode transliteration, stop words filter, SEO audit.
 * Strictly ZERO emojis.
 */

export interface SlugGeneratorOptions {
  text?: string;
  separator?: string;
  casing?: 'lower' | 'upper' | 'preserve';
  removeStopwords?: boolean;
  maxLength?: number;
}

export interface SlugVariant {
  id: string;
  name: string;
  description: string;
  slug: string;
}

export interface SEOCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface SlugGeneratorData {
  primarySlug: string;
  originalText: string;
  options: {
    separator: string;
    casing: 'lower' | 'upper' | 'preserve';
    removeStopwords: boolean;
    maxLength: number;
  };
  metrics: {
    charCount: number;
    wordCount: number;
    separatorCount: number;
    stopWordsRemovedCount: number;
    seoGrade: 'Optimal' | 'Good' | 'Too Long' | 'Too Short';
    seoScore: number;
  };
  variants: SlugVariant[];
  serpPreview: {
    title: string;
    url: string;
    description: string;
  };
  complianceChecks: SEOCheckItem[];
}

export interface SlugGeneratorResult {
  output: string;
  data: SlugGeneratorData;
}

// Common English stop words
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'could', 'did', 'do', 'does', 'doing', 'down',
  'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having',
  'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i',
  'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'me', 'more', 'most', 'my',
  'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other',
  'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should',
  'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves',
  'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under',
  'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your', 'yours', 'yourself',
]);

// Letter transliteration map (no spaces inserted)
const LETTER_TRANSLITERATION_MAP: Record<string, string> = {
  'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss',
  'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue',
  'æ': 'ae', 'ø': 'oe', 'å': 'aa',
  'Æ': 'Ae', 'Ø': 'Oe', 'Å': 'Aa',
};

// Symbol transliteration map (spaces inserted to isolate word tokens)
const SYMBOL_TRANSLITERATION_MAP: Record<string, string> = {
  '©': ' (c) ', '®': ' (r) ', '™': ' tm ',
  '€': ' eur ', '$': ' usd ', '£': ' gbp ', '¥': ' yen ',
  '&': ' and ', '@': ' at ', '%': ' percent ', '+': ' plus ',
};

/**
 * Transliterate special characters and diacritics
 */
function transliterateText(text: string): string {
  let result = text;
  for (const [char, replacement] of Object.entries(SYMBOL_TRANSLITERATION_MAP)) {
    result = result.split(char).join(replacement);
  }
  for (const [char, replacement] of Object.entries(LETTER_TRANSLITERATION_MAP)) {
    result = result.split(char).join(replacement);
  }
  // Normalize and strip standard combining diacritical marks
  return result.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Build a clean slug from words using specified separator and casing
 */
function buildSlugFromWords(words: string[], separator: string, casing: 'lower' | 'upper' | 'preserve', maxLength: number): string {
  if (words.length === 0) return '';

  let transformedWords = words.map((w) => {
    if (casing === 'lower') return w.toLowerCase();
    if (casing === 'upper') return w.toUpperCase();
    return w;
  });

  let slug = transformedWords.join(separator);

  // Smart word-boundary truncation
  if (maxLength > 0 && slug.length > maxLength) {
    const truncatedWords: string[] = [];
    let currentLen = 0;

    for (const w of transformedWords) {
      const addedLen = truncatedWords.length === 0 ? w.length : separator.length + w.length;
      if (currentLen + addedLen <= maxLength) {
        truncatedWords.push(w);
        currentLen += addedLen;
      } else {
        break;
      }
    }

    if (truncatedWords.length > 0) {
      slug = truncatedWords.join(separator);
    } else {
      slug = slug.slice(0, maxLength);
    }
  }

  // Remove trailing or leading separators if any
  const escapedSep = separator.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  slug = slug.replace(new RegExp(`^${escapedSep}+|${escapedSep}+$`, 'g'), '');

  return slug;
}

/**
 * Main engine execution for Slug Generator
 */
export function generateSlugWithAnalysis(rawOptions: SlugGeneratorOptions): SlugGeneratorResult {
  const originalText = (rawOptions.text || '').trim();
  const rawSeparator = rawOptions.separator !== undefined && rawOptions.separator !== '' ? rawOptions.separator : '-';
  const separator = ['-', '_', '.', '/'].includes(rawSeparator) ? rawSeparator : '-';
  const casing = rawOptions.casing || 'lower';
  const removeStopwords = rawOptions.removeStopwords === true;
  const maxLength = Math.max(0, Math.min(200, Math.round(Number(rawOptions.maxLength) || 0)));

  if (!originalText) {
    throw new Error('Input text is required to generate a slug');
  }

  // 1. Transliteration
  const transliterated = transliterateText(originalText);

  // 2. Extract alphanumeric word tokens
  const rawWords = transliterated
    .replace(/[^\w\s-]/g, ' ')
    .split(/[\s_-]+/)
    .map(w => w.trim())
    .filter(Boolean);

  if (rawWords.length === 0) {
    throw new Error('No valid alphanumeric characters found to generate a slug');
  }

  // 3. Filter stop words if requested
  let stopWordsRemovedCount = 0;
  let filteredWords = rawWords;
  if (removeStopwords) {
    filteredWords = rawWords.filter((w) => {
      const isStop = STOP_WORDS.has(w.toLowerCase());
      if (isStop) stopWordsRemovedCount++;
      return !isStop;
    });
    // If all words were stop words, fall back to rawWords
    if (filteredWords.length === 0) {
      filteredWords = rawWords;
      stopWordsRemovedCount = 0;
    }
  }

  // 4. Generate Primary Slug
  const primarySlug = buildSlugFromWords(filteredWords, separator, casing, maxLength);

  // 5. Generate Multi-Style Variants Matrix
  const cleanSeoWords = rawWords.filter(w => !STOP_WORDS.has(w.toLowerCase()));
  const seoWords = cleanSeoWords.length > 0 ? cleanSeoWords : rawWords;

  const variants: SlugVariant[] = [
    {
      id: 'kebab',
      name: 'Kebab Case (Hyphen)',
      description: 'Standard SEO-recommended slug for web URLs',
      slug: buildSlugFromWords(filteredWords, '-', 'lower', maxLength),
    },
    {
      id: 'snake',
      name: 'Snake Case (Underscore)',
      description: 'Common for database keys, file names, and Python APIs',
      slug: buildSlugFromWords(filteredWords, '_', 'lower', maxLength),
    },
    {
      id: 'dot',
      name: 'Dot Case (Period)',
      description: 'Standard for configuration keys and domain routes',
      slug: buildSlugFromWords(filteredWords, '.', 'lower', maxLength),
    },
    {
      id: 'camel',
      name: 'CamelCase',
      description: 'Identifier style for JavaScript / TypeScript variables',
      slug: filteredWords
        .map((w, idx) => (idx === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
        .join(''),
    },
    {
      id: 'clean-seo',
      name: 'Stopword-Free SEO Slug',
      description: 'High-density search engine friendly slug',
      slug: buildSlugFromWords(seoWords, '-', 'lower', maxLength),
    },
  ];

  // 6. Metrics & SEO Health Audit
  const charCount = primarySlug.length;
  const wordCount = primarySlug.split(separator).filter(Boolean).length;
  const separatorCount = (primarySlug.match(new RegExp(separator.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&'), 'g')) || []).length;

  let seoGrade: SlugGeneratorData['metrics']['seoGrade'] = 'Optimal';
  let seoScore = 95;

  if (charCount > 75) {
    seoGrade = 'Too Long';
    seoScore = 60;
  } else if (charCount < 10) {
    seoGrade = 'Too Short';
    seoScore = 70;
  } else if (charCount >= 25 && charCount <= 60) {
    seoGrade = 'Optimal';
    seoScore = 100;
  } else {
    seoGrade = 'Good';
    seoScore = 85;
  }

  // 7. Simulated SERP Preview
  const serpPreview = {
    title: originalText.length > 60 ? originalText.slice(0, 57) + '...' : originalText,
    url: `https://example.com/blog/${primarySlug}`,
    description: `Learn everything about ${originalText.toLowerCase()}. Comprehensive guide, expert tips, and best practices.`,
  };

  // 8. Compliance Checklist
  const isRfcCompliant = /^[a-zA-Z0-9._/-]+$/.test(primarySlug);
  const complianceChecks: SEOCheckItem[] = [
    {
      id: 'length',
      label: 'Optimal Search Engine Length (25–60 chars)',
      passed: charCount >= 25 && charCount <= 60,
      detail: `${charCount} characters (optimal range for mobile and desktop SERP display)`,
    },
    {
      id: 'rfc3986',
      label: 'RFC 3986 URI Safety',
      passed: isRfcCompliant,
      detail: isRfcCompliant ? '100% unreserved ASCII characters' : 'Contains non-standard characters',
    },
    {
      id: 'wordBoundary',
      label: 'Word Boundary Integrity',
      passed: !primarySlug.endsWith('-') && !primarySlug.startsWith('-'),
      detail: 'No dangling, leading, or trailing separator characters',
    },
    {
      id: 'stopwords',
      label: 'Concise Keyword Density',
      passed: stopWordsRemovedCount > 0 || removeStopwords,
      detail: removeStopwords
        ? `${stopWordsRemovedCount} stop words filtered for higher keyword weight`
        : 'Stop words preserved in slug text',
    },
  ];

  const data: SlugGeneratorData = {
    primarySlug,
    originalText,
    options: {
      separator,
      casing,
      removeStopwords,
      maxLength,
    },
    metrics: {
      charCount,
      wordCount,
      separatorCount,
      stopWordsRemovedCount,
      seoGrade,
      seoScore,
    },
    variants,
    serpPreview,
    complianceChecks,
  };

  // Generate plain-text output with dynamic \n\n dividers (STRICTLY ZERO EMOJIS)
  const sections: string[] = [];

  sections.push(`GENERATED SLUG\n  ${primarySlug}`);

  sections.push(
    `SEO METRICS & ANALYSIS\n` +
    `  Length:             ${charCount} characters\n` +
    `  Word Count:         ${wordCount} words\n` +
    `  Separators:         ${separatorCount} ('${separator}')\n` +
    `  SEO Length Health:  ${seoGrade} (${seoScore}/100)\n` +
    `  Stop Words Filter:  ${removeStopwords ? `Enabled (${stopWordsRemovedCount} removed)` : 'Disabled'}`
  );

  const variantLines = variants
    .map(v => `  ${(v.name + ':').padEnd(28)} ${v.slug}`)
    .join('\n');
  sections.push(`SLUG STYLE VARIANTS\n${variantLines}`);

  sections.push(
    `SIMULATED SEARCH RESULT (SERP)\n` +
    `  Title:  ${serpPreview.title}\n` +
    `  URL:    ${serpPreview.url}\n` +
    `  Desc:   ${serpPreview.description}`
  );

  const checkLines = complianceChecks
    .map(c => `  [${c.passed ? 'PASS' : 'INFO'}] ${c.label}: ${c.detail}`)
    .join('\n');
  sections.push(`COMPLIANCE & AUDIT CHECKLIST\n${checkLines}`);

  const output = sections.join('\n\n');

  return {
    output,
    data,
  };
}
