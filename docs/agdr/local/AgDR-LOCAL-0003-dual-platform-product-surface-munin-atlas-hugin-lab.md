---
id: AgDR-LOCAL-0003
timestamp: 2026-05-28T22:45:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-29
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/accent-colors.ts
---

# Dual-platform product surface — Munin Atlas (catalog) ⟂ Hugin Lab (workflow) as broad-shallow IA

> In the context of OLS, facing 40+ heterogeneous modules and a dual positioning (apprentissage + labo), I decided a two-platform surface (Munin Atlas catalog ⟂ Hugin Lab workflow) to achieve broad-shallow IA clarity, accepting two parallel hubs to maintain.

## Context

- OLS bundles two product categories competitors keep separate: **scientific apprentissage** (AMBOSS / Osmosis-style catalog) + **LIMS workflow** (Benchling / STARLIMS-style tooling). The product positioning explicitly leans on this dual axis as differentiator ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §1).
- 40+ modules are planned across the two categories. Dropping them into a flat catalog hits Nielsen Norman's documented failure mode for **broad menus with similar/overlapping categories**: *"flat hierarchies with more categories can overwhelm users with long, cluttered menus"*; conversely a deep nested IA traps content under *"multiple intervening layers"* ([NN/g — Flat vs. Deep Website Hierarchies](https://www.nngroup.com/articles/flat-vs-deep-hierarchy/)).
- The paved road has no AgDR on product surface partition / portal taxonomy. AgDR-0046 covers folder structure (`scenes/<feature>/`); AgDR-0044 covers React Router 7; AgDR-0021 covers monorepo organisation. None prescribes one-vs-N hubs at the product surface. Confirmed gap via `grep -ri "platform|dual|hub|/atlas|/lab|portal" docs/agdr/` over the spr corpus.
- Current OLS code already encodes the duality: [`apps/web/src/lib/accent-colors.ts`](../../../apps/web/src/lib/accent-colors.ts) declares `MUNIN_PRIMARY` (violet, `/atlas/*`, dots background) + `HUGIN_PRIMARY` (emerald, `/lab/*`, grids background) + a `SYSTEM_ROUTES` neutral set; [`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) partitions module keys into `MUNIN_ATLAS_KEYS` (Atlas, FREE+PRO) + `HUGIN_LAB_COMMON_KEYS` (Lab, FREE+PRO) + `HUGIN_LAB_PROFESSIONAL_KEYS` (Lab, PRO only); routing surfaces `MuninAtlasPage` (`/atlas`) + `HuginLabPage` (`/lab`) hubs with `crossNav` between them.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Two named platforms (Munin Atlas catalog / Hugin Lab workflow) with `/atlas/*` `/lab/*` URL groups, accent + background duality, role-tier-keyed access lists (chosen)** | Mirrors the marketing axis ("apprentissage + labo"); broad-shallow IA fits the *"distinct, recognizable categories"* criterion NN/g endorses; matches the dominant industry pattern of grouping product surface under named view containers (VS Code `viewsContainers.activitybar`, Atlassian Collections, M365 launcher); 2 hubs = 2 marketing landing pages without fragmenting the brand; role-tier gating is one boundary, not 7 | Two parallel hubs to maintain in parity; every new feature must declare its `platform`; Norse-mythology naming (Munin / Hugin = Odin's memory & thought ravens) is opaque without first-use exposure; risk of an awkward third category later |
| B — Flat module catalog (single `/modules` hub) | Minimum IA surface; one hub to maintain; matches the "everything under one roof" LIMS pattern | 40+ flat items is the NN/g *"long, cluttered menu"* antipattern; loses the dual-axis positioning; competes head-on with Benchling on its turf instead of repositioning; per-module FREE-vs-PRO gating must be repeated in UI rather than carried by a structural boundary |
| C — N≥5 portals matching marketing categories (Atlas + Tools + LIMS + Quality + Collaboration + Communication + …) | Maximum semantic separation per category | 5–7 hubs = 5–7 maintenance surfaces; cross-cutting modules (annotation, search, signets) become orphans; URL routing fragments; brands a dis-jointed product; NN/g warns labels of many same-level categories *"tend to be more generic and, thus, more confusing"*; no industry precedent at this scale of products (Atlassian collections themselves group ~5 products and explicitly target *teams*, not end-users navigating a single tool) |
| D — Per-discipline portals (Biology / Chemistry / Medicine / Bioinformatics / …) | Aligned with academic disciplines; intuitive for students | Most modules are domain-agnostic (inventory, calendar, calc, messaging serve all disciplines) → cuts the registry along the wrong axis; reintroduces the LIMS-fragmentation problem; pushes per-domain content, not architecture |

## Decision

Chosen: **Option A — two named platforms Munin Atlas (catalog) ⟂ Hugin Lab (workflow), section URLs, accent + background duality, role-tier-keyed access lists**, because:

1. **NN/g's flat-hierarchy criterion is satisfied**: *"Flat hierarchies work best when you have distinct, recognizable categories, because people don't have to click through as many levels."* ([NN/g flat vs. deep](https://www.nngroup.com/articles/flat-vs-deep-hierarchy/)). Catalog (consult / learn) and Workflow (act / run an experiment) are categorically disjoint mental modes — they are exactly the *"distinct, recognizable"* category the article identifies as the sweet spot for broad-shallow IA.

2. **Industry pattern convergence**: VS Code formalises the same idea at extension-API level with the `viewsContainers.activitybar` contribution point: *"Contribute a view container into which Custom views can be contributed. You must specify an identifier, title, and an icon for the view container."* ([VS Code contribution points](https://code.visualstudio.com/api/references/contribution-points)). Atlassian groups its 12+ products under 5 collections (Teamwork, Strategy, Service, Software, Product). Microsoft 365 uses a launcher of named app tiles. The few-named-portals pattern is the dominant industry baseline at this scale of feature inventory.

3. **Boring choice — 0 McKinley innovation tokens**: sectioned product surface with named portals + URL prefix per portal is the incumbent dominant pattern (VS Code, Atlassian, M365, Notion sidebar sections). No new mechanism invented; OLS is catching up to the SaaS-product-portal convention, not deviating from it.

4. **Two is the minimum that produces an axis**: any N=1 collapses the positioning into "single product"; any N≥3 forces an editorial taxonomy decision per module that becomes opinionated. N=2 is the smallest carrier of the *apprentissage* ⟂ *labo* axis OLS markets, and is the only N for which every module routes to one side without ambiguity (a "what is this for" call instead of a "which of 7 categories" call).

5. **Cognitive load fit (one boundary, not seven)**: tier access becomes a single rule (FREE = full Munin Atlas + Hugin Lab common; PRO = + Hugin Lab professional). Onboarding a new user means teaching one boundary. Option C would require teaching N rules.

6. **Naming durability**: Norse-mythology carrier names (Munin = memory raven → catalog; Hugin = thought raven → workflow) are semantic-light brand labels. They do not lock OLS into "Catalog" / "Workflow" wording (which would constrain marketing copy and translation) and they don't collide with feature additions inside each platform.

7. **Override mechanism**: the paved-road `templates/` directory does not define a product-surface IA convention (generic B2B SaaS has no presupposed product-portal split — single-product is the common case in spr's audience). This AgDR-LOCAL is therefore **net-new** (no `supersedes:` field) per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The decision is non-generalisable as written: OLS-specific brand names (Munin / Hugin), OLS-specific axis (academic apprentissage vs lab workflow), OLS-specific role partition (STUDENT/PROFESSIONAL). A SaaS without dual positioning would not adopt this AgDR verbatim.

## Consequences

- **Canonical config** — [`apps/web/src/lib/accent-colors.ts`](../../../apps/web/src/lib/accent-colors.ts) is the source of truth: `PlatformId = 'munin' | 'hugin'`, `PLATFORMS` map (accent + Background component), `MUNIN_PRIMARY` + `HUGIN_PRIMARY` HSL constants, `SYSTEM_ROUTES` list, `getPlatformId(modulePlatform)` + `getAccentForPath(path)` + `isSystemRoute(path)`. Any change to the platform taxonomy goes through this file first.
- **Feature definition contract** — every feature's `definition.ts` declares `platform: 'atlas' | 'lab' | 'system'`. The shell never name-checks a module; it routes by platform via the registry (see [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Core/Module separation"; full module-registry contract is the subject of P0-2 / next AgDR-LOCAL).
- **Backend module catalogue** — [`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) holds the three keyset constants (`MUNIN_ATLAS_KEYS`, `HUGIN_LAB_COMMON_KEYS`, `HUGIN_LAB_PROFESSIONAL_KEYS`) + `getAccessibleModuleKeys(role)`. STUDENT = `MUNIN_ATLAS_KEYS ∪ HUGIN_LAB_COMMON_KEYS`; PROFESSIONAL/ADMIN = all. The detailed module-access tiering is the subject of P1-1 / a dedicated AgDR-LOCAL — this AgDR only fixes the structural duality, not the per-module tier table.
- **Two hub pages** — `MuninAtlasPage` (`/atlas`) + `HuginLabPage` (`/lab`), both rendering `DashboardPageTemplate` with their accent + background + a `crossNav` prop pointing to the other hub. Plus `LandingPage` (`/`) for unauth marketing, `HomePage` (`/`) post-auth, `WorkspacePage` (`/workspace`), `ProfilePage` (`/profile`), `SettingsPage` (`/settings`) under the system-neutral group.
- **Visual duality** — violet `hsl(262, 70%, 60%)` + `DotsBackground` for Munin Atlas; emerald `hsl(160, 65%, 45%)` + `GridsBackground` for Hugin Lab (per [`docs/explanation/design-direction.md`](../../explanation/design-direction.md) §Visual identity). System routes get no accent (neutral foreground).
- **Cross-platform link discipline** — modules in one platform may reference entities in the other via `ModuleLink`, but the user is taken to the other platform's URL group; no in-place rendering across platforms (would defeat the IA boundary).
- **Trip-wires (must re-evaluate before / when these change)**:
  - **(a) Third durable platform** — if OLS adds a third platform (e.g. a marketplace, a public admin console, a per-org tenant admin surface), the flat 2-entry `PlatformId` union + `MODULE_PLATFORM_MAP` does not scale gracefully. Revisit this AgDR + the `PlatformId` shape before merging the third surface.
  - **(b) Backend/frontend platform-string drift** — backend uses `MUNIN_ATLAS` / `HUGIN_LAB` (`platform: 'MUNIN_ATLAS'` in `AppModuleDto`); frontend uses `'atlas' | 'lab'` (`PlatformId = 'munin' | 'hugin'`, `modulePlatform: 'atlas' | 'lab' | 'system'`). The mapping is implicit. Trip-wire: add a typed mapping module or an OpenAPI-generated enum if a third value lands or if a renaming is mooted; otherwise the drift compounds.
  - **(c) Guest-mode third URL group** — guests are currently redirected to `/atlas` or `/lab` based on `mod.platform` (router `GuestModuleGuard`). If guest-mode ever needs a dedicated landing surface (e.g. `/guest/*` with a curated subset), revisit how the 2-platform split interacts with guest access.
  - **(d) Norse-naming opacity** — if onboarding telemetry shows users failing to map "Munin Atlas" → catalog and "Hugin Lab" → workflow, consider co-branding the labels in the UI (e.g. "Munin Atlas — Catalogues" / "Hugin Lab — Laboratoire") without renaming the URL prefixes (would break bookmarks + existing JWT claims).
  - **(e) Cross-cutting modules ambiguity** — if a module lands that genuinely sits in both platforms (e.g. a "playground" that mixes catalog browse + lab notebook), today the `platform` field forces a binary call. Formalise an `'atlas+lab'` value or a per-feature secondary-platform list in CONVENTIONS only if this becomes recurrent (>2 modules); resist for one-offs.
  - **(f) Marketing-axis evolution** — if OLS pivots positioning away from "apprentissage + labo" (e.g. to "single LIMS for academia"), the Atlas-vs-Lab axis loses its grounding and a flat catalog (Option B) becomes the right answer; supersede this AgDR-LOCAL rather than silently degrade.

## Baseline & Deviations

**Baseline:** [NN/g — Flat vs. Deep Website Hierarchies](https://www.nngroup.com/articles/flat-vs-deep-hierarchy/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528215608/https://www.nngroup.com/articles/flat-vs-deep-hierarchy/
**SourceTier:** independent-press
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Number of top-level sections | *"No single right answer ... going too far to either extreme will backfire"* — depends on content; flat works when categories are distinct | Fixed N=2 (Munin Atlas / Hugin Lab) | OLS positioning enforces a binary axis (apprentissage ⟂ labo). 2 is the minimum that carries the axis; any higher N forces editorial taxonomy decisions per module that the OLS product brief does not support |
| Naming convention | NN/g recommends *"specific and do not overlap"* category labels | Norse-mythology carrier names (Munin Atlas / Hugin Lab) plus a sub-label (catalog / workflow) | Pure semantic labels ("Catalog" / "Workflow") lock the marketing copy and constrain i18n; mythological carrier names + a clarifying sub-label preserve brand durability while keeping the boundary "specific and non-overlapping" once seen |
| URL prefix policy | NN/g does not prescribe URLs | One platform = one URL prefix (`/atlas/*` ⟂ `/lab/*`), plus `/` `/workspace` `/profile` `/settings` as system-neutral | Matches the VS Code activity-bar pattern at the URL layer (one prefix = one view container); preserves bookmark stability across UI rewordings (trip-wire d) |
| Accessibility of the boundary | NN/g implicit: labels carry the load | Triple-channel encoding: URL prefix + accent colour + background pattern + (planned) icon | Redundant encoding across colour-blind and screen-reader users; aligns with [`design-direction.md`](../../explanation/design-direction.md) §Visual identity |

## Artifacts

- This AgDR
- [Nielsen Norman Group — Flat vs. Deep Website Hierarchies](https://www.nngroup.com/articles/flat-vs-deep-hierarchy/) — independent-press SourceTier — primary baseline for the broad-shallow IA criterion
- [VS Code — Extension API contribution points (`viewsContainers.activitybar`)](https://code.visualstudio.com/api/references/contribution-points) — vendor-docs SourceTier — canonical industry pattern for named-portal product surface, archived at https://web.archive.org/web/20260528215548/https://code.visualstudio.com/api/references/contribution-points
- [Atlassian Software — Collections (Teamwork / Strategy / Service / Software / Product)](https://www.atlassian.com/software) — vendor-docs SourceTier — multi-product portal pattern at SaaS scale
- [Microsoft 365 — App launcher](https://learn.microsoft.com/en-us/microsoft-365/admin/manage/customize-the-app-launcher) — vendor-docs SourceTier — named-tile portal pattern across a productivity suite
- Code surface this AgDR governs:
  - [`apps/web/src/lib/accent-colors.ts`](../../../apps/web/src/lib/accent-colors.ts) — canonical config (verification_config)
  - [`apps/web/src/router/index.tsx`](../../../apps/web/src/router/index.tsx) — RR7 declarative routing surfacing `MuninAtlasPage`, `HuginLabPage`, `GuestModuleGuard`
  - [`apps/web/src/pages/munin-atlas-page.tsx`](../../../apps/web/src/pages/munin-atlas-page.tsx) + [`apps/web/src/pages/hugin-lab-page.tsx`](../../../apps/web/src/pages/hugin-lab-page.tsx) — the two hub pages
  - [`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) — backend key partition + role tiering
  - [`docs/explanation/design-direction.md`](../../explanation/design-direction.md) §Visual identity — accent + background spec
  - [`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §1 — positioning text the duality serves
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — the LOCAL override mechanism this AgDR exercises
  - [AgDR-0046](../AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) — frontend folder structure (orthogonal: feature/scene file layout, not product-surface IA)
  - [AgDR-0044](../AgDR-0044-react-router-7-as-client-router.md) — React Router 7, the routing primitive surfacing `/atlas/*` `/lab/*`
  - [AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) — the `UserRole` enum the tier-keyed access lists consume
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) — Munin Atlas catalog data sourcing (this AgDR fixes the structural slot; LOCAL-0002 fills its data layer)