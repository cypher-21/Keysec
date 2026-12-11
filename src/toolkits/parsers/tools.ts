/**
 * Parsers Toolkit - Tool definitions
 * Format conversion tools for JSON, YAML, XML, CSV, INI, TOML, ENV
 */

import { artifactResult } from '@/core/presentation';
import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { FormatConverters } from './utils';
import { decodeProtobuf, decodeCbor, decodeAsn1, parseBinaryInput, toJsonReadyValue } from './binary-formats';
import { decode as msgpackDecode } from '@msgpack/msgpack';
import { ParseUtils } from '@/lib/parse';

export const parsersTools: Tool[] = [
    // JSON <-> YAML
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-to-yaml',
        outputFormat: 'code', outputLanguage: 'yaml',
        name: 'JSON to YAML',
        description: 'Convert JSON data to YAML format',
        category: 'parsers',
        keywords: ['json', 'yaml', 'yml', 'convert', 'transform'],
        recipeCompatible: true,
        inputs: [{ name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            return FormatConverters.jsonToYaml(json);
        }, { timeoutMs: 5000, label: 'JSON to YAML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'yaml-to-json',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'YAML to JSON',
        description: 'Convert YAML data to JSON format',
        category: 'parsers',
        keywords: ['yaml', 'yml', 'json', 'convert', 'transform'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'YAML Input', placeholder: 'Paste YAML here...', required: true, validation: { maxLength: 500000 } },
            { name: 'pretty', type: 'checkbox', label: 'Pretty Print', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const yamlStr = S(inputs.text);
            const pretty = inputs.pretty !== false;
            return FormatConverters.yamlToJson(yamlStr, pretty);
        }, { timeoutMs: 5000, label: 'YAML to JSON' }),
    },

    // JSON <-> XML
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-to-xml',
        outputFormat: 'code', outputLanguage: 'xml',
        name: 'JSON to XML',
        description: 'Convert JSON data to XML format',
        category: 'parsers',
        keywords: ['json', 'xml', 'convert', 'transform'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON here...', required: true, validation: { maxLength: 500000 } },
            { name: 'rootName', type: 'text', label: 'Root Element Name', placeholder: 'root', defaultValue: 'root' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            const rootName = S(inputs.rootName) || 'root';
            return FormatConverters.jsonToXml(json, rootName);
        }, { timeoutMs: 5000, label: 'JSON to XML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xml-to-json',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'XML to JSON',
        description: 'Map XML elements to object keys and repeated elements to arrays. Attributes and text remain strings.',
        category: 'parsers',
        keywords: ['xml', 'json', 'convert', 'transform'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML here...', required: true, validation: { maxLength: 500000 } },
            { name: 'ordered', type: 'checkbox', label: 'Preserve node order', defaultValue: false },
            { name: 'pretty', type: 'checkbox', label: 'Pretty Print', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const xml = S(inputs.text);
            const pretty = inputs.pretty !== false;
            return FormatConverters.xmlToJson(xml, pretty, inputs.ordered === true);
        }, { timeoutMs: 5000, label: 'XML to JSON' }),
    },

    // JSON <-> CSV
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-to-csv',
        name: 'JSON to CSV',
        description: 'Convert JSON array to CSV format',
        category: 'parsers',
        keywords: ['json', 'csv', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'JSON Array', placeholder: 'Paste JSON array here...', required: true, validation: { maxLength: 500000 } },
            { name: 'includeHeader', type: 'checkbox', label: 'Include Header Row', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            const includeHeader = inputs.includeHeader !== false;
            return FormatConverters.jsonToCsv(json, includeHeader);
        }, { timeoutMs: 5000, label: 'JSON to CSV' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'csv-to-json',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'CSV to JSON',
        description: 'Convert CSV data to JSON format',
        category: 'parsers',
        keywords: ['csv', 'json', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'CSV Input', placeholder: 'Paste CSV here...', required: true, validation: { maxLength: 500000 } },
            { name: 'hasHeader', type: 'checkbox', label: 'First Row is Header', defaultValue: true },
            { name: 'inferTypes', type: 'checkbox', label: 'Infer numbers, booleans and dates', defaultValue: true },
            { name: 'pretty', type: 'checkbox', label: 'Pretty Print', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const csv = S(inputs.text);
            const hasHeader = inputs.hasHeader !== false;
            const pretty = inputs.pretty !== false;
            return FormatConverters.csvToJson(csv, hasHeader, pretty, inputs.inferTypes !== false);
        }, { timeoutMs: 5000, label: 'CSV to JSON' }),
    },

    // Config file parsers
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'toml-to-json',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'TOML to JSON',
        description: 'Parse TOML configuration file to JSON',
        category: 'parsers',
        keywords: ['toml', 'json', 'config', 'configuration', 'parse'],
        inputs: [{ name: 'text', type: 'textarea', label: 'TOML Input', placeholder: 'Paste TOML content here...', required: true, validation: { maxLength: 200000 } }],
        execute: async (inputs) => wrapTool(() => {
            const toml = S(inputs.text);
            return FormatConverters.parseTOML(toml);
        }, { timeoutMs: 5000, label: 'TOML to JSON' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-to-toml',
        name: 'JSON to TOML',
        description: 'Convert JSON to TOML. Top-level arrays are stored under a rows array; scalars under a value key.',
        category: 'parsers',
        keywords: ['json', 'toml', 'convert', 'transform', 'config'],
        inputs: [{ name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'json', 'toml'), { timeoutMs: 5000, label: 'JSON to TOML' }),
    },

    // YAML <-> XML / CSV / TOML
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'yaml-to-xml',
        outputFormat: 'code', outputLanguage: 'xml',
        name: 'YAML to XML',
        description: 'Convert YAML data to XML format',
        category: 'parsers',
        keywords: ['yaml', 'yml', 'xml', 'convert', 'transform'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'YAML Input', placeholder: 'Paste YAML here...', required: true, validation: { maxLength: 500000 } },
            { name: 'rootName', type: 'text', label: 'Root Element Name', placeholder: 'root', defaultValue: 'root' },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'yaml', 'xml', {}, { rootName: S(inputs.rootName) || 'root' }), { timeoutMs: 5000, label: 'YAML to XML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xml-to-yaml',
        outputFormat: 'code', outputLanguage: 'yaml',
        name: 'XML to YAML',
        description: 'Map XML elements to YAML. Attributes and text remain strings.',
        category: 'parsers',
        keywords: ['xml', 'yaml', 'yml', 'convert', 'transform'],
        inputs: [{ name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'xml', 'yaml'), { timeoutMs: 5000, label: 'XML to YAML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'yaml-to-csv',
        name: 'YAML to CSV',
        description: 'Convert a YAML array of objects (or single object) to CSV format',
        category: 'parsers',
        keywords: ['yaml', 'yml', 'csv', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'YAML Input', placeholder: 'Paste YAML here...', required: true, validation: { maxLength: 500000 } },
            { name: 'includeHeader', type: 'checkbox', label: 'Include Header Row', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'yaml', 'csv', {}, { includeHeader: inputs.includeHeader !== false }), { timeoutMs: 5000, label: 'YAML to CSV' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'csv-to-yaml',
        outputFormat: 'code', outputLanguage: 'yaml',
        name: 'CSV to YAML',
        description: 'Convert CSV data to YAML format',
        category: 'parsers',
        keywords: ['csv', 'yaml', 'yml', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'CSV Input', placeholder: 'Paste CSV here...', required: true, validation: { maxLength: 500000 } },
            { name: 'hasHeader', type: 'checkbox', label: 'First Row is Header', defaultValue: true },
            { name: 'inferTypes', type: 'checkbox', label: 'Infer numbers, booleans and dates', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'csv', 'yaml', { hasHeader: inputs.hasHeader !== false, inferTypes: inputs.inferTypes !== false }), { timeoutMs: 5000, label: 'CSV to YAML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'yaml-to-toml',
        name: 'YAML to TOML',
        description: 'Convert YAML data to TOML. Top-level arrays are stored under a rows array; scalars under a value key.',
        category: 'parsers',
        keywords: ['yaml', 'yml', 'toml', 'convert', 'transform', 'config'],
        inputs: [{ name: 'text', type: 'textarea', label: 'YAML Input', placeholder: 'Paste YAML here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'yaml', 'toml'), { timeoutMs: 5000, label: 'YAML to TOML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'toml-to-yaml',
        outputFormat: 'code', outputLanguage: 'yaml',
        name: 'TOML to YAML',
        description: 'Convert TOML configuration to YAML format',
        category: 'parsers',
        keywords: ['toml', 'yaml', 'yml', 'convert', 'transform', 'config'],
        inputs: [{ name: 'text', type: 'textarea', label: 'TOML Input', placeholder: 'Paste TOML content here...', required: true, validation: { maxLength: 200000 } }],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'toml', 'yaml'), { timeoutMs: 5000, label: 'TOML to YAML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xml-to-csv',
        name: 'XML to CSV',
        description: 'Convert XML data to CSV. The parsed object (or single row object) becomes CSV rows; nested values are JSON-encoded in cells.',
        category: 'parsers',
        keywords: ['xml', 'csv', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML here...', required: true, validation: { maxLength: 500000 } },
            { name: 'includeHeader', type: 'checkbox', label: 'Include Header Row', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'xml', 'csv', {}, { includeHeader: inputs.includeHeader !== false }), { timeoutMs: 5000, label: 'XML to CSV' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'csv-to-xml',
        outputFormat: 'code', outputLanguage: 'xml',
        name: 'CSV to XML',
        description: 'Convert CSV rows to XML, one item element per row',
        category: 'parsers',
        keywords: ['csv', 'xml', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'CSV Input', placeholder: 'Paste CSV here...', required: true, validation: { maxLength: 500000 } },
            { name: 'hasHeader', type: 'checkbox', label: 'First Row is Header', defaultValue: true },
            { name: 'inferTypes', type: 'checkbox', label: 'Infer numbers, booleans and dates', defaultValue: true },
            { name: 'rootName', type: 'text', label: 'Root Element Name', placeholder: 'root', defaultValue: 'root' },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'csv', 'xml', { hasHeader: inputs.hasHeader !== false, inferTypes: inputs.inferTypes !== false }, { rootName: S(inputs.rootName) || 'root' }), { timeoutMs: 5000, label: 'CSV to XML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xml-to-toml',
        name: 'XML to TOML',
        description: 'Convert XML data to TOML tables. Attributes and text remain strings.',
        category: 'parsers',
        keywords: ['xml', 'toml', 'convert', 'transform', 'config'],
        inputs: [{ name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'xml', 'toml'), { timeoutMs: 5000, label: 'XML to TOML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'toml-to-xml',
        outputFormat: 'code', outputLanguage: 'xml',
        name: 'TOML to XML',
        description: 'Convert TOML configuration to XML format',
        category: 'parsers',
        keywords: ['toml', 'xml', 'convert', 'transform', 'config'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'TOML Input', placeholder: 'Paste TOML content here...', required: true, validation: { maxLength: 200000 } },
            { name: 'rootName', type: 'text', label: 'Root Element Name', placeholder: 'root', defaultValue: 'root' },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'toml', 'xml', {}, { rootName: S(inputs.rootName) || 'root' }), { timeoutMs: 5000, label: 'TOML to XML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'csv-to-toml',
        name: 'CSV to TOML',
        description: 'Convert CSV rows to a TOML rows array of tables',
        category: 'parsers',
        keywords: ['csv', 'toml', 'convert', 'transform', 'config', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'CSV Input', placeholder: 'Paste CSV here...', required: true, validation: { maxLength: 500000 } },
            { name: 'hasHeader', type: 'checkbox', label: 'First Row is Header', defaultValue: true },
            { name: 'inferTypes', type: 'checkbox', label: 'Infer numbers, booleans and dates', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'csv', 'toml', { hasHeader: inputs.hasHeader !== false, inferTypes: inputs.inferTypes !== false }), { timeoutMs: 5000, label: 'CSV to TOML' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'toml-to-csv',
        name: 'TOML to CSV',
        description: 'Convert TOML to CSV. The top-level object becomes a row (or array of rows becomes rows); nested values are JSON-encoded in cells.',
        category: 'parsers',
        keywords: ['toml', 'csv', 'convert', 'transform', 'config', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'TOML Input', placeholder: 'Paste TOML content here...', required: true, validation: { maxLength: 200000 } },
            { name: 'includeHeader', type: 'checkbox', label: 'Include Header Row', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => FormatConverters.convertFormat(S(inputs.text), 'toml', 'csv', {}, { includeHeader: inputs.includeHeader !== false }), { timeoutMs: 5000, label: 'TOML to CSV' }),
    },

    // Format validators (valid input returns normalized formatting, mirroring JSON Validator)
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'yaml-validator',
        outputFormat: 'code', outputLanguage: 'yaml',
        name: 'YAML Validator',
        description: 'Validate YAML syntax and return normalized YAML',
        category: 'parsers',
        keywords: ['yaml', 'yml', 'validate', 'check', 'syntax', 'lint'],
        inputs: [{ name: 'text', type: 'textarea', label: 'YAML Input', placeholder: 'Paste YAML here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = FormatConverters.validateYaml(S(inputs.text));
            if (result.valid) return result.formatted || S(inputs.text);
            throw new Error(result.error || 'Invalid YAML');
        }, { timeoutMs: 5000, label: 'YAML Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'toml-validator',
        name: 'TOML Validator',
        description: 'Validate TOML syntax and return normalized TOML',
        category: 'parsers',
        keywords: ['toml', 'validate', 'check', 'syntax', 'lint', 'config'],
        inputs: [{ name: 'text', type: 'textarea', label: 'TOML Input', placeholder: 'Paste TOML content here...', required: true, validation: { maxLength: 200000 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = FormatConverters.validateToml(S(inputs.text));
            if (result.valid) return result.formatted || S(inputs.text);
            throw new Error(result.error || 'Invalid TOML');
        }, { timeoutMs: 5000, label: 'TOML Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xml-validator',
        outputFormat: 'code', outputLanguage: 'xml',
        name: 'XML Validator',
        description: 'Validate XML well-formedness and return formatted XML',
        category: 'parsers',
        keywords: ['xml', 'validate', 'check', 'syntax', 'lint'],
        inputs: [{ name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = FormatConverters.validateXml(S(inputs.text));
            if (result.valid) return result.formatted || S(inputs.text);
            throw new Error(result.error || 'Invalid XML');
        }, { timeoutMs: 5000, label: 'XML Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'csv-validator',
        name: 'CSV Validator',
        description: 'Validate headed CSV syntax (balanced quotes, consistent fields) and return normalized CSV',
        category: 'parsers',
        keywords: ['csv', 'validate', 'check', 'syntax', 'lint', 'spreadsheet'],
        inputs: [{ name: 'text', type: 'textarea', label: 'CSV Input', placeholder: 'Paste CSV here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = FormatConverters.validateCsv(S(inputs.text));
            if (result.valid) return result.formatted || S(inputs.text);
            throw new Error(result.error || 'Invalid CSV');
        }, { timeoutMs: 5000, label: 'CSV Validator' }),
    },

    // JSON utilities
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-formatter',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'JSON Formatter',
        description: 'Prettify or minify JSON data',
        category: 'parsers',
        keywords: ['json', 'format', 'pretty', 'minify', 'beautify'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON here...', required: true, validation: { maxLength: 500000 } },
            { name: 'pretty', type: 'checkbox', label: 'Pretty Print (uncheck to minify)', defaultValue: true },
            {
                name: 'indent', type: 'select', label: 'Indent Size', defaultValue: '2', options: [
                    { label: '2 spaces', value: '2' },
                    { label: '4 spaces', value: '4' },
                    { label: '8 spaces', value: '8' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            const pretty = inputs.pretty !== false;
            const indent = parseInt(S(inputs.indent) || '2', 10);
            return FormatConverters.formatJSON(json, pretty, indent);
        }, { timeoutMs: 5000, label: 'JSON Formatter' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-validator',
        name: 'JSON Validator',
        description: 'Validate JSON syntax and structure',
        category: 'parsers',
        keywords: ['json', 'validate', 'check', 'syntax', 'lint'],
        inputs: [{ name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            const result = FormatConverters.validateJSON(json);
            if (result.valid) {
                return result.formatted || json;
            } else {
                throw new Error(result.error || 'Invalid JSON');
            }
        }, { timeoutMs: 5000, label: 'JSON Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-to-typescript',
        name: 'JSON to TypeScript',
        description: 'Generate TypeScript interface from JSON object',
        category: 'parsers',
        keywords: ['json', 'typescript', 'ts', 'interface', 'type', 'generate'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON object here...', required: true, validation: { maxLength: 500000 } },
            { name: 'interfaceName', type: 'text', label: 'Interface Name', placeholder: 'Root', defaultValue: 'Root' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            const interfaceName = S(inputs.interfaceName) || 'Root';
            return FormatConverters.jsonToTypeScript(json, interfaceName);
        }, { timeoutMs: 5000, label: 'JSON to TypeScript' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'json-escape',
        name: 'JSON Escape/Unescape',
        description: 'Escape or unescape JSON strings',
        category: 'parsers',
        keywords: ['json', 'escape', 'unescape', 'string', 'quotes'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input', placeholder: 'Paste text here...', required: true, validation: { maxLength: 500000 } },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'Escape', options: [
                    { label: 'Escape', value: 'Escape' },
                    { label: 'Unescape', value: 'Unescape' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const mode = S(inputs.mode);
            if (mode === 'Unescape') {
                return FormatConverters.unescapeJSON(text);
            }
            return FormatConverters.escapeJSON(text);
        }, { timeoutMs: 5000, label: 'JSON Escape/Unescape' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xml-format',
        outputFormat: 'code', outputLanguage: 'xml',
        name: 'XML Format',
        description: 'Pretty-print XML',
        category: 'parsers',
        keywords: ['xml', 'format', 'pretty', 'beautify'],
        inputs: [{ name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML to format...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => ParseUtils.formatXml(S(inputs.text)), { timeoutMs: 5000, label: 'XML Format' }),
    },
    // ==================== DATA TYPE DETECTION ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'data-type-detect',
        name: 'Data Type Detection',
        description: 'Analyze input and detect data format (JSON, XML, JWT, Base64, Hex, etc.)',
        category: 'parsers',
        keywords: ['detect', 'type', 'format', 'identify', 'magic', 'json', 'xml', 'jwt', 'base64', 'hex'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Data', placeholder: 'Paste data to analyze...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text).trim();
            if (!text) throw new Error('Input data is required');

            const detections: { type: string; confidence: number; details: string; suggestedTool: string }[] = [];

            // JSON detection
            if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
                try {
                    JSON.parse(text);
                    detections.push({
                        type: 'JSON',
                        confidence: 100,
                        details: text.startsWith('{') ? 'JSON Object' : 'JSON Array',
                        suggestedTool: 'json-formatter'
                    });
                } catch {
                    detections.push({
                        type: 'JSON (Invalid)',
                        confidence: 30,
                        details: 'Looks like JSON but has syntax errors',
                        suggestedTool: 'json-validator'
                    });
                }
            }

            // JWT detection
            const jwtPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
            if (jwtPattern.test(text)) {
                const parts = text.split('.');
                try {
                    const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
                    detections.push({
                        type: 'JWT (JSON Web Token)',
                        confidence: 95,
                        details: `Algorithm: ${header.alg || 'unknown'}, Type: ${header.typ || 'JWT'}`,
                        suggestedTool: 'jwt-decode'
                    });
                } catch {
                    detections.push({
                        type: 'JWT (Possibly malformed)',
                        confidence: 50,
                        details: 'Three-part dot-separated string but header decode failed',
                        suggestedTool: 'jwt-decode'
                    });
                }
            }

            // Base64 detection
            const base64Pattern = /^[A-Za-z0-9+/]+={0,2}$/;
            if (base64Pattern.test(text) && text.length >= 4 && text.length % 4 === 0) {
                try {
                    const decoded = atob(text);
                    const printable = decoded.replace(/[^\x20-\x7E]/g, '').length;
                    const ratio = printable / decoded.length;
                    detections.push({
                        type: 'Base64',
                        confidence: ratio > 0.8 ? 90 : ratio > 0.5 ? 70 : 50,
                        details: `Decoded length: ${decoded.length}, Printable: ${(ratio * 100).toFixed(0)}%`,
                        suggestedTool: 'base64-decode'
                    });
                } catch {
                    // Not valid base64
                }
            }

            // Hex detection
            const hexPattern = /^[0-9A-Fa-f]+$/;
            const hexWithSpaces = /^([0-9A-Fa-f]{2}\s*)+$/;
            if (hexPattern.test(text) && text.length % 2 === 0) {
                detections.push({
                    type: 'Hexadecimal',
                    confidence: 85,
                    details: `${text.length / 2} bytes when decoded`,
                    suggestedTool: 'hex-decode'
                });
            } else if (hexWithSpaces.test(text)) {
                const bytes = text.trim().split(/\s+/).length;
                detections.push({
                    type: 'Hexadecimal (space-separated)',
                    confidence: 90,
                    details: `${bytes} bytes`,
                    suggestedTool: 'hex-decode'
                });
            }

            // URL-encoded detection
            if (/%[0-9A-Fa-f]{2}/.test(text)) {
                const encoded = (text.match(/%[0-9A-Fa-f]{2}/g) || []).length;
                const ratio = (encoded * 3) / text.length;
                detections.push({
                    type: 'URL Encoded',
                    confidence: ratio > 0.2 ? 80 : 50,
                    details: `${encoded} encoded sequences found`,
                    suggestedTool: 'url-decode'
                });
            }

            // XML detection
            if (text.startsWith('<?xml') || (text.startsWith('<') && text.endsWith('>'))) {
                const hasXmlDecl = text.startsWith('<?xml');
                const tagCount = (text.match(/<[^>]+>/g) || []).length;
                try {
                    ParseUtils.parseXmlDocument(text);
                    detections.push({
                        type: 'XML',
                        confidence: hasXmlDecl ? 100 : 70,
                        details: `Well-formed XML, ${tagCount} markup tokens detected`,
                        suggestedTool: 'xml-to-json'
                    });
                } catch { /* Malformed markup is not an XML match. */ }
            }

            // HTML detection
            if (/<(!DOCTYPE|html|head|body|div|span|p|a|script|style)\b/i.test(text)) {
                detections.push({
                    type: 'HTML',
                    confidence: 85,
                    details: 'Contains HTML tags',
                    suggestedTool: 'html-decode'
                });
            }

            // YAML detection (if not JSON)
            if (!detections.some(d => d.type === 'JSON')) {
                if (/^[\s]*[\w-]+:/.test(text) && !text.includes('{')) {
                    const colonLines = text.split('\n').filter(l => /^\s*[\w-]+:\s*.+/.test(l)).length;
                    if (colonLines > 1) {
                        detections.push({
                            type: 'YAML',
                            confidence: 70,
                            details: `${colonLines} key-value pairs detected`,
                            suggestedTool: 'yaml-to-json'
                        });
                    }
                }
            }

            // Sort by confidence
            detections.sort((a, b) => b.confidence - a.confidence);

            return artifactResult(JSON.stringify(detections, null, 2), 'Format detection', {
                'Likely format': detections[0]?.type ?? 'Plain text or unknown',
                'Candidates': detections.length,
            });
        }, { timeoutMs: 5000, label: 'Data Type Detection' }),
    },

    // Binary format decoders (schema-less)
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'protobuf-decode',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'Protobuf Decode',
        description: 'Decode schema-less Protobuf wire format into a field tree (like protoc --decode_raw). Printable length-delimited values are shown as text, nested messages decoded recursively.',
        category: 'parsers',
        keywords: ['protobuf', 'proto', 'wire', 'varint', 'decode', 'binary'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Protobuf Input', placeholder: 'Paste hex or base64 protobuf bytes...', required: true, validation: { maxLength: 500000 } },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => JSON.stringify(decodeProtobuf(parseBinaryInput(S(inputs.text), S(inputs.inputFormat, 'hex') as 'hex' | 'base64')), null, 2), { timeoutMs: 5000, label: 'Protobuf Decode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'cbor-decode',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'CBOR Decode',
        description: 'Decode a CBOR data item (RFC 8949) to JSON. Byte strings are shown as {"$bytes": hex}.',
        category: 'parsers',
        keywords: ['cbor', 'binary', 'decode', 'rfc8949'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'CBOR Input', placeholder: 'Paste hex or base64 CBOR bytes...', required: true, validation: { maxLength: 500000 } },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => JSON.stringify(decodeCbor(parseBinaryInput(S(inputs.text), S(inputs.inputFormat, 'hex') as 'hex' | 'base64')), null, 2), { timeoutMs: 5000, label: 'CBOR Decode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'msgpack-decode',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'MessagePack Decode',
        description: 'Decode a MessagePack value to JSON. Binary values are shown as {"$bytes": hex}, maps with non-string keys as {"$map": entries}.',
        category: 'parsers',
        keywords: ['msgpack', 'messagepack', 'binary', 'decode'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'MessagePack Input', placeholder: 'Paste hex or base64 MessagePack bytes...', required: true, validation: { maxLength: 500000 } },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => JSON.stringify(toJsonReadyValue(msgpackDecode(parseBinaryInput(S(inputs.text), S(inputs.inputFormat, 'hex') as 'hex' | 'base64'))), null, 2), { timeoutMs: 5000, label: 'MessagePack Decode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'asn1-decode',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'ASN.1 DER Decode',
        description: 'Decode one DER-encoded ASN.1 value into a tagged tree (integers, OIDs, strings, times, and nested constructed types).',
        category: 'parsers',
        keywords: ['asn1', 'asn.1', 'der', 'certificate', 'x509', 'oid', 'decode', 'binary'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'ASN.1 Input', placeholder: 'Paste hex or base64 DER bytes...', required: true, validation: { maxLength: 500000 } },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => JSON.stringify(decodeAsn1(parseBinaryInput(S(inputs.text), S(inputs.inputFormat, 'hex') as 'hex' | 'base64')), null, 2), { timeoutMs: 5000, label: 'ASN.1 DER Decode' }),
    },
];
