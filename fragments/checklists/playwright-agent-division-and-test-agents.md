# Checklist — agent-driven Playwright division rule + Test Agents (AgDR-0238)

Manual review checklist (PR review / skill authoring / periodic sweep). Each item maps to the AgDR-0238 decision.

- [ ] Live Playwright-MCP browsing in this change is **one-off work** (exploration, bug repro, fix verification, selector gathering, verification-skill oracle run) — not a recurring check.
- [ ] Every **recurring** check touched here exists as a committed `@playwright/test` spec (AgDR-0115), run headless with a machine-readable reporter (`json`/`junit`; html reporter `open: 'never'`).
- [ ] Confirmed MCP findings / stabilized explored flows were **graduated** into committed regression specs (or the skip is documented).
- [ ] `npx playwright init-agents` definitions are present and were **regenerated after the last Playwright upgrade**; `--loop` matches the active orchestrator (claude today, opencode post-AgDR-0157).
- [ ] A failing spec was first handed to the **healer** before human / bespoke-agent re-authoring.
- [ ] Any MCP launch conforms to the AgDR-0172 activation profile (exact pin, `--isolated` + `--storage-state` per role, `--allowed-origins`, `--secrets`, `--output-dir .playwright-mcp`).
