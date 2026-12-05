/** Explicit, deliberately small compatibility surface. Non-default options fail closed. */
export function convertCyberChef(value: unknown): { name: string; operations: { toolId: string; inputs: Record<string, unknown> }[] } {
  if (!Array.isArray(value) || value.length > 100) throw new Error('Expected a CyberChef recipe array of at most 100 operations');
  const mapping: Record<string, string> = { 'From Base64': 'base64-decode', 'To Base64': 'base64-encode', 'URL Decode': 'url-decode', 'URL Encode': 'url-encode' };
  return { name: 'Imported CyberChef text recipe', operations: value.map((op, index) => {
    if (!op || typeof op.op !== 'string' || !mapping[op.op]) throw new Error(`Unsupported CyberChef operation at step ${index + 1}: ${op?.op}`);
    if (op.disabled || op.breakpoint || (Array.isArray(op.args) && op.args.length > 0) || (op.args !== undefined && !Array.isArray(op.args))) throw new Error(`Step ${index + 1}: only enabled operations with default (empty) arguments are supported`);
    return { toolId: mapping[op.op], inputs: {} };
  }) };
}
