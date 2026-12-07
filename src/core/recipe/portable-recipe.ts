const operations = new Map([
  ['From Base64', 'base64-decode'],
  ['To Base64', 'base64-encode'],
  ['URL Decode', 'url-decode'],
  ['URL Encode', 'url-encode'],
]);

/** Import known text operations with default settings. */
export function convertPortableRecipe(value: unknown) {
  if (!Array.isArray(value) || value.length > 100) throw new Error('Expected a portable recipe array of at most 100 operations');
  return {
    name: 'Imported text recipe',
    operations: value.map((op, index) => {
      const toolId = typeof op?.op === 'string' ? operations.get(op.op) : undefined;
      if (!toolId) throw new Error(`Unsupported operation at step ${index + 1}`);
      if (op.disabled || op.breakpoint || (op.args !== undefined && (!Array.isArray(op.args) || op.args.length !== 0))) {
        throw new Error(`Step ${index + 1}: only enabled operations with default (empty) arguments are supported`);
      }
      return { toolId, inputs: {} };
    }),
  };
}
