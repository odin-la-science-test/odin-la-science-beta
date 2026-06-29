---
id: AgDR-0208
timestamp: 2026-05-29T04:30:00Z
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
    checklist: fragments/checklists/in-app-help-route-driver-js-tour-launcher-plus-external-docs.md
---

# In-app help — `/help` shell route (tour launcher + contextual hints + external-docs link) NOT a full in-app docs viewer; external Astro Starlight (per AgDR-0145) remains the canonical docs site

> In the context of multi-module SaaS facing in-app vs external docs, I decided a lightweight `/help` shell (tour launcher + contextual hints + link to Starlight docs) instead of embedding full in-app docs, accepting context switching for deep reading.

## Context

- Every SaaS faces the question: **should docs live inside the app or as an external site?** Three variants exist:
  - **External-only** (GitHub, Stripe, most B2B SaaS) — docs at `docs.product.com`; user clicks out from the app.
  - **In-app full docs** (Notion, Linear ship in-app help search + article viewer) — docs are embedded in a `/docs` or `/help` route within the app.
  - **Hybrid** — in-app help shell (tour launcher, contextual hints) + external full docs.
- Paved-road [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md) already adopts **Astro Starlight** for external standalone docs ([Starlight](https://starlight.astro.build/)) — *"Everything you need to build a stellar documentation website"*. Starlight is a *standalone* docs platform, not embeddable in-app.
- The gap: AgDR-0145 covers external docs but says nothing about in-app help. Without an explicit decision, consumers either:
  - Build a full `/docs` route + duplicate Starlight content (synchronisation hell).
  - Or have no in-app help at all (users abandon-search when stuck).
- The decision is *what minimum in-app help is the right grain* to avoid both failure modes.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — `/help` shell route as lightweight in-app help: tour launcher (replay onboarding tours per [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md) driver.js) + contextual hints + search box that opens external Starlight + keyboard shortcut `?` (chosen)** | Minimal scope (small surface, low maintenance); reuses driver.js + tour primitives already in [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md); search routes to external Starlight (single source of truth for docs content); `?` shortcut surfaces the help shell from any page; in-app productivity (replay tour without leaving the app) | Deep reading still requires external context switch; users must learn that "real docs" are external; search results open in new tab |
| B — Full in-app docs viewer (embed Starlight via iframe OR render MDX inside the app) | One-stop UX; never leaves the app | Iframe = SSO + theming + styling friction; native MDX = doc-content sync hell (every doc update requires app deploy); Starlight is explicitly NOT positioned as embeddable per Starlight docs |
| C — External-only (no in-app help at all) | Zero in-app surface to maintain | Users hit dead ends in-app; tour replay impossible; UX regression vs Notion/Linear peers |
| D — Vendor SaaS (Intercom help articles, HelpScout, Crisp) | Vendor-managed | Subscription cost; data egress; loses sovereignty positioning; UX vendor-controlled |

## Decision

Chosen: **Option A — lightweight `/help` shell route with tour launcher + contextual hints + external-docs search/link**, because:

1. **Right grain**: in-app help is for *actionable productivity* (replay this tour, show me the tip for this panel) — not for *long-form reading* (that's external docs). The split matches the cognitive split: productivity-now vs learn-deeply.

2. **Single source of truth for docs content**: Starlight ([AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md)) is the docs site; in-app help links to it. No content duplication.

3. **Reuses [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md) driver.js + tour primitives**: tour launcher in `/help` lets users replay any module's tour ad-hoc. Contextual hints + tip system also from AgDR-0146.

4. **`?` keyboard shortcut**: surfaces the help shell from any page (universal UX convention: `?` for help across web apps).

5. **Search box opens Starlight**: typing in the help search dispatches to the Starlight search URL (Starlight ships search natively per the docs). Single search experience.

6. **Iframe embedding rejected** (Option B): Starlight isn't positioned as embeddable; iframe SSO + theming + styling friction outweigh the "no context switch" benefit. The same docs in a new browser tab works fine.

7. **Native MDX rendering rejected** (Option B): doc-content sync between the docs repo and the app would require app rebuild + deploy for every doc update. Defeats the docs-as-fast-moving-content advantage.

8. **Boring choice (0 McKinley innovation tokens)**: in-app help shell + external docs is the boring SaaS pattern. Linear has done this for years. Zero invention.

9. **`standard-adoption` synthesis kind**: adopts the in-app-help-shell pattern + reuses Starlight + driver.js.

## Consequences

### Canonical contract (tier 3 checklist)

A checklist (`fragments/checklists/in-app-help-route-driver-js-tour-launcher-plus-external-docs.md`) enumerates the conformance items.

### `/help` route content

- **Top section**: search box (placeholder "Search docs..."). On submit → opens the external Starlight docs URL with `?q=<query>` in new tab (consumer configures the docs URL — example pattern: `docs.<product>.com`).
- **Tour launcher**: list of all module tours registered in the registry. Each tour has a "Start tour" button that fires the driver.js tour (per [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md)).
- **Quick links**: 4-6 manually-curated entry points to popular docs sections (e.g. "Getting started", "Keyboard shortcuts", "API reference").
- **Tips & Tricks**: rotating selection of contextual hints from the tips system.

### Keyboard shortcut

- `?` from any page (when not in an input) opens the `/help` route in a modal overlay (avoid full route navigation — preserves context).
- `Esc` closes.

### Composition with other paved-road AgDRs

- **[AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md)** — Starlight is the external docs site. `/help` search routes to it.
- **[AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md)** — driver.js tour primitives. `/help` is a registry of available tours.

### Trip-wires

- **(a) Search relevance**: if Starlight search URL doesn't accept query parameters, fall back to docs-site index pages (less precise but workable).
- **(b) Offline / air-gapped consumers**: when external docs are not reachable (intranet-only deployments), bundle a *minimal* set of MDX articles in the app for the offline mode. Single source of truth becomes the docs repo; the bundle is a build artefact.
- **(c) Per-role help**: if user role / academic-status implies different help content (e.g. student onboarding vs administrator setup), filter the quick links + tips per role.
- **(d) Help analytics**: track which tours/hints are accessed from `/help` — feed back to docs prioritisation.
- **(e) Docs branding consistency**: external Starlight site must look visually consistent with the app (same brand colors, typography). Trip-wire to share design tokens via [AgDR-0035](AgDR-0035-material-design-3-colors-via-build-time-generator.md) build-time generation if drift appears.
- **(f) Full in-app docs revisit**: if user telemetry shows >40% of help-search clicks bounce back to the app within 30s (signal: docs failed to answer), revisit native MDX rendering. Until then, the external split is the right choice.

## Baseline & Deviations

**Baseline:** [Starlight (Astro)](https://starlight.astro.build/) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260606174439/https://starlight.astro.build/
**SourceTier:** vendor-docs
**Alignment:** N/A

**Justification:** Starlight is the *external docs* baseline owned by [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md). This AgDR's scope is the *in-app help* layer that complements (not replaces) Starlight. No transverse standard prescribes "in-app help shell shape" — the decision is a SaaS-positioning convention. Linear / Notion in-app help peers inform the pattern.

## Artifacts

- This AgDR
- [Starlight (Astro)](https://starlight.astro.build/) — vendor-docs SourceTier — external docs (per AgDR-0145)
- [Linear — Help centre](https://linear.app/help) — vendor-docs SourceTier — in-app help shell peer
- [Notion — Help centre](https://www.notion.com/help) — vendor-docs SourceTier — in-app help peer
- [driver.js — Tour library](https://driverjs.com/) — community-repo SourceTier — tour primitives (per AgDR-0146)
- Related AgDRs:
  - [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md) — Astro Starlight (external docs)
  - [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md) — driver.js + tour patterns (in-app primitives)
  - [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) — `/help` route
  - [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) — fitness function for content sync (trip-wire e)
