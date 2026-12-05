# KeySec interface system

The interface uses neutral surfaces and a restrained teal action color. Color communicates state or actual data; category identity uses labels rather than a different accent for every category.

- Typography: system sans-serif for navigation and explanations; system monospace for payloads, keys, code and numeric data. Main heading 30–36 px; section headings 16–20 px; body 14–16 px; helper text 12 px. Body line-height 1.5–1.65.
- Spacing: 4 px base unit, 8–12 px control gaps, 16–24 px panel padding, 32–48 px separation between page regions.
- Surfaces: background, card, muted and popover tokens; visible borders; 6 px default control radius. Shadows reserved for overlays. No decorative gradient backdrop or floating orbs.
- States: visible keyboard focus, labeled controls, disabled duplicate execution, semantic error messages and a reserved inline processing status. Processing status is delayed 250 ms while real work continues; results are never artificially delayed.
- Execution: explicit Run by default; opt-in live execution after edits. Existing output stays visible during execution. Cancel terminates worker tasks. Main-thread image work cannot be forcibly interrupted; stale results are ignored.
- Results: source data is preserved for copy and export. Reports use typed metadata and semantic definition lists. Converted images have previews and actual image downloads. Markdown tables have a preview/source toggle. Raw HTML from input is never injected.
- Responsive layout: category navigation scrolls horizontally on narrow screens; catalog rows stack; workbench panels stack on mobile. Desktop split panes support pointer dragging and keyboard arrow adjustment.

Semantic tokens are defined in `src/app/globals.css`; shared controls live in `src/components/ui`. Review contrast and layout in both themes when adding components.
