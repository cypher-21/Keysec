import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { allTools, categories } from '@/core/registry';
import { parseNaturalQuery } from '@/core/nlp-search';
import { categoryIcons, categoryColors } from '@/lib/category-ui';

/**
 * Guards against stale references (the class of confusion where docs/maps point at
 * tools or categories that no longer exist). If you rename/remove a tool or category,
 * these tests fail until every reference is updated in the same change.
 */
describe('reference consistency', () => {
  it('smart-suggestions and nlp-search only reference existing tool ids', () => {
    const toolIds = new Set(allTools.map((t) => t.id));
    for (const file of ['src/core/smart-suggestions.ts', 'src/core/nlp-search.ts']) {
      const text = readFileSync(file, 'utf8');
      const tokens = new Set([...text.matchAll(/'([a-z][a-z0-9]*(?:-[a-z0-9]+)+)'/g)].map((m) => m[1]));
      const missing = [...tokens].filter((token) => !toolIds.has(token));
      expect(missing, `${file} references non-existent tools`).toEqual([]);
    }
  });

  it('natural-language queries resolve to their intended real tools', () => {
    const cases: Array<[string, string]> = [
      ['md5', 'md5'],
      ['rot13', 'rot-cipher'],
      ['gzip compress', 'gzip-compress'],
      ['beautify json', 'json-formatter'],
      ['qr code', 'qr-encode'],
      ['timestamp', 'unix-timestamp'],
      ['reverse', 'text-reverse'],
      ['vigenere', 'vigenere-encrypt'],
      ['morse', 'morse-code-encode'],
    ];
    for (const [query, expectedId] of cases) {
      const ids = parseNaturalQuery(query, allTools).map((t) => t.id);
      expect(ids, `query "${query}"`).toContain(expectedId);
    }
  });

  it('category icon/color maps cover exactly the registered categories', () => {
    const categoryIds = categories.map((c) => c.id).sort();
    expect(Object.keys(categoryIcons).sort()).toEqual(categoryIds);
    expect(Object.keys(categoryColors).sort()).toEqual(categoryIds);
  });

  it('redirect list in next.config.ts contains no live tool ids', () => {
    const config = readFileSync('next.config.ts', 'utf8');
    const removedBlock = config.match(/const removed = \[([\s\S]*?)\];/)?.[1] ?? '';
    const removedIds = [...removedBlock.matchAll(/'([a-z][a-z0-9-]*)'/g)].map((m) => m[1]);
    const toolIds = new Set(allTools.map((t) => t.id));
    expect(removedIds.filter((id) => toolIds.has(id))).toEqual([]);
  });

  it('headline tool counts in docs match the registry', () => {
    const total = allTools.length;
    const agents = readFileSync('AGENTS.md', 'utf8');
    expect(agents.match(/\*\*(\d+) tools\*\* across/)?.[1]).toBe(String(total));
    const toolkits = readFileSync('docs/toolkits.md', 'utf8');
    expect(toolkits.match(/Total Registered Tools:\*\* (\d+)/)?.[1]).toBe(String(total));
    const readme = readFileSync('README.md', 'utf8');
    expect(readme.match(/(\d+) tools, zero/)?.[1]).toBe(String(total));
    const verification = readFileSync('docs/verification.md', 'utf8');
    expect(verification.match(/(\d+) tool routes/)?.[1]).toBe(String(total));
  });
});
