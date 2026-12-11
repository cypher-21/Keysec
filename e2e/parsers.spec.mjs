import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const largeJson = '{"id":9007199254740993,"label":"\\u0041","value":1.00}';
const formatted = '{\n  "id": 9007199254740993,\n  "label": "\\u0041",\n  "value": 1.00\n}';
const detection = [{type:'JSON', confidence:100, details:'JSON Object', suggestedTool:'json-formatter'}];

const cases = [
  {id:'json-to-yaml', input:'{"enabled":false}', output:'enabled: false\n', invalid:'{'},
  {id:'yaml-to-json', input:'date: 2020-01-01\nenabled: false', output:'{"date":"2020-01-01","enabled":false}', uncheck:['Pretty Print'], invalid:'value: ['},
  {id:'json-to-xml', input:'{"item":"A&B"}', fields:{'Root Element Name':'catalog'}, output:'<catalog>\n  <item>A&amp;B</item>\n</catalog>\n', invalid:'{'},
  {id:'xml-to-json', input:'<row id="007"><zip>00123</zip></row>', output:'{"row":{"zip":"00123","@_id":"007"}}', uncheck:['Pretty Print'], invalid:'<row><x></row>'},
  {id:'json-to-csv', input:'[{"item":{"id":1},"sku":"00123"}]', output:'"{""id"":1}","00123"', uncheck:['Include Header Row'], invalid:'[1]'},
  {id:'csv-to-json', input:'sku,label\n00123,"a,b"', output:'[{"sku":"00123","label":"a,b"}]', uncheck:['Infer numbers, booleans and dates','Pretty Print'], invalid:'sku,label\n"unclosed'},
  {id:'toml-to-json', input:'[build]\nactive = false', output:JSON.stringify({build:{active:false}}, null, 2), invalid:'a=1\na=2'},
  {id:'json-formatter', input:largeJson, output:formatted.replace(/^  /gm, '    '), select:['2 spaces','4 spaces'], invalid:'[1,]'},
  {id:'json-validator', input:largeJson, output:formatted, invalid:'{"a":}'},
  {id:'json-to-typescript', input:'{"a-b":[1,"x"]}', fields:{'Interface Name':'Item'}, output:'interface Item {\n  "a-b": Array<number | string>;\n}\n', invalid:'[1,2]'},
  {id:'json-escape', input:'one\\n\\n---\\nC:\\\\data', output:'one\n\n---\nC:\\data', select:['Escape','Unescape'], invalid:'\\q'},
  {id:'xml-format', input:'<r><p>Hello <b>reader</b>!</p><code>  one\n  two  </code></r>', output:'<r>\n  <p>Hello <b>reader</b>!</p>\n  <code>  one\n  two  </code>\n</r>', invalid:'<r></x>'},
  {id:'data-type-detect', input:'{"a":false}', output:JSON.stringify(detection, null, 2), invalid:''},
  {id:'json-to-toml', input:'{"name":"Alice","age":30}', output:'name = "Alice"\nage = 30\n', invalid:'{'},
  {id:'yaml-to-xml', input:'name: Alice\nage: 30', output:'<root>\n  <name>Alice</name>\n  <age>30</age>\n</root>\n', invalid:'value: ['},
  {id:'xml-to-yaml', input:'<root><name>Alice</name></root>', output:'root:\n  name: Alice\n', invalid:'<root><x></root>'},
  {id:'yaml-to-csv', input:'- name: Alice\n  age: 30', output:'"name","age"\r\n"Alice","30"', invalid:'value: ['},
  {id:'csv-to-yaml', input:'name,age\nAlice,30', output:'- name: Alice\n  age: 30\n', invalid:'sku,label\n"unclosed'},
  {id:'yaml-to-toml', input:'name: Alice\nage: 30', output:'name = "Alice"\nage = 30\n', invalid:'value: ['},
  {id:'toml-to-yaml', input:'name = "Alice"\nage = 30', output:'name: Alice\nage: 30\n', invalid:'a = 1\na = 2'},
  {id:'xml-to-csv', input:'<root><name>Alice</name></root>', output:'"root"\r\n"{""name"":""Alice""}"', invalid:'<root><x></root>'},
  {id:'csv-to-xml', input:'name,age\nAlice,30', output:'<root>\n  <item>\n    <name>Alice</name>\n    <age>30</age>\n  </item>\n</root>\n', invalid:'sku,label\n"unclosed'},
  {id:'xml-to-toml', input:'<root><name>Alice</name></root>', output:'[root]\nname = "Alice"\n', invalid:'<root><x></root>'},
  {id:'toml-to-xml', input:'name = "Alice"\nage = 30', output:'<root>\n  <name>Alice</name>\n  <age>30</age>\n</root>\n', invalid:'a = 1\na = 2'},
  {id:'csv-to-toml', input:'name,age\nAlice,30', output:'[[rows]]\nname = "Alice"\nage = 30\n', invalid:'sku,label\n"unclosed'},
  {id:'toml-to-csv', input:'[[rows]]\nname = "Alice"\nage = 30', output:'"rows"\r\n"[{""name"":""Alice"",""age"":30}]"', invalid:'a = 1\na = 2'},
  {id:'yaml-validator', input:'name: Alice\nage: 30', output:'name: Alice\nage: 30\n', invalid:'value: ['},
  {id:'toml-validator', input:'name = "Alice"\nage = 30', output:'name = "Alice"\nage = 30\n', invalid:'a = 1\na = 2'},
  {id:'xml-validator', input:'<r><p>Hi</p></r>', output:'<r>\n  <p>Hi</p>\n</r>', invalid:'<r></x>'},
  {id:'csv-validator', input:'name,age\nAlice,30', output:'name,age\r\nAlice,30', invalid:'sku,label\n"unclosed'},
  {id:'protobuf-decode', input:'08960112026869', output:'[\n  {\n    "field": 1,\n    "wire": 0,\n    "value": 150\n  },\n  {\n    "field": 2,\n    "wire": 2,\n    "value": "hi"\n  }\n]', invalid:'zz'},
  {id:'cbor-decode', input:'a161616162', output:'{\n  "a": "b"\n}', invalid:'82'},
  {id:'msgpack-decode', input:'81a16101', output:'{\n  "a": 1\n}', invalid:'zz'},
  {id:'asn1-decode', input:'300702012a0c026869', output:'{\n  "tag": "SEQUENCE",\n  "length": 7,\n  "children": [\n    {\n      "tag": "INTEGER",\n      "length": 1,\n      "value": "42"\n    },\n    {\n      "tag": "UTF8String",\n      "length": 2,\n      "value": "hi"\n    }\n  ]\n}', invalid:'300702012a'},
];

