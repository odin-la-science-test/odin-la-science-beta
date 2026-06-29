---
id: AgDR-0050
timestamp: 2026-05-06T10:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# Zustand as the React client-state management library

> In the context of a React paved-road needing client-state management distinct from server-state, where Zustand is minimal 2026 React state library with hooks API and no provider boilerplate, I decided Zustand as the React client-state library, to achieve minimal API and ergonomic React state, accepting Zustand's lack of DevTools depth vs Redux.

## Context

- **Frontend stack already fixed**: React 19 + TypeScript strict + Vite + Tailwind v4 + RR7 SPA + shadcn/ui + react-hook-form + Zod + TanStack Query.
- **The state-management trifecta** (modern React 2026 consensus per [nextsteps.dev "Federated State Done Right"](https://www.nextsteps.dev/en/posts/federated-state-done-righ/), [Makers' Den 2025](https://makersden.io/blog/react-state-management-in-2025), [Makers' Den 2025 forms](https://makersden.io/blog/composable-form-handling-in-2025-react-hook-form-tanstack-form-and-beyond)):
 - **Server state** = TanStack Query ([AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md)) — remote API data with cache + refetch + dedup
 - **Form state** = react-hook-form ([AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md)) — uncontrolled forms with Zod validation
 - **Client/UI state** = **this AgDR (Zustand)** — ephemeral UI state, app state, theme, undo/redo
- **Use cases for client/UI state on the paved road**:
 - **UI state**: modals open/closed, sidebar collapsed, drawer/sheet open, dropdown open, tooltip visible
 - **Application state**: active workspace/tenant, selected item in a list, breadcrumb trail, theme (light/dark)
 - **Feature flags client-side** (when added)
 - **Transient form drafts** beyond a single `<Form>` (e.g. multi-page wizards, autosave drafts before user submits)
 - **Undo/redo stacks** for editor-style features
 - **Drag-and-drop ghost state** (DnD-Kit integration)
 - **Notifications/toasts queue** (when not using shadcn's `<Toaster>` directly)
- **Why a client-state library is needed (not just React's built-in)**:
 - **React Context + useReducer** re-renders the entire subtree on any change → not viable as a primary store for UI state across a SaaS app
 - **Prop drilling** for cross-component state (e.g. theme, modal state) explodes at scale
 - **Duplication** if every feature reinvents the same state pattern
- **2026 empirical adoption data** (npm + State of React + GitHub):
 - **`zustand`**: ~**32M+ weekly npm downloads** (**surpassed `@reduxjs/toolkit` in 2025** per [PkgPulse](https://www.pkgpulse.com/blog/zustand-vs-redux-toolkit-2026)), ~57.9k GitHub stars, **#1 satisfaction in State of React 2025** survey (3,760 respondents Nov 2025-Jan 2026), explicitly called "the leader in this category" by State of React
 - **`@reduxjs/toolkit`**: ~5.4M-18.8M weekly downloads (most is core Redux usage at scale, declining new project adoption), 11k stars (RTK-specific)
 - **`jotai`** (also pmndrs / Daishi Kato): ~2.7M weekly downloads, 19k stars
 - **`valtio`** (also pmndrs / Daishi Kato): ~1.5M weekly downloads
 - **`recoil`** (Meta): **ARCHIVED Jan 2025** ([github.com/facebookexperimental/Recoil/issues/2288](https://github.com/facebookexperimental/Recoil/issues/2288))
 - **`mobx`**: ~1.2M weekly downloads, declining mindshare in modern React
 - **`xstate`**: ~1M weekly downloads, niche orchestration
- **Zustand v5 specific advantages 2026**:
 - **`useSyncExternalStore` based** = React 19 native, no concurrent-rendering race conditions
 - **`create<T>(...)` curry pattern** for best-in-class TS inference (only Zustand-specific syntax oddity, well-documented)
 - **~1.2 KB gzipped core**, near-zero bundle impact
 - **No provider needed** for typical use (stores are module-global by default — pros: less ceremony; cons: SSR / test-isolation requires opt-in Context wrapper)
 - **Middleware ecosystem**: `devtools` (Redux DevTools), `persist` (localStorage/sessionStorage), `subscribeWithSelector`, `immer` integration
 - **pmndrs maintenance**: same org as Jotai, Valtio, React Three Fiber, drei, leva — one of the most stable React-ecosystem orgs (Daishi Kato is the active maintainer)
- **Why every alternative was eliminated**:
 - **Redux Toolkit**: State of React 2025 explicitly cites "excessive boilerplate, excessive complexity" as top pain points; RTK Query overlaps with TanStack Query (already chosen [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md)) → would create duplicate caching layers; Redux DevTools time-travel is the only real advantage but Zustand can use the same DevTools via middleware; right call only for "large enterprise teams needing enforced patterns" not paved road template
 - **Jotai**: atomic / bottom-up model excellent for "spreadsheet / design-tool / dashboard with thousands of independently-updating cells" but **fragments mental model** for typical CRUD B2B SaaS; better fit for niche apps (Figma-like editors, complex dashboards) than general SaaS
 - **Valtio**: documented gotchas — doesn't track `Map`/`Set` natively, breaks with `React.memo` on snapshots, common stale-closure mistakes, array-subscription edge cases per [valtio.dev gotchas](https://valtio.dev/docs/how-tos/some-gotchas) → footgun for B2B SaaS; smaller community than Zustand
 - **Recoil (Meta)**: **ARCHIVED Jan 2025**, no React 19 support, no path forward, Meta laid off maintainers per [issue #2288](https://github.com/facebookexperimental/Recoil/issues/2288). **Disqualified outright.**
 - **MobX**: class/decorator-based observable model conflicts with our "TS strict + functional + Vite" paved road; declining mindshare in modern React; legacy migration only
 - **XState v5 (Stately)**: best-in-class for orchestrating **complex flows** (wizards, payment steps, drag-and-drop) but **steep learning curve, v5 docs incomplete, AI assistants confuse v4/v5 syntax** per [Makers' Den](https://makersden.io/blog/react-state-management-in-2025); **complement, not replacement** for general client-state — kept as documented tactical pattern for orchestrated flows specifically
 - **React Context + useReducer**: re-renders entire subtree on any change → not viable as primary store; fine for theme/locale/auth-user only
 - **Nanostores**: ~265 bytes core, framework-agnostic, designed for **Astro / multi-framework islands** → overkill flexibility for our single-React SPA; smaller React ecosystem than Zustand
 - **TanStack Store**: emerging from TanStack ecosystem, **still pre-1.0** in 2026; documented re-eval trigger for future
- 2026 ecosystem signals (cross-checked):
 - Zustand v5.0.13 (May 2026) actively maintained, MIT, pmndrs/Daishi Kato
 - React 19 compatibility via `useSyncExternalStore` (built-in)
 - Tooling: Redux DevTools middleware, persist middleware, immer middleware all stable
 - Testing patterns documented: store-per-test isolation via Context-injected store pattern
- **Bus factor explicit honest assessment**: **Daishi Kato maintains Zustand AND Jotai AND Valtio AND Waku ALONE**, with **no confirmed corporate sponsor** (vs TanStack Query's 16 corporate partners — see [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md)). pmndrs ecosystem (R3F, drei, leva, Zustand, Jotai, Valtio) is well-known but the load-bearing maintainer is one human. **For SOC2 audit**: documenting the bus factor explicitly is the honest posture; mitigation = (a) MIT licence guarantees fork-ability, (b) ~1.2 KB codebase is auditable in hours if needed, (c) `useSyncExternalStore` is a 30-line wrapper at minimum complexity (could be re-implemented in-house if Zustand stalls).
- **Documented v5 migration footguns**:
 - **`equalityFn` removed from `create`** in v5 — forces `createWithEqualityFn` or `useShallow` everywhere ([Zustand v5 migration guide](https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5))
 - Common "Maximum update depth exceeded" crash when selectors return new object references on each call without `useShallow` ([discussion #1937](https://github.com/pmndrs/zustand/discussions/1937)) — mitigation: use `useShallow` for object/array selectors, primitive selectors are safe
 - 200x perf ceiling vs custom `useSyncExternalStore` documented at [React Day Berlin 2024](https://gitnation.com/contents/from-redux-to-zustand-to-jotai-to-zustand-to-custom-our-state-management-horror-story) — relevant only at extreme scale (subscribe-to-all-state pattern), not typical SaaS UI
 - Module-global default = SSR/test-isolation requires Context wrapper ([discussion #2200](https://github.com/pmndrs/zustand/discussions/2200), [discussion #2326](https://github.com/pmndrs/zustand/discussions/2326)) — **moot for SPA-only** ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)) but to revisit if SSR is added later
- **Hidden architectural alternative explicitly considered**: **`nuqs` URL state + RR7 nested routes for modals + Context+useReducer for residue = ZERO client-state library**
 - **`nuqs`** ([nuqs.dev](https://nuqs.dev/)) — type-safe URL search-params state, RR7 adapter available; bookmarkable + survives refresh + deeplinkable
 - **RR7 nested routes** for modals (e.g. `/customers/123/edit` is a modal route, not a Zustand boolean) — see [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) for RR7 pattern
 - **Theme** → CSS variable + `localStorage` (no React state at all) — see [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) for Tailwind v4 CSS theming
 - **Undo/redo** → single domain reducer in Context + useReducer
 - **Drag-ghost** → component-local `useState`
 - **Adversarial verdict (paraphrased)**: *"the honest paranoid answer for a B2B SaaS with SOC2 in 24 months: nuqs + RR7 routes + one Context+useReducer for undo/redo, with Zustand held in reserve as a 2-hour migration if the Context approach proves insufficient"*
 - **Why we still default to Zustand** despite this argument: (a) the enumerated state surface (modals, sidebar, theme, undo/redo, drag-ghost) **is real but Zustand handles ALL of it consistently** vs splitting across nuqs+routes+CSS+Context+useState (4 different patterns to maintain); (b) OLS continuity (40+ stores already in OLS); (c) `useShallow` discipline + Context wrapper if SSR added later are documented mitigations; (d) Daishi Kato bus factor is real but mitigated by MIT + small codebase + ~30-line `useSyncExternalStore` fallback
 - **Pattern accepted**: paved-road default = Zustand; **`nuqs` + URL state is a documented complement** for state that should be **deeplinkable / bookmarkable / shareable** (search filters, active tab, pagination, sidebar collapsed-state if user wants share-link to specific UI configuration). Zustand handles ephemeral / non-shareable client state.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Zustand** | 2026 empirical industry standard (32M+ weekly npm dl, surpassed RTK 2025, #1 State of React 2025 satisfaction); ~1.2 KB bundle (near-free); React 19 native via `useSyncExternalStore`; best-in-class TS inference; pmndrs ecosystem stability; full fit with state trifecta (TanStack Query/RHF/Zustand); middleware ecosystem (devtools, persist, immer); MIT/OSI; OLS continuity (40+ stores already) | Stores module-global by default (SSR/test-isolation requires Context wrapper — mitigated; SPA-only [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) makes SSR concern moot); devtools via middleware not first-class; curry-pattern TS syntax slightly unusual |
| Redux Toolkit | Redux DevTools time-travel best-in-class; mature; canonical pattern in enterprise | **State of React 2025 cites "excessive boilerplate, excessive complexity"** as top pain points; RTK Query duplicates TanStack Query cache → conflict; declining new project adoption (surpassed by Zustand 2025); ~11-15 KB bundle; right for enterprise teams not solo paved road |
| Jotai | Atomic bottom-up model excellent for fine-grained reactivity; ~4 KB; same pmndrs maintainer | **Atom fragmentation overkill** for typical CRUD B2B SaaS; better for spreadsheet/Figma-like apps; mental model fragments; smaller adoption than Zustand |
| Valtio | "Mutate like normal object" elegant DX; same pmndrs maintainer | **Documented gotchas footgun for B2B SaaS**: doesn't track Map/Set, breaks with React.memo, common stale-closure mistakes, array-subscription edge cases; smaller community |
| Recoil (Meta) | First-class Suspense integration historically | **ARCHIVED Jan 2025, no React 19 support, no path forward, Meta laid off maintainers** → eliminated outright |
| MobX | Powerful observable model, mature | Class/decorator-based conflicts with TS-strict-functional-Vite stack; declining mindshare; legacy migration only |
| XState v5 | Best-in-class state machines for complex orchestration | Steep learning curve, v5 docs incomplete, AI assistants confuse v4/v5; **complement not replacement** — kept as tactical pattern for wizards/payment-flows |
| React Context + useReducer | Zero deps, built-in | Re-renders entire subtree on any change → not viable as primary store; fine for theme/locale/auth-user only |
| Nanostores | ~265 bytes, framework-agnostic | Astro/multi-framework oriented overkill for single-React SPA |
| TanStack Store | TanStack ecosystem alignment | **Still pre-1.0 in 2026** → eliminated as default, kept as future re-eval trigger |
| Legend State | Performant signals | Smaller community, niche |

## Decision

Chosen: **Zustand** (pmndrs / Daishi Kato, MIT) as the canonical paved-road React client-state management library, because (1) **2026 empirical industry standard** — 32M+ weekly npm downloads (surpassed Redux Toolkit during 2025), 57.9k GitHub stars, **#1 satisfaction in State of React 2025 survey** (3,760 respondents) explicitly called "the leader in this category" by the survey itself; (2) **architectural fit with the state-management trifecta** — modern React 2026 consensus splits state cleanly: TanStack Query (server) + react-hook-form (forms) + **Zustand (UI/client)** per [nextsteps.dev "Federated State Done Right"](https://www.nextsteps.dev/en/posts/federated-state-done-righ/) and [Makers' Den 2025](https://makersden.io/blog/react-state-management-in-2025); (3) **near-zero bundle** (~1.2 KB gzipped) makes it essentially free vs RTK's ~11-15 KB or React's built-in primitives; (4) **best-in-class TypeScript inference** via `create<T>(...)` curry pattern; (5) **React 19 native** via `useSyncExternalStore` (no concurrent-rendering race conditions); (6) **pmndrs ecosystem stability** — same org as Jotai/Valtio/R3F/drei, Daishi Kato is the active maintainer, one of the most stable React-ecosystem orgs; (7) **MIT/OSI clean licence**; (8) **OLS continuity** — OLS uses Zustand `^5.0.12` with 40+ stores in `src/stores/` line 36), paved road continues the existing OLS pattern; (9) **Redux Toolkit eliminated** by State-of-React-2025-cited boilerplate complaint + RTK Query conflict with TanStack Query already-chosen + declining new-project adoption; (10) **Recoil eliminated outright** by Jan 2025 archival; (11) **Jotai/Valtio/MobX/XState/Context/Nanostores eliminated** by various combinations of mental-model-fragmentation, proxy-gotchas, decorator-conflict, narrow-orchestration-scope, perf-cliff, or framework-agnostic-overkill; (12) **trade-offs accepted with documented mitigations**: stores module-global by default (Context-injected store pattern documented for SSR/test-isolation if needed; SPA-only [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) makes SSR concern moot), devtools via middleware not first-class (opt-in `devtools` middleware in development), complex orchestrated workflows (XState v5 documented as tactical complement for wizards/payment-flows specifically).

This AgDR fixes the **React client-state management library** (Zustand). Detailed configuration (store organization conventions, middleware setup `devtools`/`persist`/`immer`, slice patterns, selector patterns, Context-injected store pattern when needed, XState integration for orchestrated flows) follows the **official Zustand documentation** + the **paved-road conventions** at implementation time.

## Consequences

- All paved-road frontend projects use **Zustand** (current stable major v5.x line) as the canonical client-state management library.
- **Store organization convention** (paved-road baseline, mirroring OLS pattern):
 - Stores live in `src/stores/<domain>.store.ts`
 - One store per domain/feature (e.g. `auth.store.ts`, `ui.store.ts`, `workspace.store.ts`, `theme.store.ts`)
 - Avoid one mega-store — slice by concern
- **Default Zustand pattern**:
 ```ts
 import { create } from 'zustand';
 import { devtools, persist } from 'zustand/middleware';

 interface UIStore {
 sidebarCollapsed: boolean;
 activeTab: string;
 setSidebarCollapsed: (collapsed: boolean) => void;
 setActiveTab: (tab: string) => void;
 }

 export const useUIStore = create<UIStore>(
 devtools(
 persist(
 (set) => ({
 sidebarCollapsed: false,
 activeTab: 'home',
 setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
 setActiveTab: (tab) => set({ activeTab: tab }),
 }),
 { name: 'ui-store' } // localStorage key
 ),
 { name: 'UIStore' } // devtools name
 )
 );
 ```
- **Middleware defaults**:
 - **`devtools`** middleware in development only (`import.meta.env.DEV`) — Redux DevTools integration
 - **`persist`** middleware for stores that should survive page reload (UI preferences, theme, sidebar state) — uses `localStorage` by default; **NEVER persist sensitive data** (auth tokens, PII) — those go through Passport ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) httpOnly cookies, NOT Zustand persist
 - **`immer`** middleware optional for complex state updates with nested objects (rare in typical UI state)
- **State boundary discipline (mandatory)**:
 - **Zustand stores hold ONLY client/UI state** — never duplicate server data (use TanStack Query for that), never duplicate form state (use react-hook-form for that)
 - Anti-pattern: `useUserStore.user` populated by manually fetching `/api/user` and storing → use TanStack Query instead
 - Anti-pattern: `useFormStore` for form state → use react-hook-form `useForm` instead
 - Pattern: `useWorkspaceStore.activeWorkspaceId` (just the selected ID, not the full workspace data — fetch via TanStack Query)
- **Selector pattern** to avoid unnecessary re-renders:
 ```ts
 // BAD — re-renders on any store change
 const store = useUIStore();
 // GOOD — re-renders only when sidebarCollapsed changes
 const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
 ```
- **Testing pattern**: stores are module-global by default → tests need isolation. **Context-injected store pattern** documented per [tkdodo's blog](https://tkdodo.eu/blog/zustand-and-react-context) when test-isolation matters (typical pattern: factory function + Context provider for test setup).
- **Complex orchestrated workflows** (multi-step wizards, payment state machines, drag-and-drop with multiple states): use **XState v5** ([https://stately.ai/](https://stately.ai/)) as a **tactical complement** to Zustand. Pattern: XState owns the state-machine logic, Zustand stores the current state value for cross-component access. Documented in paved-road template recipes for specific use cases.
- **OLS continuity**: OLS uses Zustand `^5.0.12` with 40+ stores in `src/stores/` line 36). Paved road continues the existing OLS pattern. OLS does NOT need migration — its current setup IS the paved-road baseline.
- **Bundle impact**: ~1.2 KB gzipped — negligible.
- **Detailed configuration** follows the **official Zustand documentation** at implementation time.
- **Re-evaluation triggers** for moving to a different client-state library:
 - **Zustand stagnates** — no release for >12 months on the [releases page](https://github.com/pmndrs/zustand/releases)
 - **Daishi Kato steps back** without successor maintainer (load-bearing single-maintainer = real risk; pmndrs ecosystem-wide impact would be material)
 - **App grows past ~5 large independent state domains** AND per-component re-render profiling shows Zustand selectors fighting back → reconsider Jotai for hot-spot atomic reactivity in those specific domains
 - **Hiring a team that already standardised on Redux Toolkit** (org-fit > tech-fit) → migrate
 - **Native React signals proposal lands in stable React** (currently TC39 Stage 1 + React posture is "compiler not signals" per [RedMonk 2025](https://redmonk.com/kholterhoff/2025/05/13/javascript-signals-react-compiler/)) → re-evaluate the entire category
 - **TanStack Store reaches 1.0 with strong adoption AND TanStack Form/Query ecosystem alignment becomes decisive** ([InfoQ Nov 2025 — TanStack Start v1](https://www.infoq.com/news/2025/11/tanstack-start-v1/)) → re-evaluate single-vendor TanStack stack consolidation
 - **Realisation that ~80% of "client state" is actually URL-state** (search filters, pagination, active tab, modal routes) → adopt `nuqs` + RR7 routes for that 80% AND keep Zustand only for the 20% genuine in-memory ephemeral state (drag-ghost, undo/redo, transient form drafts). **This is the documented "paranoid B2B SaaS SOC2" pattern.**
 - **License changes away from MIT** (watch the [LICENSE file](https://github.com/pmndrs/zustand/blob/main/LICENSE))
- **Migration path** if superseded: Zustand stores are simple TS modules with hooks → migration to RTK = rewrite slices + provider; migration to Jotai = rewrite as atoms + atom hooks. Bounded migration, days per store, weeks per project depending on store count.

### `persist` middleware + versioning + migrate

When a Zustand store is persisted to `localStorage` via the `persist` middleware, **schema-evolution corruption** is a real failure mode: code expecting a new shape reads an older — or hand-corrupted — persisted blob and gets `undefined` reads, broken reducers, or runtime crashes.

**Tier the strategy to the value of the data.** Persisted client state is, by definition, **UI preference — not load-bearing data** (load-bearing data lives server-side; see the state trifecta above). Two tiers follow:

- **Tier 1 — disposable UI-preference stores (the common case: sidebar layout, panel zones, activity bar, open tabs, theme, density).** On an incompatible or corrupt persisted blob, **discard it and rehydrate from the store's initial defaults** — do NOT hand-roll an incremental `if (fromVersion < N)` migration ladder. Losing a panel position costs nothing; maintaining a migration ledger for throwaway state is over-engineering. Implement this once as a shared **validated-`merge` helper** that structurally checks the rehydrated blob against the store's initial-state shape and falls back to defaults on mismatch.
- **Tier 2 — valuable / load-bearing persisted data (rare: unsynced drafts a user would mourn).** Only here write an explicit **Zod schema + a forward-only incremental `migrate`** that _transforms_ existing data instead of resetting it. If a store holds data this valuable, first reconsider whether it belongs server-side.

**Validate-and-reset is the canonical guard for BOTH tiers** — and it is strictly stronger than `migrate` alone, because **`migrate` only runs on a `version` mismatch; it does NOT catch corruption at the current version.** Validating on every rehydrate (via `merge` or a Zod `safeParse`) does.

The Tier-2 shape (explicit schema + incremental transform):

```ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DashboardState {
 layout: WidgetLayout[];
 activeTab: string;
}

export const useDashboardStore = create<DashboardState>(
 persist(
 (set) => ({
 layout: [],
 activeTab: 'overview',
 //... actions
 }),
 {
 name: 'dashboard-store', // localStorage key
 version: 3, // bump on every schema change
 migrate: (persisted, fromVersion) => {
 // Forward-only migration; no rollback support
 let state = persisted as Partial<DashboardState>;
 if (fromVersion < 1) state = { layout: [], activeTab: 'overview' };
 if (fromVersion < 2) state = {...state, activeTab: state.activeTab ?? 'overview' };
 if (fromVersion < 3) state = {...state, layout: (state.layout ?? []).filter(isValidWidget) };
 return state as DashboardState;
 },
 partialize: (state) => ({ layout: state.layout, activeTab: state.activeTab }),
 // OR use a Zod schema validation in onRehydrateStorage to drop corrupt state entirely
 onRehydrateStorage: () => (state, error) => {
 if (error) {
 console.error('Zustand rehydrate failed; resetting store', error);
 localStorage.removeItem('dashboard-store');
 }
 },
 }
 )
);
```

**Conventions MANDATORY:**
1. **`version` + `partialize` on every persisted store** — `partialize` scopes persistence to genuine preferences (never transient/derived/RPC fields); `version` is the deliberate force-reset lever (bump it to invalidate everyone's persisted blob).
2. **Validate-and-reset on every rehydrate** — Tier 1 via the shared structural `merge` helper, Tier 2 via a Zod `safeParse`. A blob that fails validation is dropped and the store rehydrates from defaults — never carried forward.
3. **Reset over migrate for disposable UI state** — incremental `migrate` ladders are reserved for Tier-2 valuable data. Migrations are forward-only; a downgrade resets.
4. **localStorage key namespacing** — keys must NOT collide; maintain the inventory in `apps/web/src/stores/_localStorage-keys.ts`.
5. **No sensitive data in `persist`** — auth tokens / PII never reach localStorage (httpOnly cookies / `sessionStorage`; AgDR-0131 ASVS V14, AgDR-0133 GDPR).
6. **Cross-tab sync** for relevant stores (per AgDR-0038 theme + AgDR-0039 density patterns) — `window.addEventListener('storage', ...)` or `skipHydration` + a manual handshake.

**Anti-patterns explicitly forbidden:**
- Hand-rolling an incremental `if (fromVersion < N)` migration ladder for disposable UI state (reset to defaults instead)
- Carrying forward an unvalidated persisted blob (corruption propagates silently)
- Persisting transient/derived fields (defeats `partialize`)
- Multiple stores sharing the same `name` (collision destroys both)
- Persisting sensitive data to localStorage (use `sessionStorage` or never persist; per AgDR-0131 ASVS + AgDR-0133 GDPR)

**Cross-references**: AgDR-0038 (theme persistence pattern), AgDR-0039 (density persistence pattern), AgDR-0131 (ASVS V14 — no sensitive data in client storage), AgDR-0133 (GDPR — local data lifecycle).

## Baseline & Deviations

**Baseline:** [Zustand documentation](https://zustand.docs.pmnd.rs/) + [Zustand v5 migration guide](https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260504105040/https://zustand.docs.pmnd.rs/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Selector shape with object/array returns | Zustand v5 docs document `useShallow` as available helper for shallow equality | Mandatory `useShallow` for any selector returning an object/array; primitives only without | Documented "Maximum update depth exceeded" crash on object-returning selectors without `useShallow` (Zustand discussion #1937) |
| Persistence schema evolution | `persist` middleware docs document `version` + `migrate` as optional | Mandatory `version` + `partialize` + **validate-and-reset on rehydrate** for every persisted store. **Tier 1** (disposable UI prefs): a shared `merge` helper resets to defaults on shape mismatch — no incremental ladder. **Tier 2** (valuable data only): explicit Zod schema + forward-only incremental `migrate`. | Persisted client state is UX preference, not load-bearing data, so reset is the proportionate default; validate-and-reset also catches current-version corruption that `migrate` cannot |
| Sensitive data in `persist` | Zustand docs leave persistence content to operator | Forbidden to persist auth tokens or PII via `persist` to localStorage; auth lives in Passport httpOnly cookies; sensitive data uses `sessionStorage` or no persistence | ASVS V14 + GDPR local-data lifecycle (AgDR-0131, AgDR-0133) constrain client storage; vendor docs do not impose this |
| Store scope vs server/form state | Zustand docs treat the library as a generic state container | Stores hold ONLY client/UI state; server data via TanStack Query, form state via react-hook-form (state-management trifecta) | Anti-pattern of duplicating server data in Zustand causes cache split-brain; paved-road convention enforces clean separation |
| React Compiler | Zustand docs do not address React Compiler interaction explicitly | React Compiler not enabled on the paved road | Consistent with RHF (AgDR-0048) deferred adoption posture until ecosystem support matures |

## Artifacts

- This AgDR
- Zustand GitHub (MIT, pmndrs): <https://github.com/pmndrs/zustand>
- Zustand official site: <https://zustand-demo.pmnd.rs/>
- Zustand LICENSE (MIT): <https://github.com/pmndrs/zustand/blob/main/LICENSE>
- Zustand documentation root (guides, middlewares, TypeScript usage): <https://zustand.docs.pmnd.rs/>
- Zustand README (TypeScript, devtools/persist/immer middleware examples): <https://github.com/pmndrs/zustand#typescript>
- TkDodo — Zustand and React Context (Context-injected store pattern for SSR/test isolation): <https://tkdodo.eu/blog/zustand-and-react-context>
- Zustand v5 migration guide (equalityFn breakage, useShallow): <https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5>
- Zustand v5 equalityFn deprecation discussion: <https://github.com/pmndrs/zustand/discussions/1937>
- Zustand SSR/RSC misuse warnings: <https://github.com/pmndrs/zustand/discussions/2200>, <https://github.com/pmndrs/zustand/discussions/2326>
- Zausa — Redux→Zustand→Jotai→Zustand→Custom horror story (200x perf ceiling at extreme scale): <https://gitnation.com/contents/from-redux-to-zustand-to-jotai-to-zustand-to-custom-our-state-management-horror-story>
- Daishi Kato — when I use Valtio vs Jotai (maintainer's own perspective on his own libs): <https://blog.axlight.com/posts/when-i-use-valtio-and-when-i-use-jotai/>
- Hidden architectural alternative considered (nuqs URL state + RR7 routes + Context+useReducer):
 - nuqs (type-safe URL state): <https://nuqs.dev/>
 - InfoQ — nuqs at React Advanced 2025: <https://www.infoq.com/news/2025/12/nuqs-react-advanced/>
 - React docs — Scaling up with Reducer and Context: <https://react.dev/learn/scaling-up-with-reducer-and-context>
- TanStack Store (documented re-eval trigger if/when 1.0 + ecosystem alignment): <https://tanstack.com/store>, [InfoQ Nov 2025 — TanStack Start v1](https://www.infoq.com/news/2025/11/tanstack-start-v1/)
- React 19 native signals status (TC39 Stage 1, NOT shipped): <https://redmonk.com/kholterhoff/2025/05/13/javascript-signals-react-compiler/>
- State of React 2025 — State Management category (Zustand #1 satisfaction, "leader"): <https://2025.stateofreact.com/en-US/libraries/state-management/>
- PkgPulse 2026 — Zustand vs Redux Toolkit (Zustand surpassed RTK 2025): <https://www.pkgpulse.com/blog/zustand-vs-redux-toolkit-2026>
- PkgPulse — Choosing State Management 2026: <https://www.pkgpulse.com/blog/react-state-management-2026>
- npmtrends — RTK vs Zustand vs Jotai vs MobX vs XState: <https://npmtrends.com/@reduxjs/toolkit-vs-jotai-vs-mobx-vs-redux-vs-xstate-vs-zustand>
- Makers' Den 2025 — State Management Trends: <https://makersden.io/blog/react-state-management-in-2025>
- NextSteps — Federated State Done Right (TanStack Query / RHF / Zustand trifecta): <https://www.nextsteps.dev/en/posts/federated-state-done-righ/>
- Recoil archived (eliminated alternative): <https://github.com/facebookexperimental/Recoil/issues/2288>
- Valtio gotchas (eliminated alternative documentation): <https://valtio.dev/docs/how-tos/some-gotchas>
- Redux Toolkit (eliminated alternative): <https://redux-toolkit.js.org/>
- Jotai (eliminated alternative, same pmndrs maintainer): <https://jotai.org>
- XState v5 (documented tactical complement for orchestrated flows): <https://stately.ai/>
- Related decisions: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19), [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) (SPA-only — makes SSR-isolation concern moot), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict), [AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod), [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) (Passport — sensitive data NOT in Zustand persist), [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/ui), [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) (react-hook-form — form state, NOT Zustand), [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query — server state, NOT Zustand) — completing the state trifecta
- OLS reference: OLS line 36 — OLS uses `zustand ^5.0.12` with 40+ stores in `src/stores/` — direct continuity, paved road formalizes the existing OLS pattern as the canonical default
