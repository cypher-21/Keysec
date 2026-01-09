/**
 * Unit Converters Toolkit - Utility functions
 * Temperature, length, weight, data size, time, speed, area, volume conversions
 */

// ==================== TEMPERATURE ====================
export const temperatureUnits = ['celsius', 'fahrenheit', 'kelvin'] as const;
export type TemperatureUnit = typeof temperatureUnits[number];

export function convertTemperature(value: number, from: TemperatureUnit, to: TemperatureUnit): number {
    // Convert to Celsius first
    let celsius: number;
    switch (from) {
        case 'celsius': celsius = value; break;
        case 'fahrenheit': celsius = (value - 32) * 5 / 9; break;
        case 'kelvin': celsius = value - 273.15; break;
        default: celsius = value;
    }
    // Convert from Celsius to target
    switch (to) {
        case 'celsius': return celsius;
        case 'fahrenheit': return celsius * 9 / 5 + 32;
        case 'kelvin': return celsius + 273.15;
        default: return celsius;
    }
}

// ==================== LENGTH ====================
export const lengthUnits = {
    'meter': 1,
    'kilometer': 1000,
    'centimeter': 0.01,
    'millimeter': 0.001,
    'mile': 1609.344,
    'yard': 0.9144,
    'foot': 0.3048,
    'inch': 0.0254,
    'nautical-mile': 1852,
} as const;

export function convertLength(value: number, from: keyof typeof lengthUnits, to: keyof typeof lengthUnits): number {
    const meters = value * lengthUnits[from];
    return meters / lengthUnits[to];
}

// ==================== WEIGHT/MASS ====================
export const weightUnits = {
    'kilogram': 1,
    'gram': 0.001,
    'milligram': 0.000001,
    'metric-ton': 1000,
    'pound': 0.453592,
    'ounce': 0.0283495,
    'stone': 6.35029,
} as const;

export function convertWeight(value: number, from: keyof typeof weightUnits, to: keyof typeof weightUnits): number {
    const kg = value * weightUnits[from];
    return kg / weightUnits[to];
}

// ==================== DATA SIZE ====================
export const dataSizeUnits = {
    'bit': 1,
    'byte': 8,
    'kilobyte': 8 * 1024,
    'megabyte': 8 * 1024 * 1024,
    'gigabyte': 8 * 1024 * 1024 * 1024,
    'terabyte': 8 * 1024 * 1024 * 1024 * 1024,
    'kibibyte': 8 * 1024,
    'mebibyte': 8 * 1024 * 1024,
    'gibibyte': 8 * 1024 * 1024 * 1024,
} as const;

export function convertDataSize(value: number, from: keyof typeof dataSizeUnits, to: keyof typeof dataSizeUnits): number {
    const bits = value * dataSizeUnits[from];
    return bits / dataSizeUnits[to];
}

// ==================== TIME DURATION ====================
export const timeUnits = {
    'millisecond': 0.001,
    'second': 1,
    'minute': 60,
    'hour': 3600,
    'day': 86400,
    'week': 604800,
    'month': 2629746, // Average month (30.44 days)
    'year': 31556952, // Average year (365.25 days)
} as const;

export function convertTime(value: number, from: keyof typeof timeUnits, to: keyof typeof timeUnits): number {
    const seconds = value * timeUnits[from];
    return seconds / timeUnits[to];
}

// ==================== SPEED ====================
export const speedUnits = {
    'meter-per-second': 1,
    'kilometer-per-hour': 0.277778,
    'mile-per-hour': 0.44704,
    'knot': 0.514444,
    'foot-per-second': 0.3048,
} as const;

export function convertSpeed(value: number, from: keyof typeof speedUnits, to: keyof typeof speedUnits): number {
    const mps = value * speedUnits[from];
    return mps / speedUnits[to];
}

// ==================== AREA ====================
export const areaUnits = {
    'square-meter': 1,
    'square-kilometer': 1000000,
    'square-centimeter': 0.0001,
    'hectare': 10000,
    'acre': 4046.86,
    'square-foot': 0.092903,
    'square-yard': 0.836127,
    'square-mile': 2589988.11,
} as const;

export function convertArea(value: number, from: keyof typeof areaUnits, to: keyof typeof areaUnits): number {
    const sqm = value * areaUnits[from];
    return sqm / areaUnits[to];
}

// ==================== VOLUME ====================
export const volumeUnits = {
    'liter': 1,
    'milliliter': 0.001,
    'cubic-meter': 1000,
    'gallon-us': 3.78541,
    'gallon-uk': 4.54609,
    'quart': 0.946353,
    'pint': 0.473176,
    'cup': 0.236588,
    'fluid-ounce': 0.0295735,
    'tablespoon': 0.0147868,
    'teaspoon': 0.00492892,
} as const;

export function convertVolume(value: number, from: keyof typeof volumeUnits, to: keyof typeof volumeUnits): number {
    const liters = value * volumeUnits[from];
    return liters / volumeUnits[to];
}

// ==================== ROMAN NUMERALS ====================
const romanNumerals: [string, number][] = [
    ['M', 1000], ['CM', 900], ['D', 500], ['CD', 400],
    ['C', 100], ['XC', 90], ['L', 50], ['XL', 40],
    ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]
];

export function decimalToRoman(num: number): string {
    if (num <= 0 || num > 3999 || !Number.isInteger(num)) {
        throw new Error('Number must be an integer between 1 and 3999');
    }
    let result = '';
    for (const [roman, value] of romanNumerals) {
        while (num >= value) {
            result += roman;
            num -= value;
        }
    }
    return result;
}

export function romanToDecimal(roman: string): number {
    const romanMap: Record<string, number> = {
        'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000
    };
    const upper = roman.toUpperCase().trim();
    if (!/^[IVXLCDM]+$/.test(upper)) {
        throw new Error('Invalid Roman numeral');
    }
    let result = 0;
    for (let i = 0; i < upper.length; i++) {
        const current = romanMap[upper[i]];
        const next = romanMap[upper[i + 1]] || 0;
        if (current < next) {
            result -= current;
        } else {
            result += current;
        }
    }
    return result;
}

// ==================== PERCENTAGE ====================
export function calculatePercentage(mode: 'of' | 'is-what' | 'change', value1: number, value2: number): number {
    switch (mode) {
        case 'of': // What is X% of Y?
            return (value1 / 100) * value2;
        case 'is-what': // X is what % of Y?
            if (value2 === 0) throw new Error('Cannot divide by zero');
            return (value1 / value2) * 100;
        case 'change': // % change from X to Y
            if (value1 === 0) throw new Error('Cannot calculate change from zero');
            return ((value2 - value1) / Math.abs(value1)) * 100;
        default:
            throw new Error('Invalid mode');
    }
}

// ==================== SCIENTIFIC NOTATION ====================
export function toScientificNotation(value: number, precision: number = 6): string {
    if (value === 0) return '0';
    const exp = Math.floor(Math.log10(Math.abs(value)));
    const mantissa = value / Math.pow(10, exp);
    return `${mantissa.toPrecision(precision)}e${exp >= 0 ? '+' : ''}${exp}`;
}

export function fromScientificNotation(notation: string): number {
    const result = parseFloat(notation);
    if (isNaN(result)) {
        throw new Error('Invalid scientific notation');
    }
    return result;
}
