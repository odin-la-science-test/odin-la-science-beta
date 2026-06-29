---
id: AgDR-0201
timestamp: 2026-05-29T01:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/command-palette-cmd-k-federated-provider-spi-shell-search.md
---

# Command palette (Cmd+K) with mode prefixes (`>` commands, `@` entities, `#` tags) + federated provider SPI as the canonical shell-level search/action surface

> In the context of multi-module SaaS shells facing the global-search-and-action design choice, I decided a Cmd+K command palette with mode prefixes + per-domain provider SPI federation as the canonical surface, accepting per-module provider authoring discipline.

## Context

- Any multi-module SaaS shell (5+ functional domains) needs a **single, keyboard-accessible action+search surface** — without it, users navigate via mouse-only menus and search becomes per-page-bar. The cost of NOT having a command palette compounds with module count.
- The industry has converged on the same pattern over 20 years:
  - **macOS Spotlight** (2005, [Wikipedia](https://en.wikipedia.org/wiki/Spotlight_%28software%29)) — *"federated search experience spanning local and online resources"*, aggregating *"local files and documents, applications, web results, Wikipedia articles, Maps data, and device-specific content"* with results *"organized by category"*. The historical foundation.
  - **VS Code Command Palette** (⇧⌘P / Ctrl+Shift+P, [contribution points docs](https://code.visualstudio.com/api/references/contribution-points)) — `contributes.commands` registers actions; mode prefixes `>` (commands), `@` (symbols), `#` (workspace symbols), `:` (line number), `?` (help) per the canonical IDE pattern.
  - **Notion** ([keyboard shortcuts](https://www.notion.com/help/keyboard-shortcuts)) — *"Use `cmd/ctrl + P` or `cmd/ctrl + K` to open search or jump to a recently viewed page"*. Dual key shortcut now the de-facto SaaS standard.
  - **Slack search modifiers** ([search docs](https://slack.com/help/articles/202528808-Search-in-Slack)) — `from:` `in:` `has:` `before:` `after:` `with:` modifiers refine the global search. Cross-domain coverage: *"Messages, Files, People, Channels, or Canvases"* — federated by content type.
  - **Linear, GitHub, Figma, Discord** all ship Cmd+K + mode prefixes.
- The architectural decision splits into two coupled concerns:
  - **UI surface**: one keyboard shortcut, one modal overlay, mode-prefix mini-language for switching context (action vs entity vs tag).
  - **Provider federation**: each domain/module contributes a search provider; the shell aggregates results without coupling to module names.
- The paved road has no AgDR on shell-level command palette or federated-search architecture. Confirmed gap via `grep -i "command.palette|cmd.+.k|federated.search|provider.spi" docs/agdr/`. The closest related decisions: [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) routing, [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) folder structure — neither prescribes a global action surface.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Cmd+K command palette + mode prefixes (`>` commands, `@` entities, `#` tags) + federated provider SPI per domain (chosen)** | Industry-universal pattern (Spotlight 2005, VS Code, Notion, Slack, Linear, GitHub, Figma, Discord all converge); one keyboard shortcut for actions + search (Fitts's Law — fastest path to any feature); mode prefixes provide a tiny grammar that scales with modules without overloading the input (commands vs entities vs tags); federated provider SPI inverts the dependency (shell ↔ per-module providers, no shell knows module names); composes with module-registry pattern (each module declares its provider on registration) | Modal UI requires keyboard discipline (mouse users need a visible button to trigger it); mode-prefix discoverability requires onboarding (`?` help mode or a `Cmd+K → ? prefixes` hint); per-module provider authoring overhead (each module ships a `search(query)` hook) |
| B — Per-page search bars only (no global Cmd+K) | No new infrastructure | At 5+ modules, every page reinvents its own search; cross-module discovery is impossible; mouse-only navigation; loses 20 years of IDE/SaaS UX consensus |
| C — Global search bar in the chrome (no modal, always visible) | Always-on discoverability | Eats permanent chrome real estate; can't host the mode-prefix mini-language without UX confusion; doesn't double as an action launcher (Cmd+K paradigm covers both with one surface) |
| D — Central backend search service (single `/api/search` endpoint aggregating modules backend-side) | One endpoint, one cache layer | Backend coupling explosion (every module must push to central feed); breaks bounded-context decoupling; index synchronisation complexity; doesn't help the *action* side (commands are not data) |
| E — External search vendor (Algolia, Elasticsearch Service) | Operationally outsourced | SaaS cost growing with index size; sovereignty concerns for European/self-hosted consumers; doesn't help the *action* side; overkill for ≤ 10M items |

## Decision

Chosen: **Option A — Cmd+K command palette with mode prefixes + federated provider SPI per domain**, because:

1. **20-year industry convergence (Spotlight 2005 → VS Code → Notion → Slack → Linear → GitHub → Figma → Discord)**: the pattern has been independently arrived at by every major SaaS at multi-module scale. The boring choice has accumulated enormous design evidence — copying it spends 0 innovation tokens.

2. **One surface for both actions AND search** (Option C rejected): the same Cmd+K covers "what can I do now?" (commands) and "where is X?" (entities/tags). VS Code formalised this duality with prefix modes; the dual `Cmd+P`/`Cmd+K` Notion shortcut confirms it's the *expected* SaaS shortcut.

3. **Mode prefixes are a tiny, scalable mini-language**: `>` = command, `@` = entity (people, items, ...), `#` = tag, `?` = help. Each prefix opens a different filter without requiring a new keyboard shortcut. As modules grow, the same 3-4 prefixes cover them. Slack's `from:`/`in:`/`has:` modifiers are the same idea applied to query refinement. VS Code uses `:` (line) and `?` (help) on top.

4. **Federated provider SPI inverts the dependency** (Option D rejected): instead of the shell aggregating backend feeds, the shell defines a `SearchProvider` interface and each module *registers* a provider in its definition. The shell knows the interface, not the modules. Aligns with hexagonal architecture ([AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) flat-module pattern adapts to this).

5. **Per-module provider scope is the right grain**: each module is the authority on its own content (its filters, scoring, ranking). Cross-module ranking (which group of results to show first) is shell policy, not provider policy.

6. **Backend-central (Option D) and external vendor (Option E) rejected**: both shift the cost without delivering the action-launcher benefit. The decision is structural, not infrastructural.

7. **Boring choice (0 McKinley innovation tokens)**: Cmd+K + mode prefixes + per-domain provider federation = 20+ years of refined industry consensus. Zero invention.

8. **`standard-adoption` synthesis kind**: this AgDR adopts the canonical pattern verbatim from VS Code + Slack + Notion + Spotlight. Not `meta-policy`.

## Consequences

### Canonical config

A checklist (`fragments/checklists/command-palette-cmd-k-federated-provider-spi-shell-search.md`) enumerates the shell-side and provider-side conformance items — tier 3 fitness function (manual review).

### UI surface contract

- **Keyboard shortcut**: `Cmd+K` (macOS) / `Ctrl+K` (Windows/Linux). Optionally also `Cmd+P` / `Ctrl+P` as the dual entry per Notion. Single canonical entry; do not invent project-specific shortcuts.
- **Modal**: full-width centered overlay; search input at top; categorised results below grouped by provider (each provider declares a `resultTypeLabel` + icon). Empty state shows recent commands + favourites.
- **Mode prefixes**:
  - (none) — default: all providers fan-out + commands.
  - `>` — commands-only mode (action launcher).
  - `@` — entity-only mode (cross-module objects: people, items, pages).
  - `#` — tag-only mode (when tagging is supported).
  - `?` — help mode (lists available prefixes + their shortcuts).
  - **natural language** (no prefix, no exact command match) — `ask` mode: an LLM resolution layer maps the phrase onto an already-declared command/provider (per [AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md)). The deterministic prefixes above stay LLM-free; `ask` fires only on free-form input and never widens the user's authorization.
- **Min query length**: 2 characters before fan-out (avoid noise on every keystroke).
- **Per-provider max results**: 5 (small enough to scan, large enough to be useful).
- **Total results cap**: 50 (across all providers).

### Provider SPI contract

Each module (or domain) registers a provider implementing:

```typescript
interface SearchProvider {
  /** i18n key for the result group header (e.g. "People", "Documents", "Tasks") */
  resultTypeKey: string;
  /** Icon for results from this provider */
  resultIcon: string;
  /** Route or action to navigate when a result is selected */
  resultRoute: string;
  /** Full-text search (default mode + `@` mode) */
  search: (query: string) => Promise<SearchResult[]>;
  /** Tag-prefix search (`#` mode) — presence = module supports tag search */
  searchByTag?: (tag: string) => Promise<SearchResult[]>;
}

interface SearchResult {
  id: string | number;
  title: string;
  subtitle?: string;
  tags?: string[];
}
```

Commands are a parallel SPI (each module registers `Command[]` declarative). Mode `>` filters across commands; mode (none) merges commands + entities.

### Composition with other paved-road AgDRs

- **[AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) (React Router 7)** — `resultRoute` is a React Router path. Selecting a result navigates via the router.
- **[AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) (folder structure)** — each scene/feature declares its provider; the shell aggregates via the registry.
- **[AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query)** — each provider's `search()` function is typically TanStack-Query-backed for caching + debouncing.
- **[AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (i18n)** — `resultTypeKey` is an i18n key per the dotted convention.

### Trip-wires

- **(a) Discoverability of mode prefixes**: if telemetry shows users rarely use prefixes, add a static hint row in the modal ("`>` for commands, `@` for items, `#` for tags") and a `?` help mode.
- **(b) Backend pre-aggregation**: if 10+ modules cause palette latency >300ms p95, introduce a backend `/api/global-search` proxy that fans out server-side (still per-provider — just hop reduction).
- **(c) Cross-module ranking quality**: per-provider ranks are per-domain optimal. Cross-provider ranking (which group first?) is shell policy — use simple alphabetical or recently-used heuristic; resist ML cross-ranking until justified by complaints.
- **(d) Mode prefix collision**: if a module needs a 5th prefix (e.g. `~` for archived items), document the new prefix in the paved-road checklist and update the `?` help mode.
- **(e) Action-result conflation**: keep commands (verbs: "Delete project") visually distinct from entities (nouns: "Project X"). Different icons + group headers.
- **(f) Performance on large indices**: when a provider has >100K items, its `search()` must use backend pagination + caching; document the per-provider performance budget.
- **(g) Provider/command authoring coverage (enforced, not advisory)**: "everything reachable from Cmd+K" — and the `ask` resolution layer on top ([AgDR-0217](AgDR-0217-ai-resolution-layer-over-command-palette-spi.md)) — holds only if **every UI-reachable module declares its provider + commands**. A module that ships UI without declaring its SPI is a conformance miss, caught by the checklist (this AgDR's + AgDR-0217's). The `ask` layer can only resolve onto what modules have exposed; silent under-coverage degrades it module by module.

## Baseline & Deviations

**Baseline:** [Visual Studio Code — Extension API contribution points (`contributes.commands`)](https://code.visualstudio.com/api/references/contribution-points) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260529012551/https://code.visualstudio.com/api/references/contribution-points
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Keyboard shortcut | VS Code: `⇧⌘P` (Shift+Cmd+P) primary; `⌘P` for file quick-open | Paved-road: `Cmd+K` primary; `Cmd+P` dual entry | Notion/Linear/Slack/GitHub converge on `Cmd+K` for SaaS — different audience than IDE. `Cmd+P` retained as dual entry for VS Code muscle memory |
| Mode prefix set | VS Code: `>` commands, `@` symbols, `#` workspace, `:` line, `?` help | Paved-road: `>` commands, `@` entities, `#` tags, `?` help | Drop `:` (line number — IDE-specific); add `#` as tags (more generic than "workspace symbols") |
| Provider granularity | VS Code: per-extension contribution | Paved-road: per-module (or per-domain) contribution via the registry | Same pattern, adapted to module-registry vocabulary |
| Cross-provider ranking | VS Code: per-extension order (extension-installation order) | Paved-road: alphabetical by `resultTypeKey` (trip-wire c) | Predictable ordering for end-users; per-extension order is invisible UX |
| Federation scope | Spotlight: local + web + cloud | Paved-road: provider-scoped only (no web/external default) | Predictable behaviour; external sources are opt-in providers (e.g. a search-the-web provider) — not default |
| Modifier syntax (Slack-style) | Slack: `from:` `in:` `has:` `before:` `after:` `with:` | Paved-road: NOT in this AgDR — modifier syntax is per-provider extension. Mode prefixes are shell-level | Mode prefixes (`>` `@` `#`) are the shell vocabulary; per-provider modifiers (e.g. `is:done` for a tasks provider) are per-provider |

## Artifacts

- This AgDR
- [Visual Studio Code — Contribution points (`contributes.commands`)](https://code.visualstudio.com/api/references/contribution-points) — vendor-docs SourceTier — primary baseline for command palette pattern
- [Notion — Keyboard shortcuts (`Cmd+K` / `Cmd+P`)](https://www.notion.com/help/keyboard-shortcuts) — vendor-docs SourceTier — dual shortcut convention
- [Slack — Search in Slack (modifiers `from:` `in:` `has:`)](https://slack.com/help/articles/202528808-Search-in-Slack) — vendor-docs SourceTier — query modifier reference
- [Wikipedia — Spotlight (Apple)](https://en.wikipedia.org/wiki/Spotlight_%28software%29) — community-repo SourceTier — historical foundation (2005) of federated search + categorised results
- [Linear — Keyboard shortcuts](https://linear.app/docs) — vendor-docs SourceTier — Cmd+K command bar peer
- [GitHub — Global search](https://docs.github.com/en/search-github/searching-on-github) — vendor-docs SourceTier — search prefix peer (`type:` `repo:` etc.)
- Related AgDRs:
  - [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) — React Router 7 (result navigation)
  - [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) — folder structure (per-feature provider declaration)
  - [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) — TanStack Query (per-provider query caching)
  - [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) — i18n (`resultTypeKey` per dotted-key convention)
  - [AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) — flat-feature-module backend pattern (compose with provider SPI)
