import { gzipSync, deflateSync, deflateRawSync, brotliCompressSync } from 'node:zlib';
import type { Tool } from '@/core/types';
import { defaultInputs } from '@/core/input-validation';

const text: Record<string,string> = {
  'hash-identifier':'900150983cd24fb0d6963f7d28e17f72', 'base64-decode':'SGVsbG8=', 'url-decode':'Hello%20world', 'hex-decode':'48 65 6c 6c 6f', 'html-decode':'&lt;test&gt;', 'binary-decode':'01001000 01101001', 'ascii-decode':'72 105', 'decimal-decode':'72 105','octal-decode':'110 151','morse-code-decode':'.... ..', 'base32-decode':'JBUQ====','base85-decode':'87cURDZ','base36-decode':'EAX','base58check-decode':'3vQB7B6MrGQZaxCuFg4oh', 'base-n-decode':'ff', 'brainfuck-decode':'++++++++[>++++++++<-]>+.', 'unicode-decode':'U+0048 U+0069', 'uudecode':'begin 644 test\n#0V%T\n`\nend','quoted-printable-decode':'hello=20world',
  'hex-to-bytes':'4869','bytes-to-hex':'4869','bytes-to-base64':'4869','bytes-to-utf8':'4869',
  'polybius-decode':'23 24','a1z26-decode':'8 9','xor-brute-force':'48656c6c6f','playfair-decrypt':'BMODZBXDNABEKUDMUIXMMOUVIF',
  'jwt-decode':'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2ln',
  'yaml-to-json':'name: Alice\nage: 30','xml-to-json':'<root><name>Alice</name></root>','xml-format':'<root><name>Alice</name></root>','csv-to-json':'name,age\nAlice,30','toml-to-json':'name = "Alice"\nage = 30',
  'json-to-csv':'[{"name":"Alice","age":30}]','json-to-yaml':'{"name":"Alice","age":30}','json-to-xml':'{"name":"Alice"}','json-formatter':'{"name":"Alice"}','json-validator':'{"name":"Alice"}','json-to-typescript':'{"name":"Alice"}',
  'bitcoin-validator':'1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa','ethereum-validator':'0x52908400098527886E0F7030069857D2E4169EE7','solana-validator':'11111111111111111111111111111111','mnemonic-validator':'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
  'code-minifier':'const sum = (a, b) => a + b;','code-beautifier':'const sum=(a,b)=>a+b;','json-schema-validator':'{"name":"Alice"}','regex-explainer':'^[a-z]+$','ini-parser':'[app]\nname=KeySec','env-parser':'NAME=KeySec','unix-timestamp':'1704067200','sql-formatter':'select name from users where id = 1',
  'boolean-algebra':'A AND B','number-base-converter':'255',
  'url-parser':'https://example.com/path?key=value','url-builder':'example.com','http-request-builder':'https://example.com/api','ipv6-validator':'2001:db8::1','cidr-calculator':'192.168.1.0/24','cidr-expander':'192.168.1.0/30','ip-to-binary':'192.168.1.1','ip-to-decimal':'192.168.1.1','private-ip-check':'192.168.1.1','mac-lookup':'00:1A:2B:3C:4D:5E','mac-converter':'00:1A:2B:3C:4D:5E','dns-record-parser':'192.168.1.1','email-validator':'alice@example.com','domain-validator':'example.com','user-agent-parser':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36','content-type-lookup':'jpg',
  'extract-emails':'Contact alice@example.com','regex-tester':'hello 123','flag-extractor':'flag{test}','find-replace':'hello world','log-analyzer':'2024-01-01 ERROR Connection from 192.168.1.1','guided-decode':'SGVsbG8=','forensic-timestamp':'1704067200','ioc-extractor':'https://example.com/a 192.168.1.1 CVE-2024-1234','indicator-defang':'https://example.com','email-header-analyzer':'From: alice@example.com\r\nTo: bob@example.org\r\nSubject: Test\r\n\r\n','har-inspector':'{"log":{"entries":[{"request":{"method":"GET","url":"https://example.com/a"},"response":{"status":200},"time":12}]}}','sigma-structure-check':'title: Test\nlogsource:\n  product: windows\ndetection:\n  selection:\n    EventID: 1\n  condition: selection',
  'json-to-toml':'{"name":"Alice","age":30}',
  'yaml-to-xml':'name: Alice\nage: 30','yaml-to-csv':'name: Alice\nage: 30','yaml-to-toml':'name: Alice\nage: 30','yaml-validator':'name: Alice\nage: 30',
  'xml-to-yaml':'<root><name>Alice</name></root>','xml-to-csv':'<root><name>Alice</name></root>','xml-to-toml':'<root><name>Alice</name></root>','xml-validator':'<root><name>Alice</name></root>',
  'csv-to-yaml':'name,age\nAlice,30','csv-to-xml':'name,age\nAlice,30','csv-to-toml':'name,age\nAlice,30','csv-validator':'name,age\nAlice,30',
  'toml-to-yaml':'name = "Alice"\nage = 30','toml-to-xml':'name = "Alice"\nage = 30','toml-to-csv':'name = "Alice"\nage = 30','toml-validator':'name = "Alice"\nage = 30',
  'protobuf-decode':'08960112026869','cbor-decode':'a161616162','msgpack-decode':'81a16101','asn1-decode':'300702012a0c026869',
  'luhn-validator':'4111 1111 1111 1111','iban-validator':'GB29NWBK60161331926819','datetime-parser':'2024-01-15T10:30:00Z','factorize-number':'323'};
