/**
 * Color Toolkit - Tool definitions
 * Color conversion, manipulation, and accessibility checking
 * 
 * All tools are recipe-compatible (take text input, produce text output)
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { ColorUtils, normalizeHexColor } from './utils';
import { artifactResult, reportResult } from '@/core/presentation';

const hexPattern = '^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$';
const hexValidation = { maxLength: 7, pattern: hexPattern, message: 'Invalid HEX color (e.g. #FF5733)' };

export const colorTools: Tool[] = [
    // ==================== HEX TO RGB ====================
    {
        execution: 'worker',
        id: 'hex-to-rgb',
        name: 'HEX to RGB',
        description: 'Convert HEX color to RGB format',
        category: 'color',
        keywords: ['hex', 'rgb', 'color', 'convert'],
        recipeCompatible: false,
        inputs: [
            { name: 'hex', type: 'color', label: 'HEX Color', placeholder: '#FF5733', defaultValue: '#FF5733', required: true, validation: hexValidation },
        ],
        execute: async (inputs) => wrapTool(() => {
            const rgb = ColorUtils.hexToRgb(S(inputs.hex));
            return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        }, { label: 'HEX to RGB' }),
    },

    // ==================== RGB TO HEX ====================
    {
        execution: 'worker',
        id: 'rgb-to-hex',
        name: 'RGB to HEX',
        description: 'Convert RGB color to HEX format',
        category: 'color',
        keywords: ['rgb', 'hex', 'color', 'convert'],
        recipeCompatible: false, // Multiple numeric inputs
        inputs: [
            { name: 'r', type: 'number', label: 'Red', min: 0, max: 255, defaultValue: 255, required: true, validation: { min: 0, max: 255, type: 'number', required: true } },
            { name: 'g', type: 'number', label: 'Green', min: 0, max: 255, defaultValue: 87, required: true, validation: { min: 0, max: 255, type: 'number', required: true } },
            { name: 'b', type: 'number', label: 'Blue', min: 0, max: 255, defaultValue: 51, required: true, validation: { min: 0, max: 255, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            return ColorUtils.rgbToHex(N(inputs.r, 0), N(inputs.g, 0), N(inputs.b, 0));
        }, { label: 'RGB to HEX' }),
    },

    // ==================== HEX TO HSL ====================
    {
        execution: 'worker',
        id: 'hex-to-hsl',
        name: 'HEX to HSL',
        description: 'Convert HEX color to HSL format',
        category: 'color',
        keywords: ['hex', 'hsl', 'color', 'convert', 'hue', 'saturation', 'lightness'],
        recipeCompatible: false,
        inputs: [
            { name: 'hex', type: 'color', label: 'HEX Color', placeholder: '#FF5733', defaultValue: '#FF5733', required: true, validation: hexValidation },
        ],
        execute: async (inputs) => wrapTool(() => {
            const rgb = ColorUtils.hexToRgb(S(inputs.hex));
            const hsl = ColorUtils.rgbToHsl(rgb.r, rgb.g, rgb.b);
            return `hsl(${Number(hsl.h.toFixed(2))}, ${Number(hsl.s.toFixed(2))}%, ${Number(hsl.l.toFixed(2))}%)`;
        }, { label: 'HEX to HSL' }),
    },

    // ==================== HSL TO HEX ====================
    {
        execution: 'worker',
        id: 'hsl-to-hex',
        name: 'HSL to HEX',
        description: 'Convert HSL color to HEX format',
        category: 'color',
        keywords: ['hsl', 'hex', 'color', 'convert', 'hue', 'saturation', 'lightness'],
        recipeCompatible: false, // Multiple numeric inputs
        inputs: [
            { name: 'h', type: 'number', label: 'Hue (0-360)', step: 0.01, min: 0, max: 360, defaultValue: 11, required: true, validation: { min: 0, max: 360, type: 'number', required: true } },
            { name: 's', type: 'number', label: 'Saturation (0-100)', step: 0.01, min: 0, max: 100, defaultValue: 100, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
            { name: 'l', type: 'number', label: 'Lightness (0-100)', step: 0.01, min: 0, max: 100, defaultValue: 60, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const rgb = ColorUtils.hslToRgb(N(inputs.h, 0), N(inputs.s, 100), N(inputs.l, 50));
            return ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
        }, { label: 'HSL to HEX' }),
    },

    // ==================== RGB TO CMYK ====================
    {
        execution: 'worker',
        id: 'rgb-to-cmyk',
        name: 'RGB to CMYK',
        description: 'Convert RGB color to CMYK format (print design)',
        category: 'color',
        keywords: ['rgb', 'cmyk', 'color', 'convert', 'print', 'design'],
        recipeCompatible: false, // Multiple numeric inputs
        inputs: [
            { name: 'r', type: 'number', label: 'Red', min: 0, max: 255, defaultValue: 255, required: true, validation: { min: 0, max: 255, type: 'number', required: true } },
            { name: 'g', type: 'number', label: 'Green', min: 0, max: 255, defaultValue: 87, required: true, validation: { min: 0, max: 255, type: 'number', required: true } },
            { name: 'b', type: 'number', label: 'Blue', min: 0, max: 255, defaultValue: 51, required: true, validation: { min: 0, max: 255, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const cmyk = ColorUtils.rgbToCmyk(N(inputs.r, 0), N(inputs.g, 0), N(inputs.b, 0));
            return `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
        }, { label: 'RGB to CMYK' }),
    },

    // ==================== CMYK TO RGB ====================
    {
        execution: 'worker',
        id: 'cmyk-to-rgb',
        name: 'CMYK to RGB',
        description: 'Convert CMYK color to RGB format',
        category: 'color',
        keywords: ['cmyk', 'rgb', 'color', 'convert', 'print'],
        recipeCompatible: false, // Multiple numeric inputs
        inputs: [
            { name: 'c', type: 'number', label: 'Cyan (0-100)', min: 0, max: 100, defaultValue: 0, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
            { name: 'm', type: 'number', label: 'Magenta (0-100)', min: 0, max: 100, defaultValue: 66, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
            { name: 'y', type: 'number', label: 'Yellow (0-100)', min: 0, max: 100, defaultValue: 80, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
            { name: 'k', type: 'number', label: 'Key/Black (0-100)', min: 0, max: 100, defaultValue: 0, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const rgb = ColorUtils.cmykToRgb(N(inputs.c, 0), N(inputs.m, 0), N(inputs.y, 0), N(inputs.k, 0));
            return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        }, { label: 'CMYK to RGB' }),
    },

    // ==================== WCAG CONTRAST ====================
    {
        execution: 'worker',
        id: 'wcag-contrast',
        name: 'WCAG Contrast Checker',
        description: 'Check color contrast for accessibility (WCAG 2.0)',
        category: 'color',
        keywords: ['wcag', 'contrast', 'accessibility', 'a11y', 'color'],
        recipeCompatible: false, // Multiple required inputs
        inputs: [
            { name: 'color1', type: 'color', label: 'Foreground (HEX)', placeholder: '#000000', defaultValue: '#000000', required: true, validation: hexValidation },
            { name: 'color2', type: 'color', label: 'Background (HEX)', placeholder: '#FFFFFF', defaultValue: '#FFFFFF', required: true, validation: hexValidation },
        ],
        execute: async (inputs) => wrapTool(() => {
            const foreground = normalizeHexColor(S(inputs.color1));
            const background = normalizeHexColor(S(inputs.color2));
            if (!foreground || !background) {
                throw new Error(hexValidation.message);
            }
            const result = ColorUtils.checkWCAGCompliance(foreground, background);
            return reportResult('Contrast check', {
                'Contrast ratio': `${result.ratio}:1`,
                'AA normal text': result.aa ? 'Pass' : 'Fail',
                'AA large text': result.aaLarge ? 'Pass' : 'Fail',
                'AAA normal text': result.aaa ? 'Pass' : 'Fail',
                'AAA large text': result.aaaLarge ? 'Pass' : 'Fail',
            });
        }, { label: 'WCAG Contrast' }),
    },

    // ==================== LIGHTEN/DARKEN ====================
    {
        execution: 'worker',
        id: 'color-adjust-lightness',
        name: 'Lighten/Darken Color',
        description: 'Adjust color brightness by percentage',
        category: 'color',
        keywords: ['lighten', 'darken', 'brightness', 'color', 'adjust'],
        recipeCompatible: false, // Multiple inputs
        inputs: [
            { name: 'hex', type: 'color', label: 'HEX Color', placeholder: '#FF5733', defaultValue: '#FF5733', required: true, validation: hexValidation },
            { name: 'percent', type: 'number', label: 'Adjustment (%)', defaultValue: 20, min: -100, max: 100, required: true, validation: { min: -100, max: 100, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const original = S(inputs.hex).replace(/^#/, '');
            const adjusted = ColorUtils.adjustLightness('#' + original, N(inputs.percent, 0));
            return artifactResult(adjusted.toUpperCase(), 'Adjusted color', { 'Original': '#' + original.toUpperCase() });
        }, { label: 'Adjust Lightness' }),
    },

    // ==================== COLOR BLENDER ====================
    {
        execution: 'worker',
        id: 'color-blender',
        name: 'Color Blender',
        description: 'Blend two colors together at a specified ratio',
        category: 'color',
        keywords: ['blend', 'mix', 'color', 'combine'],
        recipeCompatible: false, // Multiple inputs
        inputs: [
            { name: 'color1', type: 'color', label: 'Color 1 (HEX)', placeholder: '#FF0000', defaultValue: '#FF0000', required: true, validation: hexValidation },
            { name: 'color2', type: 'color', label: 'Color 2 (HEX)', placeholder: '#0000FF', defaultValue: '#0000FF', required: true, validation: hexValidation },
            { name: 'ratio', type: 'number', label: 'Color 2 weight (%)', defaultValue: 50, min: 0, max: 100, required: true, validation: { min: 0, max: 100, type: 'number', required: true } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const c1 = S(inputs.color1);
            const c2 = S(inputs.color2);
            const ratio = N(inputs.ratio, 50) / 100;
            const blended = ColorUtils.blendColors(c1, c2, ratio);
            return artifactResult(blended.toUpperCase(), 'Blended color', { 'Color 1': c1, 'Color 2': c2, 'Color 2 weight': `${N(inputs.ratio, 50)}%` });
        }, { label: 'Color Blend' }),
    },

    // ==================== COMPLEMENTARY COLOR ====================
    {
        execution: 'worker',
        id: 'color-complementary',
        name: 'Complementary Color',
        description: 'Get the complementary (opposite) color on the color wheel',
        category: 'color',
        keywords: ['complementary', 'opposite', 'color', 'wheel', 'harmony'],
        recipeCompatible: false,
        inputs: [
            { name: 'hex', type: 'color', label: 'HEX Color', placeholder: '#FF5733', defaultValue: '#FF5733', required: true, validation: hexValidation },
        ],
        execute: async (inputs) => wrapTool(() => {
            const original = S(inputs.hex);
            const complementary = ColorUtils.getComplementary(original);
            return artifactResult(complementary.toUpperCase(), 'Complementary color', { Original: original });
        }, { label: 'Complementary' }),
    },

    // ==================== COLOR PALETTE GENERATOR ====================
    {
        execution: 'worker',
        id: 'color-palette',
        name: 'Color Palette Generator',
        description: 'Generate harmonious color palettes (triadic, analogous, shades, tints)',
        category: 'color',
        keywords: ['palette', 'harmony', 'triadic', 'analogous', 'shades', 'tints', 'color'],
        recipeCompatible: false, // Has mode selector
        inputs: [
            { name: 'hex', type: 'color', label: 'Base HEX Color', placeholder: '#FF5733', defaultValue: '#FF5733', required: true, validation: hexValidation },
            {
                name: 'mode', type: 'select', label: 'Palette Type', defaultValue: 'triadic', options: [
                    { label: 'Triadic (3 colors, 120° apart)', value: 'triadic' },
                    { label: 'Analogous (5 colors, 30° apart)', value: 'analogous' },
                    { label: 'Shades (5 darker versions)', value: 'shades' },
                    { label: 'Tints (5 lighter versions)', value: 'tints' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const hex = normalizeHexColor(S(inputs.hex));
            if (!hex) throw new Error(hexValidation.message);
            const mode = S(inputs.mode, 'triadic');

            let colors: string[];
            let title: string;

            switch (mode) {
                case 'triadic':
                    colors = ColorUtils.getTriadic(hex);
                    title = 'Triadic Palette (120° apart)';
                    break;
                case 'analogous':
                    colors = ColorUtils.getAnalogous(hex);
                    title = 'Analogous Palette (30° apart)';
                    break;
                case 'shades':
                    colors = [hex, ...ColorUtils.getShades(hex, 5)];
                    title = 'Shades (Darker)';
                    break;
                case 'tints':
                    colors = [hex, ...ColorUtils.getTints(hex, 5)];
                    title = 'Tints (Lighter)';
                    break;
                default:
                    colors = [hex];
                    title = 'Colors';
            }

            return artifactResult(colors.map(color => color.toUpperCase()).join('\n'), title, { Base: hex });
        }, { label: 'Color Palette' }),
    },
];
