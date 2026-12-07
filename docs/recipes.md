# Recipe contracts

The canonical types live in `src/core/types.ts`. `src/core/recipe/engine.ts` orchestrates steps through the same `executeTool` service used by the standalone UI.

## Inputs and outputs

Each compatible tool declares `primaryInput` and `inputKind` (`text` or `bytes`). The engine maps the previous result to that input and preserves all other configured parameters. Shared validation applies defaults, validates options and enforces bounds. File/custom-route/reference tools are excluded. An explicit opt-in can override category exclusion, but cannot bypass the required input contract.

Binary results remain `Uint8Array`. A binary-to-text mismatch fails with an actionable error. `hex-to-bytes`, `utf8-to-bytes`, `bytes-to-hex`, `bytes-to-base64` and `bytes-to-utf8` provide explicit conversions; invalid UTF-8 is rejected. Final binary output is rendered as hex and labeled in execution metadata.

Execution snapshots copy operations and never put results into saved recipe definitions. Each execution owns its own state; singleton history does not retain inputs. The browser runner terminates workers on cancellation and timeout. Recipes are limited to 100 steps. A breakpoint returns the output of completed steps, without running the breakpoint operation.

## Persistence and sharing

`exportRecipe` produces a versioned schema of IDs, names, public settings and enabled/breakpoint flags. Source data, secret parameters, live tool objects and execution results are excluded. Enter secrets again after loading. Names/descriptions are preserved; do not put confidential data there.

Share URLs use `/recipes#r=...`. Imports are bounded, validated and rehydrated only from known compatible tools. Legacy compact links and saved records are sanitized on import. URL fragments are readable by recipients and are not encryption.

## Portable text recipes

The JSON importer accepts arrays with these operations: `From Base64`, `To Base64`, `URL Decode`, `URL Encode`. Only omitted or empty `args` are supported. Non-default options, disabled operations, breakpoints and unsupported operations are rejected with the step number. This subset is intended for text workflows.

Example:

```json
[{"op":"From Base64","args":[]},{"op":"URL Decode","args":[]}]
```

Use native KeySec byte operations for binary pipelines. Each new portable operation requires argument and byte-semantics tests.

## Base64 and compression output

**Base64 Decode** treats wrapped lines as one value by default. For separate values, select **Whitespace-separated values**. **UTF-8 text** rejects invalid byte sequences. Select **Raw bytes** when the decoded data is binary, or when a later recipe step needs the original bytes.

**Gzip Decompress** also offers **Raw bytes**. Text decompression rejects invalid UTF-8 and preserves a leading BOM. Zlib compression always writes a zlib wrapper. Use **Raw Deflate** when a consumer requires a stream without that wrapper.

**LZ Compress** writes KeySec's versioned UTF-8 LZW representation as Base64. **LZ Decompress** still accepts legacy KeySec streams that used byte-range characters. Text already corrupted by the old encoder cannot be reconstructed reliably.

## Checking outputs and recipes

`npm run check` records catalog execution and expected-answer checks in [tool-audit-baseline.json](tool-audit-baseline.json). After a production build, `npm run test:browser` writes `test-results/catalog-verification.json`, which keeps execution, reference, and browser checks separate. Browser coverage in that file describes the tests selected for that run.

Text transformations such as JSON to TOON and Prompt Cleaner return only the transformed text. Preview statistics are separate metadata. Copy, download, and subsequent recipe steps consume the transformed text. A recipe that previously removed the tool's decorative heading may no longer need that step.
