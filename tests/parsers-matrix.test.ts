import { describe, it, expect } from 'vitest';
import { FormatConverters } from '@/toolkits/parsers/utils';
import { parsersTools } from '@/toolkits/parsers/tools';
import { executeTool } from '@/core/execution';

const parse = (format: Parameters<typeof FormatConverters.parseValue>[0], text: string) =>
  FormatConverters.parseValue(format, text);

describe('parsers conversion matrix', () => {
  it('registers every directed pair plus YAML/TOML/XML/CSV validators', () => {
    const ids = new Set(parsersTools.map((t) => t.id));
    for (const id of [
      'json-to-toml', 'yaml-to-xml', 'xml-to-yaml', 'yaml-to-csv', 'csv-to-yaml',
      'yaml-to-toml', 'toml-to-yaml', 'xml-to-csv', 'csv-to-xml', 'xml-to-toml',
      'toml-to-xml', 'csv-to-toml', 'toml-to-csv',
      'yaml-validator', 'toml-validator', 'xml-validator', 'csv-validator',
    ]) {
      expect(ids.has(id), `${id} is not registered`).toBe(true);
    }
  });

  it('JSON <-> TOML round-trips values and wraps arrays under rows', () => {
    const toml = FormatConverters.convertFormat('{"name":"Alice","age":30}', 'json', 'toml');
    expect(parse('toml', toml)).toEqual({ name: 'Alice', age: 30 });
    const wrapped = FormatConverters.convertFormat('[{"name":"Alice"}]', 'json', 'toml');
    expect(parse('toml', wrapped)).toEqual({ rows: [{ name: 'Alice' }] });
    expect(parse('json', FormatConverters.convertFormat(toml, 'toml', 'json'))).toEqual({ name: 'Alice', age: 30 });
  });

  it('YAML <-> XML keeps element text as strings', () => {
    const xml = FormatConverters.convertFormat('name: Alice\nage: 30', 'yaml', 'xml');
    const parsedXml = parse('xml', xml) as { root: Record<string, unknown> };
    expect(parsedXml.root.name).toBe('Alice');
    expect(parsedXml.root.age).toBe('30');
    const yaml = FormatConverters.convertFormat('<root><name>Alice</name><age>30</age></root>', 'xml', 'yaml');
    expect(parse('yaml', yaml)).toEqual({ root: { name: 'Alice', age: '30' } });
  });

  it('YAML <-> CSV converts row objects with inferred types', () => {
    const csv = FormatConverters.convertFormat('- name: Alice\n  age: 30\n- name: Bob\n  age: 25', 'yaml', 'csv');
    expect(parse('csv', csv)).toEqual([{ name: 'Alice', age: 30 }, { name: 'Bob', age: 25 }]);
    const yaml = FormatConverters.convertFormat('name,age\nAlice,30', 'csv', 'yaml');
    expect(parse('yaml', yaml)).toEqual([{ name: 'Alice', age: 30 }]);
  });

  it('YAML <-> TOML keeps native types', () => {
    expect(parse('toml', FormatConverters.convertFormat('name: Alice\nage: 30', 'yaml', 'toml'))).toEqual({ name: 'Alice', age: 30 });
    expect(parse('yaml', FormatConverters.convertFormat('name = "Alice"\nage = 30', 'toml', 'yaml'))).toEqual({ name: 'Alice', age: 30 });
  });

  it('XML <-> CSV and XML <-> TOML convert through row/root objects', () => {
    expect(FormatConverters.convertFormat('<root><name>Alice</name></root>', 'xml', 'csv')).toContain('Alice');
    const xml = FormatConverters.convertFormat('name,age\nAlice,30', 'csv', 'xml');
    const parsedXml = parse('xml', xml) as { root: { item: Record<string, unknown> } };
    expect(parsedXml.root.item.name).toBe('Alice');
    expect(parsedXml.root.item.age).toBe('30');
    expect(parse('toml', FormatConverters.convertFormat('<root><name>Alice</name></root>', 'xml', 'toml'))).toEqual({ root: { name: 'Alice' } });
    const fromToml = FormatConverters.convertFormat('name = "Alice"\nage = 30', 'toml', 'xml');
    const parsedTomlXml = parse('xml', fromToml) as { root: Record<string, unknown> };
    expect(parsedTomlXml.root.name).toBe('Alice');
    expect(parsedTomlXml.root.age).toBe('30');
  });

  it('headerless CSV rows (arrays) still serialize to valid XML', () => {
    const xml = FormatConverters.convertFormat('a,b\n1,2', 'csv', 'xml', { hasHeader: false });
    expect(xml).toContain('<value>a</value>');
    expect(() => FormatConverters.parseValue('xml', xml)).not.toThrow();
  });

  it('CSV <-> TOML wraps rows; TOML table arrays flatten to CSV cells', () => {
    expect(parse('toml', FormatConverters.convertFormat('name,age\nAlice,30', 'csv', 'toml'))).toEqual({ rows: [{ name: 'Alice', age: 30 }] });
    expect(FormatConverters.convertFormat('[[rows]]\nname = "Alice"\nage = 30', 'toml', 'csv')).toContain('Alice');
  });

  it('rejects malformed source input instead of producing partial output', () => {
    expect(() => FormatConverters.convertFormat('{', 'json', 'toml')).toThrow();
    expect(() => FormatConverters.convertFormat('<root><x></root>', 'xml', 'yaml')).toThrow();
    expect(() => FormatConverters.convertFormat('a = 1\na = 2', 'toml', 'csv')).toThrow();
  });
});

describe('format validators', () => {
  it('accept valid documents and return normalized formatting', () => {
    expect(FormatConverters.validateYaml('name: Alice\n').valid).toBe(true);
    expect(parse('yaml', FormatConverters.validateYaml('name: Alice\n').formatted!)).toEqual({ name: 'Alice' });
    expect(FormatConverters.validateToml('name = "Alice"\n').valid).toBe(true);
    expect(FormatConverters.validateXml('<r><p>Hi</p></r>').valid).toBe(true);
    const csv = FormatConverters.validateCsv('name,age\nAlice,30');
    expect(csv.valid).toBe(true);
    expect(csv.formatted).toContain('Alice');
  });

  it('reject malformed documents', () => {
    expect(FormatConverters.validateYaml('value: [\n').valid).toBe(false);
    expect(FormatConverters.validateToml('a = 1\na = 2\n').valid).toBe(false);
    expect(FormatConverters.validateXml('<r></x>').valid).toBe(false);
    expect(FormatConverters.validateCsv('sku,label\n"unclosed').valid).toBe(false);
  });

  it('validator tools throw on invalid input and return formatted output on valid input', async () => {
    const tool = parsersTools.find((t) => t.id === 'yaml-validator')!;
    const good = await executeTool(tool, { text: 'name: Alice' });
    expect(good.success).toBe(true);
    expect(parse('yaml', String(good.output))).toEqual({ name: 'Alice' });
    const bad = await executeTool(tool, { text: 'value: [' });
    expect(bad.success).toBe(false);
  });
});
