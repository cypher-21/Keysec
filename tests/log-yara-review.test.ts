import {expect,it} from 'vitest';
import { analyzeLog, generateYARARule } from '@/toolkits/forensics/utils';

it('keeps actual log match counts while bounding exported entries',()=>{
  const results=analyzeLog('event=201 ip=256.0.0.1\rhttps://example.com\rstatus=404\r'+'status=200\r'.repeat(1000),'all');
  expect(results.find(entry=>entry.pattern==='IPv4 Address')).toBeUndefined();
  const status=results.find(entry=>entry.pattern==='HTTP Status Code')!;
  expect(status.matches[0]).toEqual({match:'404',line:3});
  expect(status.count).toBe(1001);
  expect(status.omittedMatches).toBe(1);
});

it('preserves YARA wildcards and rejects malformed patterns and reserved names',()=>{
  expect(generateYARARule({ruleName:'Demo',stringPatterns:['x"y'],hexPatterns:['4d 5a ?? a?']})).toContain('$hex1 = { 4D 5A ?? A? }');
  expect(()=>generateYARARule({ruleName:'Demo',hexPatterns:['4D5']})).toThrow(/whole hex bytes/);
  expect(()=>generateYARARule({ruleName:'rule',stringPatterns:['Demo']})).toThrow(/non-reserved/);
});
