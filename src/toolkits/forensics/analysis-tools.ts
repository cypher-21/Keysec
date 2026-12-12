import type { Tool } from '@/core/types';
import { S, N, B, wrapTool } from '@/core/helpers';
import { artifactResult } from '@/core/presentation';
import { extractIndicators, indicatorsCSV, defang, refang, guidedDecode, convertTimestamp, analyzeEmail, inspectHar, inspectSigma, triageFile, type Epoch } from './analysis';

const textInput = { name: 'text', type: 'textarea' as const, label: 'Input', required: true, validation: { maxLength: 1_000_000 } };
const base = { category: 'forensics', execution: 'worker' as const, primaryInput: 'text', inputKind: 'text' as const, recipeCompatible: true };
function report(value: unknown) { return { success: true, output: JSON.stringify(value, null, 2), metadata: { analysis: value } }; }

export const analysisTools: Tool[] = [
  { ...base, id: 'ioc-extractor', name: 'Indicator Extractor', description: 'Extract and deduplicate candidate indicators with source locations; no reputation lookup', keywords: ['ioc', 'ip', 'domain', 'cve', 'soc', 'triage'],
    inputs: [textInput, { name: 'format', type: 'select', label: 'Output format', defaultValue: 'json', options: [{ label: 'JSON', value: 'json' }, { label: 'CSV', value: 'csv' }] }, { name: 'defang', type: 'checkbox', label: 'Defang output', defaultValue: true }],
    execute: async inputs => wrapTool(() => {
      const items = extractIndicators(S(inputs.text));
      if (S(inputs.format, 'json') === 'csv') return indicatorsCSV(items, B(inputs.defang, true));
      return report({ indicators: items.map(item => ({ ...item, value: B(inputs.defang, true) ? defang(item.value) : item.value })), limitation: 'Candidates only, not evidence of maliciousness. Locations refer to the original input; URL/domain matches may overlap.' });
    }) },
  { ...base, id: 'indicator-defang', name: 'Defang / Refang', description: 'Make indicators non-clickable or restore their spelling without visiting them', keywords: ['defang', 'refang', 'ioc'],
    inputs: [textInput, { name: 'mode', type: 'select', label: 'Mode', defaultValue: 'defang', options: [{ label: 'Defang', value: 'defang' }, { label: 'Refang', value: 'refang' }] }],
    execute: async inputs => wrapTool(() => S(inputs.text).split('\n').map(line => S(inputs.mode) === 'refang' ? refang(line) : defang(line)).join('\n')) },
  { ...base, id: 'guided-decode', name: 'Guided Decode', description: 'Explore bounded Base64, hex and URL decoding candidates with visible transformation paths', keywords: ['magic', 'decode', 'layers', 'ctf', 'investigate'],
    inputs: [textInput, { name: 'depth', type: 'number', label: 'Maximum layers', min: 1, max: 6, defaultValue: 4 }],
    execute: async inputs => wrapTool(() => report({ candidates: guidedDecode(S(inputs.text), N(inputs.depth, 4)), limitation: 'Candidates are hypotheses. Only valid UTF-8 text is shown; binary data is not guessed.' })) },
  { ...base, id: 'forensic-timestamp', name: 'Forensic Timestamp Converter', description: 'Convert exact Unix, FileTime, WebKit and Mac HFS+ epochs with UTC display', keywords: ['epoch', 'filetime', 'webkit', 'timestamp', 'timeline'],
    inputs: [textInput, { name: 'epoch', type: 'select', label: 'Input epoch', defaultValue: 'unix-s', options: ['unix-s', 'unix-ms', 'unix-us', 'unix-ns', 'filetime', 'webkit', 'mac'].map(value => ({ label: value, value })) }],
    execute: async inputs => wrapTool(() => report(convertTimestamp(S(inputs.text), S(inputs.epoch, 'unix-s') as Epoch))) },
  { ...base, id: 'email-header-analyzer', name: 'Email Header Analyzer', description: 'Inspect supplied email headers, reported hops and indicators; does not verify authentication', keywords: ['email', 'phishing', 'headers', 'received', 'dkim', 'spf'],
    inputs: [textInput], execute: async inputs => wrapTool(() => report(analyzeEmail(S(inputs.text)))) },
  { ...base, id: 'har-inspector',
        outputFormat: 'code', outputLanguage: 'json', name: 'HAR Inspector & Redacted Summary', description: 'Summarize local HAR captures with bodies, cookies and URL paths excluded', keywords: ['har', 'http', 'headers', 'redact', 'cookies'],
    inputs: [{ ...textInput, validation: { maxLength: 5_000_000 } }], execute: async inputs => wrapTool(() => report(inspectHar(S(inputs.text)))) },
  { ...base, id: 'sigma-structure-check', name: 'Sigma Structure Check', description: 'Check basic rule structure and explain selectors; no compilation or detection execution', keywords: ['sigma', 'rule', 'detection', 'yaml', 'soc'],
    inputs: [textInput], execute: async inputs => wrapTool(() => report(inspectSigma(S(inputs.text)))) },
  { category: 'forensics', execution: 'worker', recipeCompatible: false, id: 'file-triage', name: 'File Triage Report', description: 'Combine local SHA-256, signature, entropy and sampled strings into one report', keywords: ['file', 'triage', 'hash', 'entropy', 'strings', 'report'],
    outputLanguage: 'json',
    inputs: [{ name: 'file', type: 'file', label: 'File', required: true, maxSize: 20 * 1024 * 1024 }],
    execute: async inputs => wrapTool(async () => {
      const result = await triageFile(inputs.file as File);
      return artifactResult(JSON.stringify(result, null, 2), 'File triage report', {
        File: result.name, Bytes: result.size, 'SHA-256': result.sha256,
        Signature: result.signature.description, 'Entropy (bits per byte)': Number(result.entropyBitsPerByte.toFixed(4)),
        'Sampled strings': result.strings.length,
      });
    }) },
];
