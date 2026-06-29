<!-- Source: AgDR-0201 -->

- [ ] Shell ships a global command palette accessible via `Cmd+K` (and dual `Cmd+P`) — single canonical shortcut, NOT project-invented variants.
- [ ] Modal surface: centred overlay, search input at top, results grouped by provider (each group has `resultTypeKey` i18n header + icon).
- [ ] Mode prefixes implemented: `>` commands-only, `@` entities-only, `#` tags-only, `?` help mode listing available prefixes.
- [ ] Min query length = 2 characters before provider fan-out (no per-keystroke noise).
- [ ] Per-provider max results = 5 displayed (scannable bounded list).
- [ ] Total results cap = 50 across all providers (network/UI bounded).
- [ ] Each module/domain registers a `SearchProvider` declaring `resultTypeKey`, `resultIcon`, `resultRoute`, `search(query)`, optional `searchByTag(tag)`.
- [ ] Commands are a parallel SPI — each module ships `Command[]` (declarative `{ id, labelKey, icon?, action }`).
- [ ] Shell knows the SPI interface, NOT module names — federation via the module registry (per AgDR-0046 frontend structure + per consumer's registry implementation).
- [ ] Empty state shows recent commands + user favourites (productivity-positive on first open).
- [ ] Result selection navigates via React Router 7 (AgDR-0044) using `resultRoute`.
- [ ] Per-provider `search()` is TanStack Query-backed (AgDR-0049) for caching + debouncing.
- [ ] `resultTypeKey` follows dotted i18n key convention (AgDR-0051).
- [ ] No backend-central `/api/global-search` aggregator at v1 (per-provider fan-out from frontend); pre-aggregation is trip-wire (b) when palette latency >300ms p95.
- [ ] Cross-provider rank order is alphabetical by `resultTypeKey` (predictable; not ML-scored).
- [ ] Commands (verbs) and entities (nouns) are visually distinct — different icons + group headers — avoid action-result conflation.
- [ ] Per-provider performance budget documented when index >100K items (must paginate backend-side).
