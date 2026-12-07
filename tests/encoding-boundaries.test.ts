import { expect, it } from 'vitest';
import { executeTool } from '@/core/execution';
import { getToolById } from '@/core/registry';

it('rejects malformed encodings instead of approximating their output', async () => {
  const cases = [
    ['ascii-encode', 'é'], ['ascii-decode', '128'],
    ['hex-decode', 'ff'], ['binary-decode', '11111111'],
    ['base32-decode', 'JBU!',], ['base85-decode', 'uuuuu'],
    ['unicode-decode', 'U+D800'], ['unicode-decode', 'U+41zz'],
    ['base58check-decode', '32UWxgjYDd9s6KywDtjJL'],
    ['uudecode', '#0V'], ['base64-image-viewer', 'SGVsbG8='],
  ];
  for (const [id, text] of cases) {
    expect((await executeTool(getToolById(id)!, { text })).success, id).toBe(false);
  }
});

it('round-trips text with leading zero bytes, BOM and supplementary characters', async () => {
  for (const [encode, decode, text] of [
    ['base36-encode','base36-decode','\0\0é'],
    ['hex-encode','hex-decode','\uFEFF🙂'],
    ['octal-encode','octal-decode','🙂'],
    ['decimal-encode','decimal-decode','é'],
  ]) {
    const result = await executeTool(getToolById(encode)!, { text, delimiter: '' });
    expect(result.success, encode).toBe(true);
    expect(await executeTool(getToolById(decode)!, { text: result.output, delimiter: '' }))
      .toMatchObject({ success: true, output: text });
  }
});
