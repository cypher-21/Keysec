import { expect, it } from 'vitest';
import { getToolById } from '@/core/registry';
import { exportAsMarkdown } from '@/lib/export-utils';

it('uses a longer Markdown fence when output contains a fenced code block', () => {
  const output = '```json\n{"value":"Ω"}\n```\n\n---\n';
  const report = exportAsMarkdown({
    tool: getToolById('base64-decode')!, inputs: {}, timestamp: 0,
    result: {success:true, output},
  });
  expect(report).toBe('# Base64 Decode\n\n````\n'+output+'````\n');
});
