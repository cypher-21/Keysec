# Recipe contracts

The canonical types live in `src/core/types.ts`. `src/core/recipe/engine.ts` orchestrates steps through the same `executeTool` service used by the standalone UI.

## Inputs and outputs

Each compatible tool declares `primaryInput` and `inputKind` (`text` or `bytes`). The engine maps the previous result to that input and preserves all other configured parameters. Shared validation applies defaults, validates options and enforces bounds. File/custom-route/reference tools are excluded. An explicit opt-in can override category exclusion, but cannot bypass the required input contract.

Binary results remain `Uint8Array`. A binary-to-text mismatch fails with an actionable error. `hex-to-bytes`, `utf8-to-bytes`, `bytes-to-hex`, `bytes-to-base64` and `bytes-to-utf8` provide explicit conversions; invalid UTF-8 is rejected. Final binary output is rendered as hex and labeled in execution metadata.

Execution snapshots copy operations and never put results into saved recipe definitions. Each execution owns its own state; singleton history does not retain inputs. The browser runner terminates workers on cancellation and timeout. Recipes are limited to 100 steps. A breakpoint returns the output of completed steps, without running the breakpoint operation.

## Persistence and sharing

`exportRecipe` produces a versioned schema of IDs, names, public settings and enabled/breakpoint flags. Source data, secret parameters, live tool objects and execution results are excluded. Enter secrets again after loading. Names/descriptions are preserved; do not put confidential data there.

Share URLs use `/recipes#r=...`. Imports are bounded, validated and rehydrated only from known compatible tools. Legacy compact links and saved records are sanitized on import. URL fragments are readable by recipients and are not encryption.

## CyberChef interoperability

The JSON importer accepts arrays with these operations: `From Base64`, `To Base64`, `URL Decode`, `URL Encode`. Only omitted or empty `args` are supported. Non-default options, disabled operations, breakpoints and unsupported operations are rejected with the step number. This subset is intended for text workflows; binary CyberChef semantics are not claimed to be equivalent.

Example:

```json
[{"op":"From Base64","args":[]},{"op":"URL Decode","args":[]}]
```

Use native KeySec byte operations for binary pipelines. Broader CyberChef compatibility requires explicit per-operation argument and byte-semantics tests, not guessed mappings.
