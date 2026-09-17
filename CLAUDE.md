# KeySec — Assistant Instructions & Context

This repository maintains comprehensive AI agent documentation and architecture guides in [AGENTS.md](AGENTS.md).

## Quick Reference
- **Core Guide:** Always consult [AGENTS.md](AGENTS.md) first before reading or modifying code.
- **Detailed Specifications:**
  - Architecture: [docs/architecture.md](docs/architecture.md)
  - Developer Guide: [docs/development.md](docs/development.md)
  - Toolkit Catalog: [docs/toolkits.md](docs/toolkits.md)
  - Security & Privacy: [docs/security.md](docs/security.md)
  - Recipe Engine: [docs/recipes.md](docs/recipes.md)
  - Roadmap & Gap Analysis: [docs/roadmap.md](docs/roadmap.md)

## Critical Constraints
1. **100% Client-Side:** Never add external network calls, server-side endpoints, or remote telemetry.
2. **Deterministic Execution:** Wrap tool logic with `wrapTool()` and sanitize inputs using `S()`, `N()`, or `B()`.
3. **Verification Command:** Always run `npm run check` to validate TypeScript types, linting, and static generation.
