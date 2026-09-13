/**
 * Lorem Ipsum Typography Engine & Typesetting Simulator
 * Authentic classical Latin vocabulary from Cicero's De finibus bonorum et malorum.
 * Strictly ZERO emojis.
 */

export interface LoremIpsumOptions {
  unit?: 'paragraphs' | 'sentences' | 'words' | 'bytes';
  count?: number;
  startWithLorem?: boolean;
  format?: 'plain' | 'html' | 'markdown' | 'json';
}

export interface TypesettingMetrics {
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  words: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
  readingTimeString: string;
  speakingTimeMinutes: number;
  speakingTimeString: string;
  avgSentenceLength: number;
  avgWordLength: number;
}

export interface LoremIpsumData {
  text: string;
  paragraphs: string[];
  options: {
    unit: 'paragraphs' | 'sentences' | 'words' | 'bytes';
    count: number;
    startWithLorem: boolean;
    format: 'plain' | 'html' | 'markdown' | 'json';
  };
  metrics: TypesettingMetrics;
  formats: {
    plain: string;
    html: string;
    markdown: string;
    json: string;
  };
}

export interface LoremIpsumResult {
  output: string;
  data: LoremIpsumData;
}

// Canonical opening paragraph from Cicero
const CANONICAL_OPENING_PARAGRAPH =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.';

// Authentic Latin vocabulary repository
const LATIN_VOCABULARY = [
  'ad', 'adipiscing', 'aliqua', 'aliquam', 'aliquip', 'amet', 'anim', 'ante', 'aute', 'autem',
  'beatae', 'blandit', 'cillum', 'commodo', 'congue', 'consectetur', 'consequat', 'cras', 'culpa', 'cum',
  'curabitur', 'cursus', 'dapibus', 'deserunt', 'diam', 'dictum', 'dignissim', 'do', 'dolor', 'dolore',
  'dolorem', 'doloremque', 'donec', 'duis', 'efficitur', 'eget', 'eiusmod', 'eleifend', 'elementum', 'elit',
  'enim', 'erat', 'eros', 'es', 'esse', 'est', 'et', 'etiam', 'eu', 'euismod',
  'ex', 'ea', 'excepturi', 'excepteur', 'exercitation', 'facilisi', 'facilisis', 'fames', 'faucibus', 'felis',
  'fermentum', 'feugiat', 'fringilla', 'fuga', 'fugiat', 'gravida', 'habitant', 'harum', 'hendrerit', 'iaculis',
  'id', 'illo', 'imperdiet', 'in', 'incididunt', 'integer', 'interdum', 'ipsam', 'ipsum', 'irure',
  'iusto', 'labore', 'laboris', 'laborum', 'lacinia', 'lacus', 'laoreet', 'laudantium', 'lectus', 'leo',
  'libero', 'ligula', 'lobortis', 'lorem', 'luctus', 'maecenas', 'magna', 'malesuada', 'massa', 'mattis',
  'mauris', 'maximus', 'metus', 'mi', 'minim', 'modi', 'molestie', 'mollit', 'morbi', 'nam',
  'natus', 'nec', 'neque', 'nesciunt', 'nibh', 'nisi', 'nisl', 'nobis', 'non', 'nostra',
  'nostrud', 'nulla', 'nullam', 'nunc', 'odio', 'officia', 'omnis', 'optio', 'orci', 'ornare',
  'pariatur', 'pellentesque', 'per', 'pharetra', 'phasellus', 'placeat', 'placerat', 'porta', 'posuere', 'potenti',
  'praesent', 'pretium', 'proident', 'proin', 'pulvinar', 'purus', 'quam', 'quasi', 'qui', 'quia',
  'quibusdam', 'quis', 'quisque', 'quo', 'quod', 'reprehenderit', 'rerum', 'rhoncus', 'risus', 'rutrum',
  'saepe', 'sagittis', 'sapien', 'scelerisque', 'sed', 'sem', 'semper', 'senectus', 'sequi', 'sint',
  'sit', 'sociis', 'sodales', 'sollicitudin', 'sunt', 'suscipit', 'suspendisse', 'tellus', 'tempor', 'tempus',
  'tincidunt', 'totam', 'tristique', 'turpis', 'ullamco', 'ullamcorper', 'ultrices', 'ultricies', 'unde', 'urna',
  'ut', 'varius', 've', 'vehicula', 'vel', 'velit', 'venenatis', 'veniam', 'veritatis', 'vero',
  'vestibulum', 'vitae', 'viverra', 'vix', 'voluptas', 'voluptate', 'voluptatem', 'voluptatibus', 'vulputate'
];

