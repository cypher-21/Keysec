import {expect,it} from 'vitest';
import { cleanPrompt, jsonToTOON, toonToJSON, analyzeLog, generateYARARule } from '@/toolkits/ai/utils';

it('round-trips nested and mixed TOON values, including legacy tables and empty roots',()=>{
  for (const data of [
    {array:[{},['a,b','true','','123'],null],['__proto__']:{x:1},unicode:'🙂\ntext'},
    [{name:'Alice',id:1},{name:'zero',id:'0'}],{},[],42,
  ]) expect(JSON.parse(toonToJSON(jsonToTOON(JSON.stringify(data))))).toEqual(data);
  expect(JSON.parse(toonToJSON('clients[1]\n{name}:\nAlice'))).toEqual({clients:[{name:'Alice'}]});
  expect(()=>toonToJSON('clients[2]{name}:\n  Alice')).toThrow();
  expect(()=>jsonToTOON('{"id":9007199254740993}')).toThrow(/numeric range/);
  expect(()=>toonToJSON('rate: 0.123456789012345678901')).toThrow(/numeric range/);
});

it('retains CRLF, nested fence markers and whitespace in protected prompt sections',()=>{
  const block='~~~~txt\r\n  a    \r\n~~~\r\n\r\n\r\n~~~~\r\n';
  expect(cleanPrompt('  alpha   beta \r\n'+block+'tail   text')).toBe('  alpha beta\r\n'+block+'tail text');
  expect(cleanPrompt('~~~txt\n  value  \n')).toBe('~~~txt\n  value  \n');
});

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
