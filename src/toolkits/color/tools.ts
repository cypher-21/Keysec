/**
 * Color Toolkit - Tool definitions
 * Color conversion and WCAG accessibility checking
 * 
 * Migrated from lib/tools.ts colorTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { ColorUtils } from './utils';

export const colorTools: Tool[] = [
    {
        id: 'hex-to-rgb',
        name: 'HEX to RGB',
        description: 'Convert HEX color to RGB',
        category: 'color',
        keywords: ['hex', 'rgb', 'color', 'convert'],
        inputs: [
            { name: 'hex', type: 'text', label: 'HEX Color', placeholder: '#FF5733', required: true, validation: { maxLength: 9, pattern: '^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$', message: 'Invalid HEX color (e.g. #FF5733 or FF5733)' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const rgb = ColorUtils.hexToRgb(S(inputs.hex));
            return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        }, { label: 'HEX to RGB' }),
    },
    {
        id: 'rgb-to-hex',
        name: 'RGB to HEX',
        description: 'Convert RGB to HEX color',
        category: 'color',
        keywords: ['rgb', 'hex', 'color', 'convert'],
        inputs: [
            { name: 'r', type: 'number', label: 'Red', min: 0, max: 255, defaultValue: 255, required: true },
            { name: 'g', type: 'number', label: 'Green', min: 0, max: 255, defaultValue: 87, required: true },
            { name: 'b', type: 'number', label: 'Blue', min: 0, max: 255, defaultValue: 51, required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            return ColorUtils.rgbToHex(N(inputs.r, 0), N(inputs.g, 0), N(inputs.b, 0));
        }, { label: 'RGB to HEX' }),
    },
    {
        id: 'wcag-contrast',
        name: 'WCAG Contrast Checker',
        description: 'Check color contrast for accessibility',
        category: 'color',
        keywords: ['wcag', 'contrast', 'accessibility', 'a11y', 'color'],
        inputs: [
            { name: 'color1', type: 'text', label: 'Foreground (HEX)', placeholder: '#000000', required: true, validation: { maxLength: 9, pattern: '^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$', message: 'Invalid HEX color' } },
            { name: 'color2', type: 'text', label: 'Background (HEX)', placeholder: '#FFFFFF', required: true, validation: { maxLength: 9, pattern: '^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$', message: 'Invalid HEX color' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = ColorUtils.checkWCAGCompliance(S(inputs.color1), S(inputs.color2));
            return `Contrast Ratio: ${result.ratio}:1\n\nWCAG AA: ${result.aa ? '✅ PASS' : '❌ FAIL'}\nWCAG AAA: ${result.aaa ? '✅ PASS' : '❌ FAIL'}\nAA Large: ${result.aaLarge ? '✅ PASS' : '❌ FAIL'}\nAAA Large: ${result.aaaLarge ? '✅ PASS' : '❌ FAIL'}`;
        }, { label: 'WCAG Contrast' }),
    },
];
