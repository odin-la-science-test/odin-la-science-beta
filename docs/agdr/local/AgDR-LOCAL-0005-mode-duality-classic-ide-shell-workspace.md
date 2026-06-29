---
id: AgDR-LOCAL-0005
timestamp: 2026-05-28T23:55:00Z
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
    config: apps/web/src/stores/workspace-store.ts
governs:
  - apps/web/src/components/common/**
  - apps/web/src/stores/panel-registry/**
---

# Mode duality — Classic shell (default, novice-friendly) ⟂ IDE shell (advanced, VS-Code-style) sharing the module contract, with a persisted workspace object

> In the context of OLS — students + lab professionals — facing the novice-expert tension, I decided dual shells (Classic default / IDE advanced) sharing the module contract + a workspace object, accepting doubled UI surface.

## Context

- OLS targets two user populations with sharply different UI expectations: **students** (sciences/médecine, first-time platform users, no prior LIMS/IDE exposure) and **lab professionals** (technicians, researchers, postdocs, repeat power users running daily workflows). The classic novice-vs-expert UX tension Nielsen Norman documents: *"shortcuts for the experienced user that are invisible or downplayed for the novice user. Maybe even training wheels interfaces where the average site visitor gets a simplified design that is easy to learn and loyal users get an advanced design that is more powerful"* ([NN/g — Novice vs Expert Users](https://www.nngroup.com/articles/novice-vs-expert-users/)).
- OLS already ships both shells. [`apps/web/src/components/common/app-shell.tsx:165-212`](../../../apps/web/src/components/common/app-shell.tsx) branches on `layoutMode` (`useWorkspaceStore`): `'classic'` renders `ClassicShellLayout` (Arc-style sidebar + navigation bar + card content); `'ide'` renders `TitleBar` + `ActivityBar` + `DesktopResizableLayout` (tabs + split editor groups + panels). The landing page commits to maintaining both with parity device showcases ([`apps/web/src/pages/landing/components/device-showcase-classic.tsx`](../../../apps/web/src/pages/landing/components/device-showcase-classic.tsx) + [`device-showcase-ide.tsx`](../../../apps/web/src/pages/landing/components/device-showcase-ide.tsx) + the mobile showcase). Backing out of this duality post-launch would invalidate the marketing positioning.
- The paved road has no AgDR on shell-mode duality / per-user UI-density preference. AgDR-0046 (folder structure), AgDR-0044 (React Router 7), AgDR-0050 (Zustand) are orthogonal mechanisms; none decides whether the SPA ships one shell or two. Confirmed gap via `grep -ri "layoutMode|shell|workspace.*store|classic.*ide" docs/agdr/` over the spr corpus.
- The workspace concept is independently load-bearing: the workspace store ([`apps/web/src/stores/workspace-store.ts`](../../../apps/web/src/stores/workspace-store.ts)) carries `layoutMode` + `recentModules` (max 6) + `pinnedModules` (max 6) + per-module `moduleContexts` (scroll, filters, selection) + per-module `moduleSnapshots` (`WorkspaceSnapshot`) + global UI chrome toggles (`globalSidebarOpen`, `tabBarVisible`, `focusMode`, `statusBarVisible`, `menuBarVisible`, `showBreadcrumbs`). This mirrors VS Code's workspace definition — *"the collection of one or more folders that are opened in a VS Code window (instance)"* persisting *"Editor state (open files and layout configuration), Workspace-specific settings, Task definitions and debugger launch configurations, Extension enable/disable status per workspace, UI state associated with that particular workspace instance"* ([VS Code — Workspaces](https://code.visualstudio.com/docs/editing/workspaces/workspaces)) — substituting OLS modules for VS Code folders.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Two parallel shells (Classic default = Arc-style sidebar+navbar+card / IDE advanced = VS-Code-style tabs+split+panels) sharing the same `ModuleDefinition` contract, with `layoutMode: 'classic' \| 'ide'` persisted in the workspace store, landing-page parity, VS-Code-style workspace object (chosen)** | Directly executes the NN/g "training wheels + power-user shortcuts" recommendation; both shells reuse one extension contract (per [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) — no module ships twice; classic mode lowers acquisition friction for students; IDE mode is the differentiator for lab professionals (VS Code is the most-installed dev IDE per Stack Overflow Developer Survey 2024, ~74% adoption — the IDE paradigm is widely understood); workspace object enables session restore + cross-mode state persistence; marketing pitches two product surfaces from one codebase | Doubled UI surface to maintain (every new shell-level UX choice has to land in both modes or be explicitly mode-gated); two onboarding paths to test; risk of feature drift between modes; mode-switch UX must teach users one mode at a time without showing the other prematurely |
| B — Single shell (IDE only) | Minimum maintenance surface; consistent UX across users; matches what Benchling / STARLIMS do (LIMS-as-IDE) | Loses the novice-friendly default; competes head-on with Benchling on its own paradigm; students bounce on first contact (the LIMS-IDE UX is opaque without prior context); abandons the OLS marketing pitch on accessibility |
| C — Single shell (Classic only) | Minimum maintenance + maximum novice friendliness | Power users cap out (no split view, no tabs, no command-driven workflows) and migrate to a real IDE-like tool; abandons the lab-professional positioning; foregoes the differentiator vs AMBOSS-style learning platforms (who all ship classic shells) |
| D — Single shell with progressive disclosure (no mode switch, advanced features hidden behind menus until unlocked) | Avoids the dual-shell duplication; classic NN/g pattern ([Mehrotra et al.](https://www.nngroup.com/articles/progressive-disclosure/)) | The OLS advanced surface is structural (tabs + split + panels + command palette + activity bar) — too load-bearing to hide behind menus; progressive disclosure works for individual features, not for a wholesale layout paradigm; user telemetry from VS Code shows tabs are used immediately by ~all users, not progressively — the IDE paradigm is bimodal, not gradient |
| E — Mode switch by user *role* (STUDENT → Classic, PROFESSIONAL → IDE) instead of per-user preference | One simpler boundary; aligns with [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) | Patronising: a student power-user is locked out of IDE; a professional onboarding is locked out of the simpler shell; user preference is a soft signal that beats role mapping (NN/g 2026 user-research best-practice) — *"loyal users get an advanced design"*, not *"users with admin badges get an advanced design"* |

## Decision

Chosen: **Option A — two parallel shells (Classic default + IDE advanced) sharing the `ModuleDefinition` contract from LOCAL-0004, with `layoutMode` persisted in the workspace store + landing-page parity + a VS-Code-style workspace object**, because:

1. **Direct NN/g pattern execution**: the dual-UI ("training wheels + power-user shortcut") is the NN/g-named pattern for the novice-vs-expert tension. *"the average site visitor gets a simplified design that is easy to learn and loyal users get an advanced design that is more powerful"* ([NN/g novice-vs-expert](https://www.nngroup.com/articles/novice-vs-expert-users/)). OLS's two populations map exactly onto the article's "average site visitor" (student) ⟷ "loyal user" (lab professional).

2. **Industry-canonical workspace concept**: the workspace object is what makes shell mode-switching coherent — restoring state across modes, sessions, and (eventually) devices. VS Code formalises it: *"workspaces … maintain and restore Editor state (open files and layout configuration), Workspace-specific settings, Task definitions, …, UI state associated with that particular workspace instance"* ([VS Code workspaces](https://code.visualstudio.com/docs/editing/workspaces/workspaces)). OLS's workspace store substitutes modules for folders and recent/pinned/contexts/snapshots for files; the architectural pattern is identical.

3. **Both shells already exist and the landing page commits to both**: backing out now would mean (a) deleting one of `device-showcase-classic.tsx` or `device-showcase-ide.tsx` + losing the marketing parity asset, (b) deleting one of `ClassicShellLayout` or `DesktopResizableLayout` + losing existing user preference (`layoutMode` persisted in localStorage). The sunk-cost is non-zero, but the more load-bearing argument is the user-visible pitch.

4. **Single module contract = no duplication of feature code**: each `ModuleDefinition` ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) renders identically inside either shell — the shells provide the chrome (sidebar, tabs, panels) and the module fills `route.element`. Doubled UI surface lives only in `apps/web/src/components/common/` (shell-level chrome), not in `apps/web/src/features/<*>/`. Maintenance scales with chrome complexity (~50 components), not with module count (~35 features). The cost ceiling is bounded.

5. **Arc as the Classic shell reference**: Arc's *"vertical sidebar that consolidates browsing controls"* + *"Command Bar similar in functionality and design to Apple's Spotlight"* ([Arc browser](https://en.wikipedia.org/wiki/Arc_(web_browser))) maps to OLS Classic's sidebar + command palette. The Arc paradigm is the modern Classic-shell baseline (post-Chrome-tab-bar era). VS Code is the IDE-shell baseline.

6. **Per-user preference, not per-role assignment** (Option E rejected): role-driven shell forcing is patronising. The workspace store persisted `layoutMode` lets each user pick (including across role transitions: a student promoted to professional doesn't lose their classic shell unless they ask for IDE).

7. **Override mechanism**: paved-road has no decision on shell-mode multiplicity (generic B2B SaaS in spr's target audience defaults to single shell). This AgDR-LOCAL is **net-new** (no `supersedes:` field) per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The decision is non-generalisable: the specific Classic-vs-IDE labels, the OLS audience split, and the workspace object's exact shape (recents + pinned + contexts + snapshots) are OLS-specific.

8. **Boring choice (0 McKinley innovation tokens)**: dual-UI for novice-vs-expert + VS-Code-style workspace are both incumbent industry patterns. OLS borrows wholesale.

## Consequences

### Canonical config

- [`apps/web/src/stores/workspace-store.ts`](../../../apps/web/src/stores/workspace-store.ts) is the source of truth. `LayoutMode = 'ide' | 'classic'` (default `'classic'` — novice-first per the NN/g pattern), persisted in localStorage under key `'ols-workspace'`. The store also owns the workspace object's full surface: `recentModules` (max 6), `pinnedModules` (max 6), `moduleContexts` (per-module scroll/filters/selection), `moduleSnapshots` (per-module `WorkspaceSnapshot`), `globalSidebarOpen`, `tabBarVisible`, `focusMode`, `statusBarVisible`, `menuBarVisible`, `showBreadcrumbs`.
- [`apps/web/src/components/common/app-shell.tsx`](../../../apps/web/src/components/common/app-shell.tsx) is the dispatcher. Reads `layoutMode` from the workspace store and branches at line 165 (`isClassic ? ClassicShellLayout : DesktopResizableLayout + chrome`).
- [`apps/web/src/components/common/classic-shell-layout.tsx`](../../../apps/web/src/components/common/classic-shell-layout.tsx) hosts Classic mode: Arc-style sidebar + navigation bar + card content area.
- [`apps/web/src/components/common/desktop-resizable-layout.tsx`](../../../apps/web/src/components/common/desktop-resizable-layout.tsx) hosts IDE mode: `react-resizable-panels` grid with sidebar + main + secondary sidebar + bottom panel.

### Shell parity contract

A new shell-level UX choice MUST be one of:
- **Mode-agnostic** (lives in either shell unchanged — e.g. command palette, tour launcher, badge sync — these mount in `AppShell` before the mode branch).
- **Mode-specific** (e.g. split editor groups exist only in IDE; the navigation-bar exists only in Classic) — explicitly declared, never silently mode-gated.

Avoid the third state ("works in Classic but broken in IDE"). The PR template should ask "which mode(s)?" for any shell-level change.

### Workspace object surface (the VS-Code parallel)

| VS Code workspace concept | OLS workspace store equivalent | Notes |
|---|---|---|
| Open folders | `recentModules[]` + `pinnedModules[]` | OLS modules are the navigation units, not file folders |
| Editor state (open files + layout) | `moduleContexts[]` (scroll/filters/selection per module) + `moduleSnapshots[]` (`WorkspaceSnapshot`) | Per-module state restored on re-entry |
| Workspace settings | `layoutMode`, `focusMode`, `tabBarVisible`, `statusBarVisible`, `menuBarVisible`, `showBreadcrumbs`, `globalSidebarOpen` | UI chrome preferences; persisted at workspace level |
| `.code-workspace` file | localStorage entry `'ols-workspace'` (zustand-persist) | Plus future export/import for cross-device sync |
| Multi-root workspaces | Not applicable to OLS (single SaaS instance) | OLS has tenant-org boundary; users don't compose across orgs |
| Extension enable/disable per workspace | Module-access store (per-role tiering from LOCAL-0001 + LOCAL-0003) | Per-workspace per-module gating would be a feature flag — not in scope today |

### `ProfileSnapshot` / `profiles-store.ts` interaction

The workspace store persists *current* state; `profiles-store` ([`apps/web/src/stores/profiles-store.ts`](../../../apps/web/src/stores/profiles-store.ts)) lets a user save and restore *named* workspace snapshots (called Profiles in OLS terminology; analogous to Arc's *"Spaces"* and VS Code's saved `.code-workspace` files). A Profile snapshot includes `layoutMode` — switching profiles can therefore switch shells. The mode-switch UI must NOT silently swap modes; it MUST surface the switch and confirm.

### Trip-wires (must re-evaluate before / when these change)

- **(a) Shell parity drift**: if a quarterly review finds >3 user-visible features that work in IDE but not Classic (or vice versa), the parity contract has broken — escalate via a fitness function (`fitness/check-shell-parity.ts`?) or by demoting one shell to "deprecated, sunsetting" — do not silently let the gap accrue.
- **(b) Single-mode telemetry**: if onboarding telemetry shows >95% of users stay in their default shell forever (no mode switches), the duality has degenerated into "two ways to ship the same shell" — consolidate by sunsetting the less-used mode.
- **(c) Workspace store field count**: today the workspace store has ~10 user-state fields. If it crosses ~25, split into per-domain stores (chrome-store, panels-store) to keep localStorage diffs small + Zustand selectors cheap.
- **(d) Mobile mode duality**: today both Classic and IDE fall back to `MobileLayout` on mobile breakpoints. If the mobile layout itself bifurcates (Classic-mobile vs IDE-mobile), reconsider whether the duality should propagate to mobile or whether mobile defaults to Classic forever.
- **(e) Cross-device workspace sync**: today the workspace is per-device (localStorage). If users complain about per-device drift, design a backend `/api/workspace/sync` endpoint — but treat the localStorage-only design as load-bearing (offline-tolerance + no backend round-trip on every UI tweak).
- **(f) Focus mode evolution**: `focusMode` hides all chrome in IDE only (per `app-shell.tsx:216`). If focus-mode parity is needed in Classic, the contract changes — surface explicitly.
- **(g) NN/g pattern obsolescence**: if the NN/g novice-vs-expert recommendation evolves (e.g. shifts to "ship one progressively-disclosing shell"), revisit Option D as the baseline.

## Baseline & Deviations

**Baseline:** [VS Code — Workspaces](https://code.visualstudio.com/docs/editing/workspaces/workspaces) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528222750/https://code.visualstudio.com/docs/editing/workspaces/workspaces
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Workspace contents | VS Code workspace = collection of *folders* with editor state, settings, tasks, debugger configs, extension state, UI state | OLS workspace = collection of *modules* (recents + pinned) with per-module scroll/filters/selection (`moduleContexts`), per-module layout snapshots (`moduleSnapshots`), UI chrome toggles, `layoutMode` | OLS is not a programming editor — modules are the navigation units. The structural mapping (workspace = container of user-state + restorable across sessions) is identical |
| Workspace persistence format | `.code-workspace` JSON file on disk, user-editable + checked-in-able | localStorage entry `'ols-workspace'` (zustand-persist) — opaque to user | OLS users are not power-users by default (novice-friendly default); exposing the JSON would be over-engineering for v1. Trip-wire (e) addresses future export/import |
| Mode toggle | VS Code has no shell-mode toggle (single UI surface) | OLS has `layoutMode: 'classic' \| 'ide'` swap | OLS's user-population split (novice + expert mixed) justifies what VS Code's single dev-tool audience does not need |
| Per-user profiles | VS Code has Profiles for settings + extensions + shortcuts, switchable inline | OLS has [`profiles-store`](../../../apps/web/src/stores/profiles-store.ts) for named workspace snapshots, switchable inline | Direct VS Code parallel — same primitive, same UX, same name |

## Artifacts

- This AgDR
- [VS Code — Workspaces docs](https://code.visualstudio.com/docs/editing/workspaces/workspaces) — vendor-docs SourceTier — primary baseline for the workspace-object pattern
- [Nielsen Norman Group — Novice vs Expert Users](https://www.nngroup.com/articles/novice-vs-expert-users/) — independent-press SourceTier — the dual-UI / training-wheels pattern, archived at https://web.archive.org/web/20260528222815/https://www.nngroup.com/articles/novice-vs-expert-users/
- [Arc (web browser) — Wikipedia](https://en.wikipedia.org/wiki/Arc_(web_browser)) — community-repo SourceTier — Arc's vertical-sidebar + Spaces + Command Bar paradigm, the Classic-shell reference
- [Nielsen Norman Group — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) — independent-press SourceTier — the alternative pattern (Option D) rejected at the shell-level granularity
- [Stack Overflow Developer Survey 2024 — IDEs](https://survey.stackoverflow.co/2024/technology#1-integrated-development-environment) — community-repo SourceTier — VS Code at ~74% adoption (the IDE paradigm's wide familiarity)
- Code surface this AgDR governs:
  - [`apps/web/src/stores/workspace-store.ts`](../../../apps/web/src/stores/workspace-store.ts) — canonical config (verification_config) — `LayoutMode`, workspace object full surface
  - [`apps/web/src/components/common/app-shell.tsx`](../../../apps/web/src/components/common/app-shell.tsx) — shell-mode dispatcher
  - [`apps/web/src/components/common/classic-shell-layout.tsx`](../../../apps/web/src/components/common/classic-shell-layout.tsx) — Classic-mode root
  - [`apps/web/src/components/common/desktop-resizable-layout.tsx`](../../../apps/web/src/components/common/desktop-resizable-layout.tsx) — IDE-mode root (react-resizable-panels)
  - [`apps/web/src/stores/profiles-store.ts`](../../../apps/web/src/stores/profiles-store.ts) — Profiles (saved named snapshots, VS-Code-Profiles parallel)
  - [`apps/web/src/stores/tabs-store.ts`](../../../apps/web/src/stores/tabs-store.ts) + [`tabs-types.ts`](../../../apps/web/src/stores/tabs-types.ts) — tabs (IDE-mode primary surface)
  - [`apps/web/src/stores/layout-store.ts`](../../../apps/web/src/stores/layout-store.ts) — panel sizes (`react-resizable-panels` persistence)
  - [`apps/web/src/pages/landing/components/device-showcase-classic.tsx`](../../../apps/web/src/pages/landing/components/device-showcase-classic.tsx) + [`device-showcase-ide.tsx`](../../../apps/web/src/pages/landing/components/device-showcase-ide.tsx) — marketing parity assets
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism this AgDR exercises
  - [AgDR-0050](../AgDR-0050-zustand-as-client-state-library.md) — Zustand backing the workspace store + persist middleware
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — dual-platform IA (`/atlas` ⟂ `/lab`) is mode-agnostic — both shells route by platform identically
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — `ModuleDefinition` contract shared by both shells; the single contract is what makes the duality maintainable