/**
 * Export and sharing utilities
 */

import { Tool, ToolResult } from '@/types';
import { getToolById } from '@/core/registry';
import { publicInputs, encodeState, decodeState } from '@/core/privacy';

export interface ToolConfiguration {
  toolId: string;
  toolName: string;
  inputs: Record<string, unknown>;
  timestamp: number;
  version: string;
}

export interface ExportableResult {
  tool: Tool;
  inputs: Record<string, unknown>;
  result?: ToolResult;
  executionTime?: number;
  timestamp: number;
}

/**
 * Export tool configuration as JSON
 */
export function exportToolConfig(config: ToolConfiguration): string {
  const tool = getToolById(config.toolId);
  if (!tool) throw new Error('Unknown tool');
  return JSON.stringify({ ...config, inputs: publicInputs(tool, config.inputs) }, null, 2);
}

/**
 * Export results as formatted text report
 */
export function exportAsTextReport(data: ExportableResult): string {
  const lines = [
    '='.repeat(60),
    `Tool: ${data.tool.name}`,
    `Description: ${data.tool.description}`,
    `Execution Time: ${data.executionTime ? `${data.executionTime.toFixed(2)}ms` : 'N/A'}`,
    `Timestamp: ${new Date(data.timestamp).toISOString()}`,
    '='.repeat(60),
    '',
    'INPUTS:',
    JSON.stringify(publicInputs(data.tool, data.inputs), null, 2),
    '',
  ];

  if (data.result) {
    lines.push(
      'RESULT:',
      data.result.success ? 'SUCCESS' : 'ERROR',
      ''
    );

    if (data.result.output) {
      lines.push('Output:', String(data.result.output));
    }

    if (data.result.error) {
      lines.push('Error:', data.result.error);
    }

    if (data.result.metadata) {
      lines.push('', 'Metadata:', JSON.stringify(data.result.metadata, null, 2));
    }
  }

  return lines.join('\n');
}

/**
 * Export results as CSV
 */
export function exportAsCSV(results: ExportableResult[]): string {
  if (results.length === 0) return '';

  const headers = ['Tool Name', 'Input Keys', 'Output Length', 'Success', 'Execution Time (ms)', 'Timestamp'];
  const rows = results.map(r => [
    r.tool.name,
    Object.keys(r.inputs).join('; '),
    r.result?.output ? String(r.result.output).length : '0',
    r.result?.success ? 'Yes' : 'No',
    r.executionTime?.toFixed(2) || 'N/A',
    new Date(r.timestamp).toISOString(),
  ]);

  return [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');
}

/**
 * Export results as Markdown
 */
export function exportAsMarkdown(data: ExportableResult): string {
  const result = data.result;
  if (result?.output === undefined) return `# ${data.tool.name}\n\n${result?.error ?? 'No result'}\n`;
  const output = typeof result.output === 'string'
    ? result.output : Array.from(result.output, byte => byte.toString(16).padStart(2, '0')).join('');
  const longest = [...output.matchAll(/`+/g)].reduce((max, match) => Math.max(max, match[0].length), 0);
  const fence = '`'.repeat(Math.max(3, longest + 1));
  const language = typeof result.output === 'string' ? data.tool.outputLanguage ?? '' : 'text';
  return `# ${data.tool.name}\n\n${fence}${language}\n${output}${output.endsWith('\n') ? '' : '\n'}${fence}\n`;
}

/**
 * Generate shareable link with encoded configuration
 */
export function shareableSourceField(tool: Tool) {
  if (!['hash', 'encoding', 'text', 'parsers'].includes(tool.category) || tool.manualByDefault) return undefined;
  return tool.inputs.find(field => field.name === tool.primaryInput && !field.sensitive &&
    (field.type === 'text' || field.type === 'textarea'));
}

export function generateShareableLink(config: ToolConfiguration, includeSource = false): string {
  const safe = JSON.parse(exportToolConfig(config)) as ToolConfiguration;
  const tool = getToolById(config.toolId);
  const field = tool && includeSource ? shareableSourceField(tool) : undefined;
  if (field && typeof config.inputs[field.name] === 'string') safe.inputs[field.name] = config.inputs[field.name];
  const encoded = encodeState(safe);
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  return `${baseUrl}/tools/${config.toolId}#config=${encoded}`;
}

/**
 * Parse shareable link configuration
 */
export function parseShareableLink(searchParams: URLSearchParams): ToolConfiguration | null {
  try {
    const toolId = searchParams.get('tool');
    const configEncoded = searchParams.get('config');

    if (!configEncoded) {
      return null;
    }

    const config = decodeState(configEncoded) as ToolConfiguration;
    const tool = getToolById(config?.toolId);
    if (!tool || (toolId && tool.id !== toolId) || !config.inputs || typeof config.inputs !== 'object') return null;
    const inputs = publicInputs(tool, config.inputs);
    const field = shareableSourceField(tool);
    if (field && typeof config.inputs[field.name] === 'string') inputs[field.name] = config.inputs[field.name];
    return { ...config, inputs };
  } catch {
    return null;
  }
}

/**
 * Copy to clipboard with fallback
 */
export async function copyToClipboardSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const success = document.execCommand('copy');
    document.body.removeChild(textArea);

    return success;
  } catch {
    return false;
  }
}

/**
 * Download file with generated content
 */
export function downloadFile(content: string, filename: string, mimeType: string = 'text/plain'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

