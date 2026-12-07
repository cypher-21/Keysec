/**
 * Unit Converters Toolkit - Tool definitions
 * Temperature, length, weight, data size, time, speed, area, volume, roman numerals, percentage, scientific notation
 */

import { parseDecimal } from '@/core/decimal';
import { artifactResult } from '@/core/presentation';
import { Tool } from '@/core/types';
import { N, S, wrapTool } from '@/core/helpers';
import {
    convertTemperature, temperatureUnits,
    convertLength, lengthUnits,
    convertWeight, weightUnits,
    convertDataSize, dataSizeUnits,
    convertTime, timeUnits,
    convertSpeed, speedUnits,
    convertArea, areaUnits,
    convertVolume, volumeUnits,
    decimalToRoman, romanToDecimal,
    calculatePercentage,
} from './utils';

const unitLabels: Record<string, string> = {
    'gallon-us': 'US gallon', 'gallon-uk': 'Imperial gallon',
    quart: 'US liquid quart', pint: 'US liquid pint', cup: 'US customary cup',
    'fluid-ounce': 'US fluid ounce', tablespoon: 'US tablespoon', teaspoon: 'US teaspoon',
    month: 'Month (average)', year: 'Year (average)',
    kilobyte: 'Kilobyte (KB)', megabyte: 'Megabyte (MB)', gigabyte: 'Gigabyte (GB)', terabyte: 'Terabyte (TB)',
    kibibyte: 'Kibibyte (KiB)', mebibyte: 'Mebibyte (MiB)', gibibyte: 'Gibibyte (GiB)', tebibyte: 'Tebibyte (TiB)',
};
function unitLabel(unit: string): string {
    return unitLabels[unit] ?? unit.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
function makeOptions(units: Record<string, number> | readonly string[]) {
    const keys: readonly string[] = Array.isArray(units) ? units : Object.keys(units);
    return keys.map(value => ({ label: unitLabel(value), value }));
}
function displayNumber(value: number): string {
    if (!Number.isFinite(value)) throw new Error('Result is outside the numeric range');
    return Number(value.toPrecision(15)).toString();
}
function conversionResult(value: number, from: string, to: string, result: number) {
    return artifactResult(from === to ? String(value) : displayNumber(result), 'Conversion', {
        Input: value, From: unitLabel(from), To: unitLabel(to),
    });
}

export const convertersTools: Tool[] = [
    // ==================== TEMPERATURE ====================
    {
        execution: 'worker',
        id: 'temperature-converter',
        name: 'Temperature Converter',
        description: 'Convert between Celsius, Fahrenheit, and Kelvin',
        category: 'converters',
        keywords: ['temperature', 'celsius', 'fahrenheit', 'kelvin', 'convert', 'degrees'],
        recipeCompatible: false, // Multiple required inputs
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: -1e9, max: 1e9, validation: { min: -1e9, max: 1e9, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'celsius', options: makeOptions(temperatureUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'fahrenheit', options: makeOptions(temperatureUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'celsius') as typeof temperatureUnits[number];
            const to = S(inputs.to, 'fahrenheit') as typeof temperatureUnits[number];
            const result = convertTemperature(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Temperature' }),
    },

    // ==================== LENGTH ====================
    {
        execution: 'worker',
        id: 'length-converter',
        name: 'Length Converter',
        description: 'Convert between meters, feet, inches, miles, kilometers, and more',
        category: 'converters',
        keywords: ['length', 'meter', 'feet', 'inch', 'mile', 'kilometer', 'convert', 'distance'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: 0, max: 1e15, validation: { min: 0, max: 1e15, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'meter', options: makeOptions(lengthUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'foot', options: makeOptions(lengthUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'meter') as keyof typeof lengthUnits;
            const to = S(inputs.to, 'foot') as keyof typeof lengthUnits;
            const result = convertLength(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Length' }),
    },

    // ==================== WEIGHT/MASS ====================
    {
        execution: 'worker',
        id: 'weight-converter',
        name: 'Weight/Mass Converter',
        description: 'Convert between kilograms, pounds, ounces, grams, and more',
        category: 'converters',
        keywords: ['weight', 'mass', 'kilogram', 'pound', 'ounce', 'gram', 'convert'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: 0, max: 1e15, validation: { min: 0, max: 1e15, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'kilogram', options: makeOptions(weightUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'pound', options: makeOptions(weightUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'kilogram') as keyof typeof weightUnits;
            const to = S(inputs.to, 'pound') as keyof typeof weightUnits;
            const result = convertWeight(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Weight' }),
    },

    // ==================== DATA SIZE ====================
    {
        execution: 'worker',
        id: 'data-size-converter',
        name: 'Data Size Converter',
        description: 'Convert bits and bytes across decimal and binary size units',
        category: 'converters',
        keywords: ['data', 'size', 'byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'bit', 'convert', 'storage'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '1024', required: true, min: 0, max: 1e15, validation: { min: 0, max: 1e15, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'megabyte', options: makeOptions(dataSizeUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'gigabyte', options: makeOptions(dataSizeUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'megabyte') as keyof typeof dataSizeUnits;
            const to = S(inputs.to, 'gigabyte') as keyof typeof dataSizeUnits;
            const result = convertDataSize(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Data Size' }),
    },

    // ==================== TIME DURATION ====================
    {
        execution: 'worker',
        id: 'time-duration-converter',
        name: 'Time Duration Converter',
        description: 'Convert between seconds, minutes, hours, days, weeks, months, and years',
        category: 'converters',
        keywords: ['time', 'duration', 'second', 'minute', 'hour', 'day', 'week', 'month', 'year', 'convert'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '60', required: true, min: 0, max: 1e12, validation: { min: 0, max: 1e12, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'minute', options: makeOptions(timeUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'hour', options: makeOptions(timeUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'minute') as keyof typeof timeUnits;
            const to = S(inputs.to, 'hour') as keyof typeof timeUnits;
            const result = convertTime(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Time' }),
    },

    // ==================== SPEED ====================
    {
        execution: 'worker',
        id: 'speed-converter',
        name: 'Speed Converter',
        description: 'Convert between km/h, mph, m/s, knots, and ft/s',
        category: 'converters',
        keywords: ['speed', 'velocity', 'kmh', 'mph', 'knot', 'convert'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: 0, max: 3e8, validation: { min: 0, max: 3e8, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'kilometer-per-hour', options: makeOptions(speedUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'mile-per-hour', options: makeOptions(speedUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'kilometer-per-hour') as keyof typeof speedUnits;
            const to = S(inputs.to, 'mile-per-hour') as keyof typeof speedUnits;
            const result = convertSpeed(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Speed' }),
    },

    // ==================== AREA ====================
    {
        execution: 'worker',
        id: 'area-converter',
        name: 'Area Converter',
        description: 'Convert between square meters, acres, hectares, square feet, and more',
        category: 'converters',
        keywords: ['area', 'square', 'meter', 'acre', 'hectare', 'convert'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: 0, max: 1e15, validation: { min: 0, max: 1e15, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'square-meter', options: makeOptions(areaUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'square-foot', options: makeOptions(areaUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'square-meter') as keyof typeof areaUnits;
            const to = S(inputs.to, 'square-foot') as keyof typeof areaUnits;
            const result = convertArea(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Area' }),
    },

    // ==================== VOLUME ====================
    {
        execution: 'worker',
        id: 'volume-converter',
        name: 'Volume Converter',
        description: 'Convert between liters, gallons, cups, milliliters, and more',
        category: 'converters',
        keywords: ['volume', 'liter', 'gallon', 'cup', 'milliliter', 'convert', 'liquid'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '100', required: true, min: 0, max: 1e15, validation: { min: 0, max: 1e15, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'liter', options: makeOptions(volumeUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'gallon-us', options: makeOptions(volumeUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, NaN);
            if (!Number.isFinite(value)) throw new Error('Enter a finite number');
            const from = S(inputs.from, 'liter') as keyof typeof volumeUnits;
            const to = S(inputs.to, 'gallon-us') as keyof typeof volumeUnits;
            const result = convertVolume(value, from, to);
            return conversionResult(value, from, to, result);
        }, { label: 'Volume' }),
    },

    // ==================== ROMAN NUMERALS ====================
    {
        primaryInput: 'value', inputKind: 'text',
        execution: 'worker',
        id: 'roman-numeral-converter',
        name: 'Roman Numeral Converter',
        description: 'Convert between Roman numerals and decimal numbers',
        category: 'converters',
        keywords: ['roman', 'numeral', 'decimal', 'convert', 'number', 'XIV', 'MCMXCIX'],
        recipeCompatible: true, // Single text input with auto-detect
        inputs: [
            { name: 'value', type: 'text', label: 'Value', placeholder: '2024 or MMXXIV', required: true, validation: { maxLength: 50 } },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'auto', options: [
                    { label: 'Auto Detect', value: 'auto' },
                    { label: 'Decimal → Roman', value: 'to-roman' },
                    { label: 'Roman → Decimal', value: 'to-decimal' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = S(inputs.value).trim();
            const mode = S(inputs.mode, 'auto');
            const decimalInput = /^[0-9]+$/.test(value);
            if (mode === 'to-roman' || (mode === 'auto' && decimalInput)) {
                if (!decimalInput) throw new Error('Enter a whole decimal number between 1 and 3999');
                return decimalToRoman(Number(value));
            }
            return String(romanToDecimal(value));
        }, { label: 'Roman Numerals' }),
    },

    // ==================== PERCENTAGE CALCULATOR ====================
    {
        execution: 'worker',
        id: 'percentage-converter',
        name: 'Percentage Calculator',
        description: 'Calculate percentages: X% of Y, X is what % of Y, % change',
        category: 'converters',
        keywords: ['percentage', 'percent', 'calculate', 'ratio', 'change'],
        recipeCompatible: false, // Multiple numeric inputs
        inputs: [
            {
                name: 'mode', type: 'select', label: 'Calculation Type', defaultValue: 'of', options: [
                    { label: 'What is X% of Y?', value: 'of' },
                    { label: 'X is what % of Y?', value: 'is-what' },
                    { label: '% change from X to Y', value: 'change' },
                ]
            },
            { name: 'value1', type: 'number', label: 'X', placeholder: '25', required: true, min: -1e15, max: 1e15, validation: { min: -1e15, max: 1e15, type: 'number', required: true } },
            { name: 'value2', type: 'number', label: 'Y', placeholder: '200', required: true, min: -1e15, max: 1e15, validation: { min: -1e15, max: 1e15, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const mode = S(inputs.mode, 'of') as 'of' | 'is-what' | 'change';
            const x = N(inputs.value1, NaN);
            const y = N(inputs.value2, NaN);
            const result = calculatePercentage(mode, x, y);
            return artifactResult(displayNumber(result), 'Percentage calculation', {
                X: x, Y: y, 'Result unit': mode === 'of' ? 'Number' : 'Percent',
            });
        }, { label: 'Percentage' }),
    },

    // ==================== SCIENTIFIC NOTATION ====================
    {
        primaryInput: 'value', inputKind: 'text',
        execution: 'worker',
        id: 'scientific-notation-converter',
        name: 'Scientific Notation Converter',
        description: 'Convert between standard numbers and scientific notation',
        category: 'converters',
        keywords: ['scientific', 'notation', 'exponent', 'convert', 'number', 'e'],
        recipeCompatible: true, // Single text input with auto-detect
        inputs: [
            { name: 'value', type: 'text', label: 'Value', placeholder: '1500000 or 1.5e6', required: true, validation: { maxLength: 100, pattern: '^[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?$', message: 'Must be a valid decimal or scientific number' } },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'auto', options: [
                    { label: 'Auto Detect', value: 'auto' },
                    { label: 'To Scientific', value: 'to-scientific' },
                    { label: 'To Standard', value: 'to-standard' },
                ]
            },
            { name: 'precision', type: 'number', label: 'Significant digits', defaultValue: 6, min: 1, max: 15, validation: { min: 1, max: 15, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.value).trim();
            const mode = S(inputs.mode, 'auto');
            const number = parseDecimal(text);
            if (mode === 'to-standard' || (mode === 'auto' && /e/i.test(text))) return number.toFixed();
            const precision = N(inputs.precision, 6);
            if (!Number.isInteger(precision) || precision < 1 || precision > 15) {
                throw new Error('Significant digits must be a whole number from 1 to 15');
            }
            return number.toExponential(precision - 1);
        }, { label: 'Scientific Notation' }),
    },
];
