# KeySec workflow verification

The production browser tests open shared KeySec recipes and check results against synthetic fixtures. The input and expected results are in [workflow-fixtures.json](workflow-fixtures.json).

| Workflow | Checked behavior |
|---|---|
| Decode Base64 text | Preserve Unicode, blank lines and the final newline |
| Interpret hex as bytes | Preserve the original non-text bytes |
| Decompress and hash a gzip file | Hash the original bytes and match the reference digest |
| Recover from invalid UTF-8 | Show an error, clear stale output and decode the corrected input |
| Reopen a shared recipe | Reproduce the expected digest from the same input |

Run `npm run check` to build KeySec, then run `npm run test:browser` to verify these workflows in Chrome.
