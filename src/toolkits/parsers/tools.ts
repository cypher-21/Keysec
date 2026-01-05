/**
 * Parsers Toolkit - Tool definitions
 * Format conversion tools for JSON, YAML, XML, CSV, INI, TOML, ENV
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { FormatConverters } from './utils';
import { ParseUtils } from '@/lib/parse';

export const parsersTools: Tool[] = [
    // JSON <-> YAML
    {
        id: 'json-to-yaml',
        name: 'JSON to YAML',
        description: 'Convert JSON data to YAML format',
        category: 'parsers',
        keywords: ['json', 'yaml', 'yml', 'convert', 'transform'],
        inputs: [{ name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON here...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => {
            const json = S(inputs.text);
            return FormatConverters.jsonToYaml(json);
        }, { timeoutMs: 5000, label: 'JSON to YAML' }),
    },
    {
        id: 'yaml-to-json',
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
        id: 'json-to-xml',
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
        id: 'xml-to-json',
        name: 'XML to JSON',
        description: 'Convert XML data to JSON format',
        category: 'parsers',
        keywords: ['xml', 'json', 'convert', 'transform'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML here...', required: true, validation: { maxLength: 500000 } },
            { name: 'pretty', type: 'checkbox', label: 'Pretty Print', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const xml = S(inputs.text);
            const pretty = inputs.pretty !== false;
            return FormatConverters.xmlToJson(xml, pretty);
        }, { timeoutMs: 5000, label: 'XML to JSON' }),
    },

    // JSON <-> CSV
    {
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
        id: 'csv-to-json',
        name: 'CSV to JSON',
        description: 'Convert CSV data to JSON format',
        category: 'parsers',
        keywords: ['csv', 'json', 'convert', 'transform', 'spreadsheet'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'CSV Input', placeholder: 'Paste CSV here...', required: true, validation: { maxLength: 500000 } },
            { name: 'hasHeader', type: 'checkbox', label: 'First Row is Header', defaultValue: true },
            { name: 'pretty', type: 'checkbox', label: 'Pretty Print', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const csv = S(inputs.text);
            const hasHeader = inputs.hasHeader !== false;
            const pretty = inputs.pretty !== false;
            return FormatConverters.csvToJson(csv, hasHeader, pretty);
        }, { timeoutMs: 5000, label: 'CSV to JSON' }),
    },

    // Config file parsers
    {
        id: 'toml-to-json',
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

    // JSON utilities
    {
        id: 'json-formatter',
        name: 'JSON Formatter',
        description: 'Prettify or minify JSON data',
        category: 'parsers',
        keywords: ['json', 'format', 'pretty', 'minify', 'beautify'],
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
        id: 'xml-format',
        name: 'XML Format',
        description: 'Pretty-print XML',
        category: 'parsers',
        keywords: ['xml', 'format', 'pretty', 'beautify'],
        inputs: [{ name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML to format...', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => ParseUtils.formatXml(S(inputs.text)), { timeoutMs: 5000, label: 'XML Format' }),
    },
];