/**
 * Pseudo-random integer between min and max (inclusive)
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Pick a random Latin word
 */
function randomWord(): string {
  return LATIN_VOCABULARY[Math.floor(Math.random() * LATIN_VOCABULARY.length)];
}

/**
 * Generate a single Latin sentence with natural clause structure and punctuation
 */
function generateSentence(): string {
  const wordCount = randomInt(8, 20);
  const words: string[] = [];

  for (let i = 0; i < wordCount; i++) {
    words.push(randomWord());
  }

  // Capitalize first word
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);

  // Add occasional comma if sentence is long enough (12+ words)
  if (wordCount >= 12 && Math.random() > 0.4) {
    const commaIdx = randomInt(4, wordCount - 4);
    words[commaIdx] = words[commaIdx] + ',';
  }

  return words.join(' ') + '.';
}

/**
 * Generate a single paragraph composed of multiple sentences
 */
function generateParagraph(sentenceCount = randomInt(3, 6)): string {
  const sentences: string[] = [];
  for (let i = 0; i < sentenceCount; i++) {
    sentences.push(generateSentence());
  }
  return sentences.join(' ');
}

/**
 * Compute reading and speaking times
 */
function formatDuration(minutes: number): string {
  if (minutes < 1) {
    const sec = Math.max(1, Math.round(minutes * 60));
    return `${sec} sec`;
  }
  return `${minutes.toFixed(1)} min`;
}

/**
 * Main engine execution for Lorem Ipsum Generator
 */
