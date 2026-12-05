/**
 * Unit Converters Toolkit - Tool definitions
 * Temperature, length, weight, data size, time, speed, area, volume, roman numerals, percentage, scientific notation
 */

import { Tool } from '@/core/types';
import { N, wrapTool } from '@/core/helpers';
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
    toScientificNotation, fromScientificNotation,
} from './utils';

// Helper to create select options from unit objects
const makeOptions = (units: Record<string, number> | readonly string[]) => {
    if (Array.isArray(units)) {
        return units.map(u => ({ label: u.charAt(0).toUpperCase() + u.slice(1), value: u }));
    }
    return Object.keys(units).map(k => ({
        label: k.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        value: k
    }));
};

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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'celsius') as typeof temperatureUnits[number];
            const to = String(inputs.to || 'fahrenheit') as typeof temperatureUnits[number];
            const result = convertTemperature(value, from, to);
            return `${value} ${from} = ${result.toFixed(4)} ${to}`;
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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'meter') as keyof typeof lengthUnits;
            const to = String(inputs.to || 'foot') as keyof typeof lengthUnits;
            const result = convertLength(value, from, to);
            return `${value} ${from} = ${result.toFixed(6)} ${to}`;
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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'kilogram') as keyof typeof weightUnits;
            const to = String(inputs.to || 'pound') as keyof typeof weightUnits;
            const result = convertWeight(value, from, to);
            return `${value} ${from} = ${result.toFixed(6)} ${to}`;
        }, { label: 'Weight' }),
    },

    // ==================== DATA SIZE ====================
    {
        execution: 'worker',
        id: 'data-size-converter',
        name: 'Data Size Converter',
        description: 'Convert between bytes, KB, MB, GB, TB, and bits',
        category: 'converters',
        keywords: ['data', 'size', 'byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'bit', 'convert', 'storage'],
        recipeCompatible: false,
        inputs: [
            { name: 'value', type: 'number', label: 'Value', placeholder: '1024', required: true, min: 0, max: 1e15, validation: { min: 0, max: 1e15, type: 'number', required: true } },
            { name: 'from', type: 'select', label: 'From', defaultValue: 'megabyte', options: makeOptions(dataSizeUnits) },
            { name: 'to', type: 'select', label: 'To', defaultValue: 'gigabyte', options: makeOptions(dataSizeUnits) },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'megabyte') as keyof typeof dataSizeUnits;
            const to = String(inputs.to || 'gigabyte') as keyof typeof dataSizeUnits;
            const result = convertDataSize(value, from, to);
            return `${value} ${from} = ${result.toFixed(6)} ${to}`;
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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'minute') as keyof typeof timeUnits;
            const to = String(inputs.to || 'hour') as keyof typeof timeUnits;
            const result = convertTime(value, from, to);
            return `${value} ${from} = ${result.toFixed(6)} ${to}`;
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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'kilometer-per-hour') as keyof typeof speedUnits;
            const to = String(inputs.to || 'mile-per-hour') as keyof typeof speedUnits;
            const result = convertSpeed(value, from, to);
            return `${value} ${from.replace(/-/g, ' ')} = ${result.toFixed(6)} ${to.replace(/-/g, ' ')}`;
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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'square-meter') as keyof typeof areaUnits;
            const to = String(inputs.to || 'square-foot') as keyof typeof areaUnits;
            const result = convertArea(value, from, to);
            return `${value} ${from.replace(/-/g, ' ')} = ${result.toFixed(6)} ${to.replace(/-/g, ' ')}`;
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
            const value = N(inputs.value, 0);
            const from = String(inputs.from || 'liter') as keyof typeof volumeUnits;
            const to = String(inputs.to || 'gallon-us') as keyof typeof volumeUnits;
            const result = convertVolume(value, from, to);
            return `${value} ${from.replace(/-/g, ' ')} = ${result.toFixed(6)} ${to.replace(/-/g, ' ')}`;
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
            const value = String(inputs.value || '').trim();
            const mode = String(inputs.mode || 'auto');

            if (!value) throw new Error('Please enter a value');

            // Auto-detect: if all digits, convert to roman; if letters, convert to decimal
            let actualMode = mode;
            if (mode === 'auto') {
                actualMode = /^\d+$/.test(value) ? 'to-roman' : 'to-decimal';
            }

            if (actualMode === 'to-roman') {
                const num = parseInt(value, 10);
                if (isNaN(num)) throw new Error('Invalid number');
                const roman = decimalToRoman(num);
                return `${num} = ${roman}`;
            } else {
                const decimal = romanToDecimal(value);
                return `${value.toUpperCase()} = ${decimal}`;
            }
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
            const mode = String(inputs.mode || 'of') as 'of' | 'is-what' | 'change';
            const value1 = N(inputs.value1, 0);
            const value2 = N(inputs.value2, 0);
            const result = calculatePercentage(mode, value1, value2);

            switch (mode) {
                case 'of':
                    return `${value1}% of ${value2} = ${result.toFixed(4)}`;
                case 'is-what':
                    return `${value1} is ${result.toFixed(4)}% of ${value2}`;
                case 'change':
                    const direction = result >= 0 ? 'increase' : 'decrease';
                    return `${Math.abs(result).toFixed(4)}% ${direction} from ${value1} to ${value2}`;
                default:
                    return String(result);
            }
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
            { name: 'value', type: 'text', label: 'Value', placeholder: '1500000 or 1.5e6', required: true, validation: { maxLength: 100, pattern: '^[+-]?\\d*\\.?\\d+(?:[eE][+-]?\\d+)?$', message: 'Must be a valid decimal or scientific number' } },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'auto', options: [
                    { label: 'Auto Detect', value: 'auto' },
                    { label: 'To Scientific', value: 'to-scientific' },
                    { label: 'To Standard', value: 'to-standard' },
                ]
            },
            { name: 'precision', type: 'number', label: 'Precision', defaultValue: 6, min: 1, max: 15, validation: { min: 1, max: 15, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const value = String(inputs.value || '').trim();
            const mode = String(inputs.mode || 'auto');
            const precision = N(inputs.precision, 6);

            if (!value) throw new Error('Please enter a value');

            // Auto-detect: if contains 'e' or 'E', convert to standard; otherwise to scientific
            let actualMode = mode;
            if (mode === 'auto') {
                actualMode = /[eE]/.test(value) ? 'to-standard' : 'to-scientific';
            }

            if (actualMode === 'to-scientific') {
                const num = parseFloat(value);
                if (isNaN(num)) throw new Error('Invalid number');
                const scientific = toScientificNotation(num, precision);
                return `${value} = ${scientific}`;
            } else {
                const num = fromScientificNotation(value);
                // Format with enough precision to show the full number
                const formatted = num.toLocaleString('en-US', { maximumFractionDigits: 20, useGrouping: false });
                return `${value} = ${formatted}`;
            }
        }, { label: 'Scientific Notation' }),
    },
];
