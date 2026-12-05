# Product quality audit plan

1. Inventory every registered tool and its input/output contract. Generate a per-tool evidence ledger; distinguish execution checks from UI and correctness checks.
2. Repair shared defaults, execution lifecycle, cancellation, reset and loading behavior. Verify reported generators with known-answer or structural assertions.
3. Introduce explicit presentation metadata. Preserve raw output exactly for code, Markdown, YAML, copy and downloads. Replace decorative report strings at their producers.
4. Exercise every catalog entry using valid fixtures, malformed/empty inputs and option variants. Track browser-only and custom tool coverage explicitly.
5. Apply a restrained design system to navigation, discovery, forms, result panels and dashboards; verify dark/light and responsive layouts.
6. Run the full repository check and production browser verification. Document unresolved cases without claiming untested tools work.
