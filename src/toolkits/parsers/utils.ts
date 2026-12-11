/**
 * Format conversion utilities
 * All operations are client-side only
 */

import { ParseUtils } from '@/lib/parse';
import yaml from 'js-yaml';
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';
import Papa from 'papaparse';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

const reservedTypeNames = new Set((
  'break case catch class const continue debugger default delete do else enum export extends false finally for ' +
  'function if import in instanceof new null return super switch this throw true try typeof var void while with ' +
  'implements interface let package private protected public static yield await ' +
  'any bigint boolean never number object string symbol unknown undefined'
).split(' '));

export type ParserFormat = 'json' | 'yaml' | 'xml' | 'csv' | 'toml';

export interface ParseOptions { hasHeader?: boolean; inferTypes?: boolean }
export interface SerializeOptions { rootName?: string; includeHeader?: boolean }

function jsonValue(_key: string, value: unknown) {
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('JSON cannot represent a non-finite number');
  if (typeof value === 'bigint' || (typeof value === 'number' && Number.isInteger(value) && !Number.isSafeInteger(value))) {
    throw new Error('Integer exceeds the exact conversion range. Quote the value to preserve its digits.');
  }
  return value;
}

export class FormatConverters {
  /**
   * Convert JSON to YAML
   */
  static jsonToYaml(jsonString: string): string {
    try {
      const obj = JSON.parse(jsonString, jsonValue);
      return yaml.dump(obj, { indent: 2, lineWidth: -1 });
    } catch (error) {
      throw new Error(`JSON to YAML conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert YAML to JSON
   */
  static yamlToJson(yamlString: string, pretty: boolean = true): string {
    try {
      if (yamlString.split(/\r?\n/).every(line => /^\s*(?:#.*)?$/.test(line))) {
        throw new Error('YAML contains no document value');
      }
      const obj = yaml.load(yamlString, { schema: yaml.CORE_SCHEMA });
      if (obj === undefined) throw new Error('YAML contains no document value');
      return JSON.stringify(obj, jsonValue, pretty ? 2 : 0);
    } catch (error) {
      throw new Error(`YAML to JSON conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert JSON to XML
   */
  static jsonToXml(jsonString: string, rootName: string = 'root'): string {
    try {
      const obj = JSON.parse(jsonString, jsonValue);
      const builder = new XMLBuilder({
        format: true,
        ignoreAttributes: false,
        suppressEmptyNode: true
      });

      // Wrap in root element if not already wrapped
      const keys = obj && typeof obj === 'object' ? Object.keys(obj) : [];
      const useExistingRoot = rootName === 'root' && keys.length === 1 && !Array.isArray(obj)
        && !Array.isArray(obj[keys[0]]) && !keys[0].startsWith('@_') && keys[0] !== '#text';
      const wrapped = useExistingRoot ? obj : { [rootName]: Array.isArray(obj) ? { item: obj } : obj };

      const output = builder.build(wrapped);
      ParseUtils.parseXmlDocument(output);
      return output;
    } catch (error) {
      throw new Error(`JSON to XML conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert XML to JSON
   */
  static xmlToJson(xmlString: string, pretty: boolean = true, preserveOrder = false): string {
    try {
      const parser = new XMLParser({
        preserveOrder,
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        textNodeName: '#text',
        parseAttributeValue: false,
        parseTagValue: false,
        trimValues: false
      });

      ParseUtils.parseXmlDocument(xmlString);
      const obj = parser.parse(xmlString);
      return JSON.stringify(obj, jsonValue, pretty ? 2 : 0);
    } catch (error) {
      throw new Error(`XML to JSON conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert CSV to JSON
   */
  static csvToJson(csvString: string, hasHeader: boolean = true, pretty: boolean = true, inferTypes = true): string {
    try {
      const result = Papa.parse(csvString, {
        header: hasHeader,
        skipEmptyLines: true,
        dynamicTyping: inferTypes
      });

      const error = result.errors.find(issue => issue.code !== 'UndetectableDelimiter');
      if (error) {
        throw new Error(error.message);
      }

      return JSON.stringify(result.data, null, pretty ? 2 : 0);
    } catch (error) {
      throw new Error(`CSV to JSON conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert JSON to CSV
   */
  static jsonToCsv(jsonString: string, includeHeader: boolean = true): string {
    try {
      const data = JSON.parse(jsonString, jsonValue);

      // Handle single object by wrapping in array
      let arrayData = data;
      if (!Array.isArray(data)) {
        if (typeof data === 'object' && data !== null) {
          arrayData = [data];
        } else {
          throw new Error('JSON must be an object or array of objects');
        }
      }

      if (!arrayData.every((row: unknown) => row !== null && typeof row === 'object' && !Array.isArray(row))) {
        throw new Error('CSV rows must be objects');
      }
      const columns = [...new Set<string>(arrayData.flatMap((row: object) => Object.keys(row)))];
      const rows = arrayData.map((row: Record<string, unknown>) => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [key, value !== null && typeof value === 'object' ? JSON.stringify(value) : value])
      ));
      const csv = Papa.unparse(rows, {
        columns: columns.length ? columns : undefined,
        header: includeHeader,
        quotes: true
      });

      return csv;
    } catch (error) {
      throw new Error(`JSON to CSV conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Parse TOML tables, arrays and root values
   */
  static parseTOML(tomlString: string): string {
    try {
      return JSON.stringify(parseToml(tomlString, { integersAsBigInt: 'asNeeded' }), jsonValue, 2);
    } catch (error) {
      throw new Error(`TOML parsing failed: ${(error as Error).message}`);
    }
  }

  /** Parse any supported format into a plain JavaScript value (matrix conversions go through this). */
  static parseValue(format: ParserFormat, text: string, options: ParseOptions = {}): unknown {
    switch (format) {
      case 'json':
        return JSON.parse(text, jsonValue);
      case 'yaml': {
        if (text.split(/\r?\n/).every(line => /^\s*(?:#.*)?$/.test(line))) throw new Error('YAML contains no document value');
        const value = yaml.load(text, { schema: yaml.CORE_SCHEMA });
        if (value === undefined) throw new Error('YAML contains no document value');
        return value;
      }
      case 'xml': {
        const parser = new XMLParser({
          preserveOrder: false,
          ignoreAttributes: false,
          attributeNamePrefix: '@_',
          textNodeName: '#text',
          parseAttributeValue: false,
          parseTagValue: false,
          trimValues: false
        });
        ParseUtils.parseXmlDocument(text);
        return parser.parse(text);
      }
      case 'csv': {
        const result = Papa.parse(text, {
          header: options.hasHeader !== false,
          skipEmptyLines: true,
          dynamicTyping: options.inferTypes !== false
        });
        const error = result.errors.find(issue => issue.code !== 'UndetectableDelimiter');
        if (error) throw new Error(error.message);
        return result.data;
      }
      case 'toml':
        return parseToml(text, { integersAsBigInt: 'asNeeded' });
    }
  }

  /** Serialize a plain JavaScript value to any supported format. */
  static serializeValue(format: ParserFormat, value: unknown, options: SerializeOptions = {}): string {
    switch (format) {
      case 'json':
        return JSON.stringify(value, jsonValue, 2);
      case 'yaml':
        return yaml.dump(value, { indent: 2, lineWidth: -1 });
      case 'xml': {
        const rootName = options.rootName || 'root';
        const builder = new XMLBuilder({ format: true, ignoreAttributes: false, suppressEmptyNode: true });
        const keys = value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value) : [];
        const useExistingRoot = rootName === 'root' && keys.length === 1 && !Array.isArray((value as Record<string, unknown>)[keys[0]])
          && !keys[0].startsWith('@_') && keys[0] !== '#text';
        const wrapped = useExistingRoot ? value : { [rootName]: Array.isArray(value) ? { item: value } : value };
        // Arrays nested inside arrays (e.g. headerless CSV rows) would become invalid numeric tags; wrap them in a value element.
        const clean = (val: unknown): unknown => {
          if (Array.isArray(val)) return val.map(item => Array.isArray(item) ? clean({ value: item }) : clean(item));
          if (val !== null && typeof val === 'object') return Object.fromEntries(Object.entries(val as Record<string, unknown>).map(([key, cell]) => [key, clean(cell)]));
          return val;
        };
        const output = builder.build(clean(wrapped));
        ParseUtils.parseXmlDocument(output);
        return output;
      }
      case 'csv': {
        let arrayData: unknown[] = value as unknown[];
        if (!Array.isArray(value)) {
          if (typeof value === 'object' && value !== null) arrayData = [value];
          else throw new Error('CSV output requires an object or an array of objects');
        }
        if (!arrayData.every((row: unknown) => row !== null && typeof row === 'object' && !Array.isArray(row))) {
          throw new Error('CSV rows must be objects');
        }
        const columns = [...new Set<string>(arrayData.flatMap((row) => Object.keys(row as object)))];
        const rows = arrayData.map((row) => Object.fromEntries(
          Object.entries(row as Record<string, unknown>).map(([key, cell]) => [key, cell !== null && typeof cell === 'object' ? JSON.stringify(cell) : cell])
        ));
        return Papa.unparse(rows, { columns: columns.length ? columns : undefined, header: options.includeHeader !== false, quotes: true });
      }
      case 'toml': {
        // TOML needs a top-level table; wrap arrays as `rows` and scalars as `value` so nothing is silently dropped.
        const table = Array.isArray(value) ? { rows: value }
          : (value !== null && typeof value === 'object' && !(value instanceof Date)) ? value : { value };
        return stringifyToml(table as Record<string, unknown>);
      }
    }
  }

  /** Convert between any two supported formats via a plain JavaScript value. */
  static convertFormat(text: string, from: ParserFormat, to: ParserFormat, parseOptions: ParseOptions = {}, serializeOptions: SerializeOptions = {}): string {
    try {
      return FormatConverters.serializeValue(to, FormatConverters.parseValue(from, text, parseOptions), serializeOptions);
    } catch (error) {
      throw new Error(`${from.toUpperCase()} to ${to.toUpperCase()} conversion failed: ${(error as Error).message}`);
    }
  }

  static validateYaml(yamlString: string): { valid: boolean; error?: string; formatted?: string } {
    try {
      const value = FormatConverters.parseValue('yaml', yamlString);
      return { valid: true, formatted: yaml.dump(value, { indent: 2, lineWidth: -1 }) };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }

  static validateToml(tomlString: string): { valid: boolean; error?: string; formatted?: string } {
    try {
      const value = parseToml(tomlString, { integersAsBigInt: 'asNeeded' });
      return { valid: true, formatted: stringifyToml(value) };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }

  static validateXml(xmlString: string): { valid: boolean; error?: string; formatted?: string } {
    try {
      return { valid: true, formatted: ParseUtils.formatXml(xmlString) };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }

  static validateCsv(csvString: string): { valid: boolean; error?: string; formatted?: string } {
    try {
      const result = Papa.parse(csvString, { header: true, skipEmptyLines: true });
      const error = result.errors.find(issue => issue.code !== 'UndetectableDelimiter');
      if (error) throw new Error(error.message);
      if (!result.meta.fields || result.meta.fields.length === 0) throw new Error('CSV contains no header row');
      return { valid: true, formatted: Papa.unparse(result.data) };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }

  /**
   * Parse INI file
   */
  static parseINI(iniString: string): string {
    try {
      const lines = iniString.split('\n');
      const result: Record<string, Record<string, string>> = {};
      let currentSection: Record<string, string> = {};
      let currentSectionName = 'default';

      for (let line of lines) {
        line = line.trim();

        // Skip comments and empty lines
        if (!line || line.startsWith(';') || line.startsWith('#')) continue;

        // Section headers
        if (line.startsWith('[') && line.endsWith(']')) {
          currentSectionName = line.slice(1, -1);
          currentSection = result[currentSectionName] = {};
          continue;
        }

        // Key-value pairs
        const eqIndex = line.indexOf('=');
        if (eqIndex > 0) {
          const key = line.slice(0, eqIndex).trim();
          let value: string = line.slice(eqIndex + 1).trim();

          // Remove quotes
          if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }

          currentSection[key] = value;
        }
      }

      return JSON.stringify(result, null, 2);
    } catch (error) {
      throw new Error(`INI parsing failed: ${(error as Error).message}`);
    }
  }

  /**
   * Parse .env file
   */
  static parseEnv(envString: string): string {
    try {
      const lines = envString.split('\n');
      const result: Record<string, string> = {};

      for (let line of lines) {
        line = line.trim();

        // Skip comments and empty lines
        if (!line || line.startsWith('#')) continue;

        const eqIndex = line.indexOf('=');
        if (eqIndex > 0) {
          const key = line.slice(0, eqIndex).trim();
          let value = line.slice(eqIndex + 1).trim();

          // Remove quotes
          if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }

          result[key] = value;
        }
      }

      return JSON.stringify(result, null, 2);
    } catch (error) {
      throw new Error(`.env parsing failed: ${(error as Error).message}`);
    }
  }

  /**
   * Format JSON (prettify or minify)
   */
  static formatJSON(jsonString: string, pretty: boolean = true, indent: number = 2): string {
    try {
      return ParseUtils.formatJson(jsonString, pretty ? indent : 0);
    } catch (error) {
      throw new Error(`JSON formatting failed: ${(error as Error).message}`);
    }
  }

  /**
   * Validate JSON
   */
  static validateJSON(jsonString: string): { valid: boolean; error?: string; formatted?: string } {
    try {
      return {
        valid: true,
        formatted: ParseUtils.formatJson(jsonString)
      };
    } catch (error) {
      return {
        valid: false,
        error: (error as Error).message
      };
    }
  }

  /**
   * Convert JSON to TypeScript interface
   */
  static jsonToTypeScript(jsonString: string, interfaceName: string = 'Root'): string {
    try {
      const obj = JSON.parse(jsonString);

      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(interfaceName) || reservedTypeNames.has(interfaceName)) {
        throw new Error('Enter a valid TypeScript interface name, such as Root');
      }
      const member = (key: string) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
      const getType = (value: unknown): string => {
        if (value === null) return 'null';
        if (Array.isArray(value)) {
          const types = [...new Set(value.map(getType))];
          return types.length ? `Array<${types.join(' | ')}>` : 'unknown[]';
        }
        if (typeof value === 'object') {
          return '{ ' + Object.entries(value).map(([key, v]) => `${member(key)}: ${getType(v)};`).join(' ') + ' }';
        }
        return typeof value;
      };
      if (obj && obj !== null && typeof obj === 'object' && !Array.isArray(obj)) {
        const fields = Object.entries(obj).map(([key, value]) => `  ${member(key)}: ${getType(value)};`);
        return [`interface ${interfaceName} {`, ...fields, '}', ''].join('\n');
      }
      throw new Error('Input JSON must be an object at the root');
    } catch (error) {
      throw new Error(`JSON to TypeScript conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Escape JSON string
   */
  static escapeJSON(jsonString: string): string {
    return JSON.stringify(jsonString).slice(1, -1);
  }

  /**
   * Unescape JSON string
   */
  static unescapeJSON(escapedString: string): string {
    return JSON.parse('"' + escapedString + '"');
  }
}