for (const fixture of cases) {
  test('Parser review: ' + fixture.id, async ({page}) => {
    test.info().annotations.push({type:'catalog-tool', description:fixture.id});
    if (fixture.uncheck || fixture.fields) await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/' + fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    const input = page.locator('textarea').first();
    for (const [label,value] of Object.entries(fixture.fields ?? {})) {
      await page.getByLabel(label, {exact:true}).fill(value);
    }
    for (const label of fixture.uncheck ?? []) {
      await page.getByRole('checkbox', {name:label, exact:true}).uncheck();
    }
    if (fixture.select) {
      await page.getByRole('button',{name:fixture.select[0],exact:true}).click();
      await page.getByRole('option',{name:fixture.select[1],exact:true}).click();
    }
    await input.fill(fixture.input);
    const preview = page.locator('pre').last();
    await expect.poll(()=>preview.textContent()).toBe(fixture.output);
    const pending = page.waitForEvent('download');
    const download = page.getByRole('button',{name:'Download',exact:true});
    await download.click();
    expect(await readFile(await (await pending).path())).toEqual(Buffer.from(fixture.output));
    await input.fill(fixture.invalid);
    await expect(download).toHaveCount(0);
    await expect(preview).toHaveCount(0);
    await input.fill(fixture.input);
    await expect.poll(()=>preview.textContent()).toBe(fixture.output);
    if (fixture.id === 'xml-to-json') {
      await page.getByRole('checkbox',{name:'Preserve node order'}).check();
      await input.fill('<p>A<b>B</b>C</p>');
      await expect.poll(()=>preview.textContent()).toBe('[{"p":[{"#text":"A"},{"b":[{"#text":"B"}]},{"#text":"C"}]}]');
    }
  });
}
