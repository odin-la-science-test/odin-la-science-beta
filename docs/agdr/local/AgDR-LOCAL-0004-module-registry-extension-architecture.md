---
id: AgDR-LOCAL-0004
timestamp: 2026-05-28T23:30:00Z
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
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/module-registry/types.ts
governs:
  - apps/web/src/lib/module-registry/**
  - apps/web/src/features/*/definition.ts
---

# Module-registry extension architecture — singleton registry + typed `ModuleDefinition` contract + 5-file `features/<mod>/` convention (VS Code / IntelliJ extension-point pattern)

> In the context of OLS with 35+ modules, facing modules extending shell surfaces without touching core, I decided a VS-Code-style singleton registry + typed `ModuleDefinition` manifest + 5-file `features/<mod>/` convention, accepting one extra `register()` call per module.

## Context

- OLS ships 35 modules at the time of writing ([`apps/web/src/lib/module-registry/index.ts:63-99`](../../../apps/web/src/lib/module-registry/index.ts) lists 36 `registry.register(...)` calls; one of them is `notificationsModule` registered as the notification provider). At this scale, hardcoding module references across the shell (routes, command palette, search, breadcrumbs, sidebar panels, dashboard widgets, bottom-panel tabs, tours, settings, activity bar) would distribute 9× per-shell-surface coupling × 35 modules = ~315 named edits.
- The IDE-extension-point pattern is the industry-canonical answer to this problem. IntelliJ formalised it: *"Extensions are the most common way for a plugin to extend the IntelliJ-based IDE's functionality"* and the platform reads `<extensions>` declarations from `plugin.xml` to instantiate implementation classes without altering platform source code ([JetBrains — Plugin Extensions](https://plugins.jetbrains.com/docs/intellij/plugin-extensions.html)). VS Code generalised it to a JSON manifest with named contribution points (`contributes.viewsContainers`, `contributes.views`, `contributes.commands`, …) — *"Contribution Points"* is the canonical concept name ([VS Code — Extending the Workbench](https://code.visualstudio.com/api/extension-capabilities/extending-workbench)).
- The paved road has no AgDR on extension-contract / plugin-registry architecture at the SaaS shell level. AgDR-0046 covers folder structure (`scenes/` pattern at the directory layer); AgDR-0044 is React Router 7; AgDR-0067 is NestJS flat feature modules (backend); AgDR-0021 is monorepo organisation. None prescribes a registry-based extension contract for the *frontend shell ⟷ feature module* boundary. Confirmed gap via `grep -ri "module-registry|ModuleDefinition|extension.point|plugin" docs/agdr/` over the spr corpus.
- Current OLS already implements the pattern: a singleton `ModuleRegistry` ([`apps/web/src/lib/module-registry/registry.ts:54-279`](../../../apps/web/src/lib/module-registry/registry.ts)) with `register/getAll/getById/getByPlatform/getByRoute/getSearchProviders/getCommands/getWidgets/getActivityPanels/getTours/getSettings/getSections/getTips/getCategories/getByCategory/getByModuleKey` accessors; a typed `ModuleDefinition` ([`apps/web/src/lib/module-registry/types.ts`](../../../apps/web/src/lib/module-registry/types.ts), 29 declared fields covering 15 contribution points); a 5-file `features/<mod>/` convention (`definition.ts` + `page.tsx` + `api.ts` + `hooks.ts` + `types.ts`) per [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Core/Module separation". The shell never references modules by name — the rule fondamentale.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Singleton `ModuleRegistry` + typed `ModuleDefinition` manifest + 5-file `features/<mod>/` convention, with the shell reading from the registry (chosen)** | Industry-canonical pattern (IntelliJ extension points, VS Code contribution points, Eclipse extension registry); adding a module = create 5 files + one `registry.register()` call in `index.ts`; type-safe contract (`ModuleDefinition` interface enforces the shape); DEV-time validation hook (`validateModule`) warns on missing tour / search / i18n key; ESLint `regle fondamentale` (core never names a module) is mechanically checkable; one boundary to teach in onboarding (new module dev → CONVENTIONS §"Conventions Module") | One extra `register()` call per module (boilerplate ~1 line); the central `index.ts` is the only file that names each module — a registry-bus the deletion of which would break import resolution; ~30-field `ModuleDefinition` interface to learn |
| B — Hardcoded shell imports (no registry; each shell component imports the modules it needs) | Maximum explicitness; no indirection; one less abstraction | At 35 modules × ~9 shell surfaces = 315 named couplings; every new module = touching 9 core files (router, command palette, search, sidebar, dashboard, breadcrumbs, status bar, menu bar, tour launcher); core-vs-module isolation gone; trivially regresses to scenes/views accumulating module-specific switches |
| C — File-system-based discovery (Next.js `app/` style — modules discovered by file scanning at build time) | No registration step (file existence = registration); zero boilerplate per module | Tied to bundler magic (Vite glob imports work but break tree-shaking and lose type-safety guarantees); ModuleDefinition shape becomes implicit; loses the centralised registration order (which matters: declaration order = sidebar order today); incompatible with React Router 7 declarative routing (AgDR-0044) — `app/` is for file-based routing, not registry |
| D — Bulletproof React without registry (each feature exports its own routes consumed inline by the router; shell surfaces import per-feature primitives ad-hoc) | Familiar pattern; community-popular; doesn't impose a manifest shape | Same coupling explosion as B for non-route shell surfaces (command palette, dashboard widgets, activity bar panels are not "routes" — Bulletproof has no manifest for them); each shell extension point reinvents its own registration ad-hoc; OLS at AgDR-0046 already chose type-based-shared + feature-folder pattern — this option contradicts the central registry but keeps the file layout, producing the worst of both worlds |
| E — `useModules()` hook returning a hardcoded array | Minimal — no class, no singleton | Doesn't solve coupling (the hook still names every module); React-context-y indirection that's harder to consume in non-component code (event bus, logger, command palette outside React tree); identical regression as B |

## Decision

Chosen: **Option A — singleton `ModuleRegistry` + typed `ModuleDefinition` manifest + 5-file `features/<mod>/` convention**, because:

1. **Industry-canonical pattern (boring choice, 0 McKinley tokens)**: IDE platforms with the most extension-developer surface (IntelliJ, VS Code, Eclipse) converge on the *extension point + extension contribution + central registry* triad. IntelliJ: *"Extensions are implementations of specific interfaces or classes that are registered in the plugin descriptor"* ([JetBrains plugin extensions](https://plugins.jetbrains.com/docs/intellij/plugin-extensions.html)). VS Code: *"Contribution Points"* as the named concept, with `contributes.viewsContainers` / `contributes.views` / `contributes.commands` as the canonical entries ([VS Code extending the workbench](https://code.visualstudio.com/api/extension-capabilities/extending-workbench)). The pattern's deviation cost is documented and bounded; the pattern's benefit (sharable extension shape across teams + tooling) is what makes 30 000+ VS Code extensions sustainable. OLS borrows the pattern wholesale.

2. **Coupling cost is real at 35 modules**: hardcoding (Option B) would cost 9 named coupling points × 35 modules = ~315 explicit references across the shell. Every new module would touch 9 core files. The registry reduces that to *one* file (`module-registry/index.ts`) with one `registry.register(thatModule)` call — adding a 36th module touches 6 files (5 in `features/<new>/` + 1 in registry index), no shell-surface file edits.

3. **Type safety + DEV-time validation**: the `ModuleDefinition` interface forces every contributor to declare its shape at compile time; the registry's `validateModule` ([`registry.ts:88-107`](../../../apps/web/src/lib/module-registry/registry.ts)) WARNs in DEV on missing recommended fields (`tour`, `search`, unknown i18n key). Option D (per-feature ad-hoc contributions) loses both — neither the compiler nor the registry can WARN on a missing field that nobody declared.

4. **The shell never names a module** (rule fondamentale per [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Core/Module separation"): `registry.getByRoute(path)` / `registry.getById(id)` / `registry.getBySegment(segment)` / `registry.getSearchProviders()` / `registry.getCommands()` / `registry.getWidgets()` / `registry.getActivityPanels()` / `registry.getTours()` / `registry.getSettings()` / `registry.getSections()` / `registry.getTips()` / `registry.getCategories(platform)` / `registry.getByCategory(platform)` / `registry.getByModuleKey(key)` are the only access verbs. Adding a 14th accessor is a registry change, not a shell-surface change.

5. **Singleton over React context**: the registry is consumed by non-React code (logger, event bus, command palette outside the React tree, router definition before mount). A singleton import works there; a React context does not. Option E rejected on that ground.

6. **Override mechanism**: paved-road has no decision on extension contracts at the SaaS shell level (generic B2B SaaS in spr's target audience does not presuppose a 35-module shell). This AgDR-LOCAL is **net-new** (no `supersedes:` field) per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The pattern itself (registry + manifest) is industry-canonical and not OLS-specific — but the specific contract shape (which contribution points exist) is OLS product-surface specific, locking the decision as LOCAL.

## Consequences

### Singleton registry (the core mechanism)

- `apps/web/src/lib/module-registry/types.ts` is the canonical config — every type the contract exposes lives here. Adding a new contribution point = adding an optional field on `ModuleDefinition` + a corresponding `registry.get<Surface>()` accessor.
- `apps/web/src/lib/module-registry/registry.ts` owns the singleton instance (`export const registry = new ModuleRegistry()`) and the DEV-time `validateModule` hook.
- `apps/web/src/lib/module-registry/index.ts` is the only file in the codebase that imports each `<feature>Module` and calls `registry.register(thatModule)`. This file is the central registration bus; deleting it would break shell composition. Treat it as a generated-ish manifest (small explicit boilerplate, no logic).

### Three-way feature category (CONVENTIONS §"Categories de features")

`apps/web/src/features/<feature>/` hosts three category shapes:

| Category | Files present | Examples | Description |
|----------|---------------|----------|-------------|
| **Registered module** (lab/atlas) | `definition.ts` + `page.tsx` + `api.ts` + `hooks.ts` + `types.ts` | `bacteriology`, `contacts`, `organization` | Registered in `module-registry/index.ts`; gets route, hub, command palette automatically |
| **System page** | `page.tsx` (no `definition.ts`) | `profile`, `settings` | Direct route; system platform (neutral accent); no `/atlas` `/lab` hub |
| **Service domain** | `api.ts` + `hooks.ts` + `types.ts` (no `page.tsx`) | `auth`, `collections` | Shared logic consumed by other features; no own route |

Only the **registered module** category requires `definition.ts` and a registry entry. The 5-file rule applies to it; the other two categories are partial (3-file system page or 3-file service domain). Documented as the 3-way split in CONVENTIONS, mechanically detectable by the presence-or-absence of `definition.ts`.

### Layout / Factory taxonomy

Collection modules use the page factory `createCollectionPage` ([`apps/web/src/lib/create-collection-page.tsx`](../../../apps/web/src/lib/create-collection-page.tsx)) — a higher-order function that bundles a `CollectionLayout` + filter panel + detail panel + stats bar for the typical "list + filter + detail" data view. Drill-down sub-pages use `createDrilldownPage` ([`create-drilldown-page.tsx`](../../../apps/web/src/lib/create-drilldown-page.tsx)). Multi-section single-page modules use `SectionsLayout` ([`apps/web/src/components/modules/layout/sections-layout.tsx`](../../../apps/web/src/components/modules/layout/sections-layout.tsx)) with `sections: ModuleSection[]` declared on the `ModuleDefinition`. These three are the canonical page-shape choices; any module not fitting one writes a custom `page.tsx`. The choice between collection / drilldown / sections is OLS UX policy, surfaced through the registry's `sections` field consumed by the command palette for in-module scroll-to-anchor.

### `adminView` role-swap (same route)

A module may declare `adminView?: LazyExoticComponent` on its `ModuleDefinition`. When the current user has `role === 'ADMIN'`, the router's `AdminViewSwitch` ([`apps/web/src/router/index.tsx`](../../../apps/web/src/router/index.tsx)) renders the `adminView` instead of the regular `route.element`. No separate route, no `/admin/...` URL group, no parallel hub. The admin can force the user view via the module menu bar (`useAdminViewStore.isUserViewForced`). This keeps the admin surface attached to the same module manifest and avoids an admin-surface duplication of routes/breadcrumbs/search.

### `moduleKey` convention (backend correlation)

Every `ModuleDefinition` carries both `id` (frontend route key, e.g. `'bacteriology'`) and `moduleKey` (backend catalogue key, e.g. `'bacteriology'`). The two coincide in most current modules but are intentionally distinct fields: `moduleKey` is what the backend uses in `module-access.controller.ts` keysets ([`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts)) and what `data.sql` / `/api/modules` returns. Frontend lookups go through `registry.getByModuleKey(key)`. If the backend catalogue ever scopes by tenant or namespaces under a prefix (e.g. `MUNIN_BACTERIO`), the two strings can diverge without renaming the frontend route or i18n keys.

### Minimal-shell paths (the system-route set)

The shell reserves a closed list of top-level non-platform URLs: `/`, `/workspace`, `/profile`, `/settings`, `/welcome`, `/login`, `/register` (per `SYSTEM_ROUTES` in [`apps/web/src/lib/accent-colors.ts`](../../../apps/web/src/lib/accent-colors.ts)). Modules MUST NOT claim a top-level path outside `/atlas/*`, `/lab/*`, or the system list. The router enforces this implicitly because `route.path` on `ModuleDefinition` is registered as a child of the platform root in `module-registry/index.ts`; any module that tries to claim e.g. `/marketplace` would break the platform-aware `getAccentForPath` + `GuestModuleGuard` invariants (per [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)). The minimal-shell rule is what makes LOCAL-0003 (2-platform IA) and this AgDR composable.

### Trip-wires (must re-evaluate before / when these change)

- **(a) Registry index grows past ~50 modules**: today's `module-registry/index.ts` is a flat list of 35 `register()` calls. If the project crosses ~50 modules, consider splitting the index by category (e.g. `index.atlas.ts` + `index.lab.ts`) or moving to a build-time glob discovery (still emitting an explicit list, for tree-shaking and ordering predictability). Do not introduce file-system discovery without solving the ordering + tree-shaking + type-safety regression. Pure size, not architecture, is the only legitimate trigger for that split.
- **(b) ModuleDefinition field bloat**: if `ModuleDefinition` crosses ~40 fields (today it has 29 declared fields, of which 15 are contribution points — the rest are identity/metadata/capability flags such as `id`, `moduleKey`, `kind`, `platform`, `svgIcon`, `guestAccess`, `collection`, which carry no `registry.get<Surface>()` accessor and so are not contribution points), reconsider whether some contribution points should move to a separate registry (e.g. `widgetRegistry`, `commandRegistry`) consumed by the same module-folder convention but split across files for review-load reasons. Keep the contract type-discoverable by IDE auto-complete; resist optional-fields explosion past the point an onboarding developer can hold in head.
- **(c) Build-time validation parity with runtime**: today `validateModule` runs only in DEV (skipped in prod). If a production miss surfaces a missing-key WARN that should have been a build-time error, promote the relevant check to a typecheck-time exhaustiveness assertion or to a CI fitness function. Do not promote casually — DEV WARNs are intentionally non-blocking to keep DX fast.
- **(d) `adminView` complexity**: if more than ~3 modules need an `adminView` that diverges substantially (different sub-routes, different data shape, different permissions taxonomy), consider extracting an "admin module" shadow registry rather than overloading the regular `ModuleDefinition`. Today the role-swap-at-same-route approach is the right balance; review when admin surfaces become first-class navigation.
- **(e) Third feature category**: if a 4th feature category appears (e.g. a "headless integration" feature that ships only background jobs + webhooks, no page + no service consumed by features), document it in CONVENTIONS first; do not silently accept it. The 3-way split (registered module / system page / service domain) is the contract that today maps cleanly to grep-able presence-of-files.
- **(f) `moduleKey` ↔ `id` divergence**: today they coincide for almost every module. If backend introduces a namespace prefix (e.g. `MUNIN_BACTERIO`), or a tenant scope, the registry's `moduleKey` indexing should still work but UI search by `id` won't reach those modules. Re-validate `getByModuleKey` semantics if a namespacing pass lands backend-side.
- **(g) `moduleKey` format + `definition` ↔ factory parity** (current state, not yet a pinned rule): `moduleKey` exists precisely so it can diverge from `id` to mirror the **backend catalogue key** ([`module-catalogue.ts`](../../../apps/api/src/modules/module-access/module-catalogue.ts)) — in practice lowercase and singular where the backend is singular (`contacts→contact`, `notes→note`, `signets→signet`, `suppliers→supplier`, `references→reference`, `chat→messaging`). No casing/singular-plural rule is yet *pinned*, and a module's `definition.ts` `moduleKey` is meant to equal the key it passes to its page factory but today several diverge (e.g. `projects`/`references`/`contacts`/`notes` register the singular yet hand the plural to the factory, which drives entity-action grouping + view persistence). Pinning the format rule and mechanically requiring `definition.moduleKey === factory.moduleKey` is **deferred to the canonical-vocabulary decision** (audit #13, extends [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md), since `entityType` defaults to `moduleKey`) and the `validateModule` correlation check (audit #18). Until then, new `moduleKey`s MUST match an existing `module-catalogue.ts` key.
- **(h) `widgets` / `activityPanel` selection is author-discretion** (explicit null-policy): these two optional shell surfaces are declared only on a near-arbitrary subset (`activityPanel` on chat/support/notifications/notes; `widgets` on notifications/notes) and the page factories read neither — a module exposes them when its author judges the surface useful, not by any mandated criterion. This is deliberately left to author discretion at today's scale. If either surface gains factory-level wiring, or proliferates past ~half the modules, define a real selection policy at that point rather than inferring one retroactively.

## Baseline & Deviations

**Baseline:** [VS Code — Extension Capabilities — Extending the Workbench](https://code.visualstudio.com/api/extension-capabilities/extending-workbench) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528220852/https://code.visualstudio.com/api/extension-capabilities/extending-workbench
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Manifest format | VS Code uses a JSON `contributes.*` manifest declared in `package.json`; the platform reads it at extension activation time | OLS uses a TypeScript `ModuleDefinition` object exported from `definition.ts` and explicitly `register()`'d in `module-registry/index.ts` | TypeScript object > JSON for this scale because (i) compile-time field checking via the `ModuleDefinition` interface beats VS Code-style runtime JSON-schema validation; (ii) modules can declare lazy `LazyExoticComponent` references that JSON cannot express; (iii) we have no extension-marketplace activation lifecycle to drive — the modules are statically bundled |
| Discovery | VS Code discovers extensions by scanning `~/.vscode/extensions/` and `~/.vscode-insiders/extensions/` | OLS uses explicit imports in `module-registry/index.ts` | We have no extension-installation model — all modules ship with the SPA bundle. Explicit imports give tree-shaking + ordering + import-fail-fast |
| Contribution points granularity | VS Code's contributes manifest has ~70 published contribution points covering syntax / themes / language servers / debuggers / commands / views / menus / keybindings / colours / icons | OLS's `ModuleDefinition` has 15 contribution-point fields (route, search, commands, sections, bottomPanelTabs, widgets, activityPanel, sidebarPanels, tour, lifecycle, settings, tips, notificationProvider, globalOverlay, adminView) | OLS shell surfaces are not a programming editor — the contribution-point catalogue is bounded by the OLS UX (no debugger, no language server, no syntax highlighting). 15 fields covers the actual OLS shell extension points |
| Extension lifecycle | VS Code has `activationEvents` (lazy activation triggered by file pattern / command / view open) | OLS uses `ModuleLifecycle.onActivate` / `onDeactivate` triggered on route entry / exit | We don't need workspace-scoped activation events — every OLS module is route-anchored. The narrower lifecycle is sufficient |
| Cross-extension communication | VS Code uses `vscode.commands.executeCommand` + extension exports | OLS uses Zustand stores + `event-bus.ts` + per-module `notificationProvider` SPIs | Type-safety + React idiomaticity. Cross-module event flows are documented per-module in `docs/reference/modules.md` |

## Artifacts

- This AgDR
- [VS Code — Extension Capabilities — Extending the Workbench](https://code.visualstudio.com/api/extension-capabilities/extending-workbench) — vendor-docs SourceTier — canonical extension architecture (contribution points)
- [VS Code — Contribution Points reference (`viewsContainers`, `views`, `commands`, …)](https://code.visualstudio.com/api/references/contribution-points) — vendor-docs SourceTier — exhaustive named-extension-point list
- [IntelliJ Platform — Plugin Extensions (`plugin.xml` `<extensions>` declarations)](https://plugins.jetbrains.com/docs/intellij/plugin-extensions.html) — vendor-docs SourceTier — predates VS Code; foundational extension-point / extension / implementation triad, archived at https://web.archive.org/web/20260528220831/https://plugins.jetbrains.com/docs/intellij/plugin-extensions.html
- [Eclipse — Plug-in architecture and extension points](https://help.eclipse.org/latest/topic/org.eclipse.platform.doc.isv/guide/plugin_architecture.htm) — vendor-docs SourceTier — original platform-extension-point pattern (early 2000s) that IntelliJ and VS Code generalised
- [Bulletproof React — `features/` layout](https://github.com/alan2207/bulletproof-react) — community-repo SourceTier — feature-folder convention OLS borrows for the per-module file shape
- Code surface this AgDR governs:
  - [`apps/web/src/lib/module-registry/types.ts`](../../../apps/web/src/lib/module-registry/types.ts) — canonical config (verification_config) — `ModuleDefinition` interface + contribution-point sub-types
  - [`apps/web/src/lib/module-registry/registry.ts`](../../../apps/web/src/lib/module-registry/registry.ts) — singleton class + `register` + accessors + DEV `validateModule`
  - [`apps/web/src/lib/module-registry/index.ts`](../../../apps/web/src/lib/module-registry/index.ts) — central registration bus (35 `register()` calls)
  - [`apps/web/src/lib/create-collection-page.tsx`](../../../apps/web/src/lib/create-collection-page.tsx) + [`create-drilldown-page.tsx`](../../../apps/web/src/lib/create-drilldown-page.tsx) — layout factories
  - [`apps/web/src/components/modules/layout/sections-layout.tsx`](../../../apps/web/src/components/modules/layout/sections-layout.tsx) — third canonical page shape
  - [`apps/web/src/router/index.tsx`](../../../apps/web/src/router/index.tsx) `AdminViewSwitch` — role-swap-at-same-route
  - [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Core/Module separation" + §"Categories de features" + §"Conventions Module" — the human-facing documentation of this AgDR
  - [`apps/web/src/features/bacteriology/definition.ts`](../../../apps/web/src/features/bacteriology/definition.ts) — canonical reference example of a populated `ModuleDefinition`
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — the LOCAL override mechanism this AgDR exercises
  - [AgDR-0046](../AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) — frontend folder structure (orthogonal: `features/<f>/` directory rules; this AgDR adds the registry/manifest layer on top)
  - [AgDR-0044](../AgDR-0044-react-router-7-as-client-router.md) — React Router 7 declarative routing surface this registry feeds
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — dual-platform IA; this AgDR's `platform: 'atlas' | 'lab' | 'system'` field is its consumer