export function generateLoremIpsumWithAnalysis(rawOptions: LoremIpsumOptions): LoremIpsumResult {
  const unit = rawOptions.unit || 'paragraphs';
  const rawCount = Number(rawOptions.count);
  const startWithLorem = rawOptions.startWithLorem !== false;
  const format = rawOptions.format || 'plain';

  let count = 3;
  if (unit === 'paragraphs') count = Math.max(1, Math.min(20, Math.round(rawCount || 3)));
  else if (unit === 'sentences') count = Math.max(1, Math.min(50, Math.round(rawCount || 5)));
  else if (unit === 'words') count = Math.max(5, Math.min(1000, Math.round(rawCount || 50)));
  else if (unit === 'bytes') count = Math.max(50, Math.min(5000, Math.round(rawCount || 500)));

  let generatedParagraphs: string[] = [];

  if (unit === 'paragraphs') {
    for (let i = 0; i < count; i++) {
      if (i === 0 && startWithLorem) {
        generatedParagraphs.push(CANONICAL_OPENING_PARAGRAPH);
      } else {
        generatedParagraphs.push(generateParagraph());
      }
    }
  } else if (unit === 'sentences') {
    const sentences: string[] = [];
    if (startWithLorem) {
      const canonicalSentences = CANONICAL_OPENING_PARAGRAPH.split('. ')
        .map((s, idx, arr) => (idx === arr.length - 1 ? s : s + '.'));
      for (let i = 0; i < Math.min(count, canonicalSentences.length); i++) {
        sentences.push(canonicalSentences[i]);
      }
    }
    while (sentences.length < count) {
      sentences.push(generateSentence());
    }
    generatedParagraphs.push(sentences.join(' '));
  } else if (unit === 'words') {
    const words: string[] = [];
    if (startWithLorem) {
      const canonicalWords = CANONICAL_OPENING_PARAGRAPH.replace(/[.,]/g, '').split(' ');
      for (let i = 0; i < Math.min(count, canonicalWords.length); i++) {
        words.push(canonicalWords[i]);
      }
    }
    while (words.length < count) {
      words.push(randomWord());
    }
    // Format words into punctuated sentences
    const formattedSentences: string[] = [];
    let cur = 0;
    while (cur < words.length) {
      const sentLen = Math.min(words.length - cur, randomInt(8, 16));
      const chunk = words.slice(cur, cur + sentLen);
      chunk[0] = chunk[0].charAt(0).toUpperCase() + chunk[0].slice(1);
      formattedSentences.push(chunk.join(' ') + '.');
      cur += sentLen;
    }
    generatedParagraphs.push(formattedSentences.join(' '));
  } else if (unit === 'bytes') {
    let fullText = startWithLorem ? CANONICAL_OPENING_PARAGRAPH : generateParagraph();
    while (fullText.length < count) {
      fullText += '\n\n' + generateParagraph();
    }
    // Slice exactly to target bytes
    const trimmed = fullText.slice(0, count);
    generatedParagraphs = trimmed.split('\n\n').filter(Boolean);
  }

  const plainText = generatedParagraphs.join('\n\n');

  // Compute typography statistics
  const charactersWithSpaces = plainText.length;
  const charactersWithoutSpaces = plainText.replace(/\s/g, '').length;
  const wordsArray = plainText.split(/\s+/).filter(Boolean);
  const totalWords = wordsArray.length;
  const totalSentences = (plainText.match(/[.!?]/g) || []).length || 1;
  const totalParagraphs = generatedParagraphs.length;

  const readingTimeMinutes = Math.round((totalWords / 200) * 10) / 10;
  const speakingTimeMinutes = Math.round((totalWords / 130) * 10) / 10;

  const avgSentenceLength = Math.round((totalWords / totalSentences) * 10) / 10;
  const avgWordLength = totalWords > 0 ? Math.round((charactersWithoutSpaces / totalWords) * 10) / 10 : 0;

  const metrics: TypesettingMetrics = {
    charactersWithSpaces,
    charactersWithoutSpaces,
    words: totalWords,
    sentences: totalSentences,
    paragraphs: totalParagraphs,
    readingTimeMinutes,
    readingTimeString: formatDuration(readingTimeMinutes),
    speakingTimeMinutes,
    speakingTimeString: formatDuration(speakingTimeMinutes),
    avgSentenceLength,
    avgWordLength,
  };

  // Format representations
  const formats = {
    plain: plainText,
    html: generatedParagraphs.map(p => `<p>${p}</p>`).join('\n'),
    markdown: generatedParagraphs.join('\n\n'),
    json: JSON.stringify(generatedParagraphs, null, 2),
  };

  const data: LoremIpsumData = {
    text: formats[format] || plainText,
    paragraphs: generatedParagraphs,
    options: {
      unit,
      count,
      startWithLorem,
      format,
    },
    metrics,
    formats,
  };

  // Generate plain-text output with dynamic \n\n dividers (STRICTLY ZERO EMOJIS)
  const sections: string[] = [];

  sections.push(`GENERATED LOREM IPSUM (${totalParagraphs} PARAGRAPH${totalParagraphs > 1 ? 'S' : ''})\n${plainText}`);

  sections.push(
    `TYPOGRAPHY & CONTENT METRICS\n` +
    `  Total Words:        ${totalWords} words\n` +
    `  Characters (all):   ${charactersWithSpaces} chars\n` +
    `  Characters (no sp): ${charactersWithoutSpaces} chars\n` +
    `  Paragraphs:         ${totalParagraphs}\n` +
    `  Sentences:          ${totalSentences}`
  );

  sections.push(
    `READING & CADENCE ESTIMATES\n` +
    `  Reading Time:       ${metrics.readingTimeString} (at 200 WPM)\n` +
    `  Speaking Time:      ${metrics.speakingTimeString} (at 130 WPM)\n` +
    `  Avg Sentence:       ${avgSentenceLength} words/sentence\n` +
    `  Avg Word Length:    ${avgWordLength} characters`
  );

  const output = sections.join('\n\n');

  return {
    output,
    data,
  };
}
