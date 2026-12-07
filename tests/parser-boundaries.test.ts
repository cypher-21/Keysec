import { expect, it } from 'vitest';
import { FormatConverters } from '@/toolkits/parsers/utils';
import { ParseUtils } from '@/lib/parse';

it('changes only layout in JSON formatting and minification', () => {
  const source = '{"v":-0,"v":1e999,"n":9007199254740993,"a":[{},[],{"x":"\\u0061"}]}';
  expect(ParseUtils.minifyJson(ParseUtils.formatJson(source, 8))).toBe(source);
  expect(FormatConverters.validateJSON(source).formatted).toBe(ParseUtils.formatJson(source));
});

it('preserves protected XML content and rejects documents with multiple roots', () => {
  const source = '<r xml:space="preserve"> <b>ok</b>  <![CDATA[a\n  b]]> </r>';
  expect(ParseUtils.formatXml(source)).toBe(source);
  expect(()=>FormatConverters.xmlToJson('<a/><b/>')).toThrow();
  expect(JSON.parse(FormatConverters.xmlToJson('<p>A<b>B</b>C</p>', false, true))).toEqual([
    {p:[{'#text':'A'}, {b:[{'#text':'B'}]}, {'#text':'C'}]},
  ]);
  expect(FormatConverters.jsonToXml('[1,2]', 'items').trim()).toBe('<items>\n  <item>1</item>\n  <item>2</item>\n</items>');
});

it('reports missing values and unrepresentable numbers during format conversion', () => {
  expect(()=>FormatConverters.jsonToTypeScript('{"id":1}', 'class')).toThrow(/interface name/);
  expect(()=>FormatConverters.yamlToJson('# comment only')).toThrow(/no document value/);
  expect(()=>FormatConverters.yamlToJson('cost: .inf')).toThrow(/non-finite/);
  expect(()=>FormatConverters.parseTOML('id=9007199254740993')).toThrow(/exact conversion/);
  expect(()=>FormatConverters.jsonToCsv('[{"id":9007199254740993}]')).toThrow(/exact conversion/);
});
