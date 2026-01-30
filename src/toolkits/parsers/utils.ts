/**
 * Format conversion utilities
 * All operations are client-side only
 */

import yaml from 'js-yaml';
import Papa from 'papaparse';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

export class FormatConverters {
  /**
   * Convert JSON to YAML
   */
  static jsonToYaml(jsonString: string): string {
    try {
      const obj = JSON.parse(jsonString);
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
      const obj = yaml.load(yamlString);
      return JSON.stringify(obj, null, pretty ? 2 : 0);
    } catch (error) {
      throw new Error(`YAML to JSON conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert JSON to XML
   */
  static jsonToXml(jsonString: string, rootName: string = 'root'): string {
    try {
      const obj = JSON.parse(jsonString);
      const builder = new XMLBuilder({
        format: true,
        ignoreAttributes: false,
        suppressEmptyNode: true
      });

      // Wrap in root element if not already wrapped
      const wrapped = typeof obj === 'object' && !Array.isArray(obj) && Object.keys(obj).length === 1
        ? obj
        : { [rootName]: obj };

      return builder.build(wrapped);
    } catch (error) {
      throw new Error(`JSON to XML conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert XML to JSON
   */
  static xmlToJson(xmlString: string, pretty: boolean = true): string {
    try {
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        textNodeName: '#text',
        parseAttributeValue: true
      });

      const obj = parser.parse(xmlString);
      return JSON.stringify(obj, null, pretty ? 2 : 0);
    } catch (error) {
      throw new Error(`XML to JSON conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Convert CSV to JSON
   */
  static csvToJson(csvString: string, hasHeader: boolean = true, pretty: boolean = true): string {
    try {
      const result = Papa.parse(csvString, {
        header: hasHeader,
        skipEmptyLines: true,
        dynamicTyping: true
      });

      if (result.errors.length > 0) {
        throw new Error(result.errors[0].message);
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
      const data = JSON.parse(jsonString);

      // Handle single object by wrapping in array
      let arrayData = data;
      if (!Array.isArray(data)) {
        if (typeof data === 'object' && data !== null) {
          arrayData = [data];
        } else {
          throw new Error('JSON must be an object or array of objects');
        }
      }

      const csv = Papa.unparse(arrayData, {
        header: includeHeader,
        quotes: true
      });

      return csv;
    } catch (error) {
      throw new Error(`JSON to CSV conversion failed: ${(error as Error).message}`);
    }
  }

  /**
   * Parse TOML (basic implementation)
   */
  static parseTOML(tomlString: string): string {
    try {
      const lines = tomlString.split('\n');
      type BasicValue = string | number | boolean;
      const result: Record<string, unknown> = {};
      let currentSection: Record<string, BasicValue> = {};
      let currentSectionName = '';

      for (let line of lines) {
        line = line.trim();

        // Skip comments and empty lines
        if (!line || line.startsWith('#')) continue;

        // Section headers
        if (line.startsWith('[') && line.endsWith(']')) {
          currentSectionName = line.slice(1, -1);
          currentSection = {};
          (result as Record<string, unknown>)[currentSectionName] = currentSection;
          continue;
        }

        // Key-value pairs
        const eqIndex = line.indexOf('=');
        if (eqIndex > 0) {
          const key = line.slice(0, eqIndex).trim();
          let value: BasicValue | string = line.slice(eqIndex + 1).trim();

          // Remove quotes
          if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }
          // Parse numbers
          else if (!isNaN(Number(value))) {
            value = Number(value);
          }
          // Parse booleans
          else if (value === 'true' || value === 'false') {
            value = value === 'true';
          }

          currentSection[key] = value;
        }
      }

      return JSON.stringify(result, null, 2);
    } catch (error) {
      throw new Error(`TOML parsing failed: ${(error as Error).message}`);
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
      const obj = JSON.parse(jsonString);
      return JSON.stringify(obj, null, pretty ? indent : 0);
    } catch (error) {
      throw new Error(`JSON formatting failed: ${(error as Error).message}`);
    }
  }

  /**
   * Validate JSON
   */
  static validateJSON(jsonString: string): { valid: boolean; error?: string; formatted?: string } {
    try {
      const obj = JSON.parse(jsonString);
      return {
        valid: true,
        formatted: JSON.stringify(obj, null, 2)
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

      const getType = (value: unknown): string => {
        if (value === null) return 'null';
        if (Array.isArray(value)) {
          if (value.length === 0) return 'any[]';
          return `${getType(value[0])}[]`;
        }
        if (typeof value === 'object') return interfaceName;
        return typeof value;
      };

      const generateInterface = (obj: Record<string, unknown>, name: string): string => {
        let result = `interface ${name} {\n`;

        for (const [key, value] of Object.entries(obj)) {
          const type = getType(value);
          result += `  ${key}: ${type};\n`;
        }

        result += '}\n';
        return result;
      };

      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        return generateInterface(obj as Record<string, unknown>, interfaceName);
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
    return jsonString
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  }

  /**
   * Unescape JSON string
   */
  static unescapeJSON(escapedString: string): string {
    return escapedString
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\\\/g, '\\');
  }
}
