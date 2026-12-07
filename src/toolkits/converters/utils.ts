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
    'pound': 0.45359237,
    'ounce': 0.45359237 / 16,
    'stone': 14 * 0.45359237,
} as const;

export function convertWeight(value: number, from: keyof typeof weightUnits, to: keyof typeof weightUnits): number {
    const kg = value * weightUnits[from];
    return kg / weightUnits[to];
}

// ==================== DATA SIZE ====================
export const dataSizeUnits = {
    'bit': 1,
    'byte': 8,
    'kilobyte': 8 * 1000 ** 1,
    'megabyte': 8 * 1000 ** 2,
    'gigabyte': 8 * 1000 ** 3,
    'terabyte': 8 * 1000 ** 4,
    'kibibyte': 8 * 1024,
    'mebibyte': 8 * 1024 * 1024,
    'gibibyte': 8 * 1024 ** 3,
    'tebibyte': 8 * 1024 ** 4,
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
    'kilometer-per-hour': 1000 / 3600,
    'mile-per-hour': 0.44704,
    'knot': 1852 / 3600,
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
    'acre': 43560 * 0.3048 ** 2,
    'square-foot': 0.3048 ** 2,
    'square-yard': 0.9144 ** 2,
    'square-mile': 1609.344 ** 2,
} as const;

export function convertArea(value: number, from: keyof typeof areaUnits, to: keyof typeof areaUnits): number {
    const sqm = value * areaUnits[from];
    return sqm / areaUnits[to];
}

// ==================== VOLUME ====================
const usGallonLiters = 3.785411784;

export const volumeUnits = {
    'liter': 1,
    'milliliter': 0.001,
    'cubic-meter': 1000,
    'gallon-us': usGallonLiters,
    'gallon-uk': 4.54609,
    'quart': usGallonLiters / 4,
    'pint': usGallonLiters / 8,
    'cup': usGallonLiters / 16,
    'fluid-ounce': usGallonLiters / 128,
    'tablespoon': usGallonLiters / 256,
    'teaspoon': usGallonLiters / 768,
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
    if (result < 1 || result > 3999 || decimalToRoman(result) !== upper) {
        throw new Error('Enter a canonical Roman numeral between I and MMMCMXCIX');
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
