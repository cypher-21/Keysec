import {expect,it} from 'vitest';
import {getToolById} from '@/core/registry';
import {executeTool} from '@/core/execution';
import {TextUtilities} from '@/toolkits/text/text-utils';

it('preserves CRLF and terminal newlines through line operations',async ()=>{
  const cases = [
    ['sort-lines','z\r\na\r\n','a\r\nz\r\n'],
    ['reverse-lines','z\r\na\r\n','a\r\nz\r\n'],
    ['remove-duplicates','a\r\na\r\n','a\r\n'],
    ['remove-empty-lines','a\r\n\r\nb\r\n','a\r\nb\r\n'],
    ['line-numbers-add','a\r\nb\r\n','1  a\r\n2  b\r\n'],
  ];
  for (const [id,text,expected] of cases) expect((await executeTool(getToolById(id)!,{text})).output).toBe(expected);
});

it('round-trips run-length data containing digits, Unicode and line breaks',()=>{
  const input='111222🙂🙂\n\n';
  expect(TextUtilities.runLengthDecode(TextUtilities.runLengthEncode(input))).toBe(input);
  expect(TextUtilities.runLengthDecode('A3B2')).toBe('AAABB');
});

it('shuffles lines without losing entries or the terminal newline',async ()=>{
  const result=await executeTool(getToolById('sort-lines')!,{text:'b\na\nc\na\n',order:'random'});
  const output=String(result.output);
  expect(output.endsWith('\n')).toBe(true);
  expect(output.trimEnd().split('\n').sort()).toEqual(['a','a','b','c']);
});