const overrides:Record<string,Record<string,unknown>> = {
  'hash-verify':{text:'abc',hash:'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'},
  'base-n-encode':{number:'255'},'hill-cipher-encrypt':{text:'HELP',matrix:'3 3\n2 5'},'hill-cipher-decrypt':{text:'HIAT',matrix:'3 3\n2 5'},
  'aes-encrypt':{key:'0123456789abcdef',iv:'00000000000000000000000000000000'},'des-encrypt':{key:'12345678',iv:'0000000000000000'},
  'json-schema-validator':{schema:'{"type":"object","required":["name"]}'},'regex-tester':{pattern:'[a-z]+'},'find-replace':{find:'world',replace:'KeySec'},
  'rsa-validator':{p:'61',q:'53',e:'17'},'matrix-calculator':{matrixA:'1 2\n3 4',matrixB:'5 6\n7 8'},'big-number-calculator':{a:'12345678901234567890',b:'10'},'modular-arithmetic':{a:'17',b:'5'},'bitwise-calculator':{a:'255',b:'15'},
  
  'levenshtein-distance':{string1:'kitten',string2:'sitting'},'yara-helper':{ruleName:'Fixture',stringPatterns:'test.exe'}};
export function fixtureInputs(tool: Tool) {
  const inputs=defaultInputs(tool);
  for(const field of tool.inputs) {
    if(inputs[field.name] === '' && field.required) inputs[field.name]= field.type === 'number' ? Math.max(field.min??1,1) : field.type === 'select' ? field.options?.[0]?.value : field.type === 'file' ? new File(['Hello fixture 123'], 'fixture.txt',{type:'text/plain'}) : field.name==='key'?'KEY':field.name==='pattern'?'[a-z]+':'Hello world';
  }
  if(tool.primaryInput) inputs[tool.primaryInput]=text[tool.id] ?? tool.example ?? inputs[tool.primaryInput] ?? 'Hello world';
  if(tool.primaryInput && inputs[tool.primaryInput]==='') inputs[tool.primaryInput]='Hello world';
  if(tool.category==='hash') inputs.text='abc';
  if(tool.id==='hash-identifier') inputs.text=text[tool.id];
  const compress:Record<string,()=>Buffer>={'gzip-decompress':()=>gzipSync('Hello world'),'zlib-inflate':()=>deflateSync('Hello world'),'raw-inflate':()=>deflateRawSync('Hello world'),'brotli-decompress':()=>brotliCompressSync('Hello world')};
  if(compress[tool.id]) inputs.text=compress[tool.id]().toString('base64');
  return {...inputs,...overrides[tool.id]};
}
