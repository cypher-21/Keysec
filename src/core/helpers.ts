/**
 * Shared helper functions for keysec tools
 * Consolidated from duplicates across tools-*.ts files
 */

import { ToolResult } from './types';

/**
 * Safely coerce unknown value to string
 * @param v - Unknown value to coerce
 * @param d - Default value if not a string
 */
export const S = (v: unknown, d: string = ''): string =>
    typeof v === 'string' ? v : d;

/**
 * Safely coerce unknown value to number
 * @param v - Unknown value to coerce
 * @param d - Default value if not a number
 */
export const N = (v: unknown, d: number = 0): number =>
    typeof v === 'number' && Number.isFinite(v) ? v : d;

/**
 * Safely coerce unknown value to boolean
 * @param v - Unknown value to coerce
 * @param d - Default value if not a boolean
 */
export const B = (v: unknown, d: boolean = false): boolean =>
    typeof v === 'boolean' ? v : d;

/**
 * Options for wrapTool execution wrapper
 */
export interface WrapToolOptions {
    timeoutMs?: number;
    label?: string;
}

/**
 * Wrap a tool execution function with error handling and optional timeout
 * @param fn - Function to execute
 * @param options - Execution options
 */
export async function wrapTool(
    fn: () => string | ToolResult | Promise<string | ToolResult>,
    options: WrapToolOptions = {}
): Promise<ToolResult> {
    const { timeoutMs = 30000, label = 'Tool execution' } = options;

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const timeoutPromise = new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
        });

        const result = await Promise.race([
            Promise.resolve(fn()),
            timeoutPromise,
        ]);

        return typeof result === 'string' ? { success: true, output: result } : result;
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : String(error),
        };
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Common delimiter options for tools that process delimited data
 */
export const delimiterOptions: { label: string; value: string }[] = [
    { label: 'Space', value: ' ' },
    { label: 'Percent', value: '%' },
    { label: 'Comma', value: ',' },
    { label: 'Semi-colon', value: ';' },
    { label: 'Colon', value: ':' },
    { label: 'Line feed', value: '\n' },
    { label: 'CRLF', value: '\r\n' },
    { label: '0x', value: '0x' },
    { label: '\\x', value: '\\x' },
    { label: 'None', value: '' },
];

/**
 * Parse delimiter from value (handles escape sequences)
 */
export function parseDelimiter(value: string): string {
    const escapeMap: Record<string, string> = {
        '\\n': '\n',
        '\\r\\n': '\r\n',
        '\\t': '\t',
    };
    return escapeMap[value] ?? value;
}
