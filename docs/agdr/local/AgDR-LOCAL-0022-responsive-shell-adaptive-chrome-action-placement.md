---
id: AgDR-LOCAL-0022
timestamp: 2026-05-30T10:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-30
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/module-registry/types.ts
governs:
  - apps/web/src/components/common/mobile-layout.tsx
  - apps/web/src/components/common/mobile-bottom-bar.tsx
  - apps/web/src/components/common/mobile-sidebar-overlay.tsx
  - apps/web/src/components/common/module-toolbar.tsx
  - apps/web/src/hooks/use-module-shell.ts
---

# Responsive shell + adaptive-chrome action placement — the OLS elaboration of the mobile-first baseline

> In the context of OLS's dual Classic/IDE shell (LOCAL-0005) which must work on phone and desktop, I decided to adopt the mobile-first baseline (AgDR-0212) with a concrete OLS shape — a single 1024px split + **declarative adaptive chrome** (the LOCAL-0025 action descriptor + `ModuleAction.mobile`) the shell places per mode + viewport — accepting a fixed action contract on `ModuleDefinition`.

## Context

- The paved-road [AgDR-0212](../AgDR-0212-responsive-mobile-first-frontend-baseline.md) mandates a **mobile-first, progressively-enhanced** responsive baseline (smallest viewport first, content-based breakpoints, "actions relocate, they don't vanish"). It is the **principle**; it explicitly defers the concrete shell + breakpoints to the consumer.
- OLS has a **dual shell** ([AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md)): Classic (novice) and IDE (VS-Code-style). Both must be usable on mobile, so the responsive rules have to compose with the mode duality — verified in `docs/architecture/shell.md`.
- **The non-inferable OLS choices** (verified in code, not derivable from AgDR-0212):
  - a **single breakpoint at 1024px** decides desktop vs mobile (`use-module-shell.ts` via `window.matchMedia('(min-width: 1024px)')`); below it the IDE workbench collapses to `MobileLayout` + `MobileBottomBar` + `mobile-sidebar-overlay`; keyboard shortcuts are desktop-only (`use-keyboard-shortcuts.ts`).
  - **adaptive chrome is declarative**: a module contributes `ModuleAction[]` (`lib/module-registry/types.ts`) whose **desktop surface is derived** from the LOCAL-0025 descriptor (`category` / `priority` / `context` / `target`), **and** each action carries a `mobile: boolean` — the responsive flag this AgDR owns. The same declaration surfaces in the Module Action Band / selection bar / item menu on desktop (derivation = [LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md)) and **regroups into the module-header overflow menu on mobile** (`module-toolbar.tsx`). The module never hand-places per breakpoint — this is the AgDR-0212 "actions relocate, they don't vanish" rule made declarative. *(The earlier `placement: 'toolbar'|'menu'|'both'` field was superseded by the LOCAL-0025 descriptor; only `mobile` remains here.)*
- This is OLS-business-shell-specific (the two action types + the 1024px split + Classic/IDE duality), so it is a **LOCAL** elaboration, not a paved-road change.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Adopt AgDR-0212 + declarative adaptive chrome (`ModuleAction.placement`+`.mobile`) + single 1024px split (chosen)** | Write-once: a module declares an action once, the shell places it in Classic/IDE × desktop/mobile; consistent with LOCAL-0004 declarative-capability model; satisfies 0212's "relocate not hide" | A fixed action contract on `ModuleDefinition`; one breakpoint is coarse |
| Per-breakpoint hand-placement in each module | Total control per screen | Drifts (each module re-implements relocation); violates 0212; not write-once |
| Separate mobile-only components per module | Pixel-perfect mobile | Double the surface to maintain; the gap class this thread is closing |
| Multiple breakpoints (sm/md/lg/xl shell layouts) | Finer control | The workbench only has two meaningful states (full vs collapsed) — extra breakpoints add cost with no shell benefit |

## Decision

Adopt **AgDR-0212** for the OLS shell with this concrete shape, **because** it makes responsiveness a property the module gets for free: (1) a **single 1024px split** matches the only two meaningful workbench states (full `DesktopResizableLayout` vs collapsed `MobileLayout`); (2) **declarative adaptive chrome** — the desktop surface derived from the LOCAL-0025 descriptor + the `ModuleAction.mobile` responsive flag — lets the shell relocate actions per shell-mode + viewport from one declaration, which is exactly AgDR-0212's "actions relocate, they don't vanish" expressed as a contract rather than per-module code; (3) it composes with the dual shell (LOCAL-0005), the action-distribution model ([LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md)) and the declarative-capability model (LOCAL-0004) — chrome is declared, never hand-placed. 0 innovation tokens (mobile-first + declarative chrome are established; this just records OLS's concrete mapping).

### The contract (verified in `lib/module-registry/types.ts`)

```ts
interface ModuleAction {
  // Desktop surface DERIVED from the LOCAL-0025 descriptor:
  category?: ActionCategory;  // create | output | representation | find | selection | domain | config
  priority?: ActionPriority;  // primary (≤3, always-visible) | secondary | rare → overflow
  context?: ActionContext;    // always (Module Action Band) | selection (bar) | item (row menu)
  target?: ActionTarget;      // { kind: 'action' } | { kind: 'opens-panel'; panelId }
  mobile: boolean;            // ← the responsive flag THIS AgDR owns: available on mobile?
  // …id, labelKey, icon, action, isActive?, isDisabled?, variant?, confirm?, separator?
}
```

- **Desktop**: the surface is **derived** from the LOCAL-0025 descriptor — `context` selects band / selection-bar / item-menu; `priority` decides primary (≤3, always-visible) vs overflow `⋯` (`module-toolbar.tsx`). This AgDR does **not** hand-pick a surface; it owns the responsive relocation only.
- **Mobile (< 1024px)**: actions with `mobile: true` regroup into the **module-header overflow menu** (a `create`-category action may surface as a FAB); the workbench zones collapse to overlays + `MobileBottomBar`.

## Consequences

- The responsive behaviour is owned by the shell (`use-module-shell.ts`, `mobile-layout.tsx`, `module-toolbar.tsx`), not by each module — a new module is responsive for free once it declares its actions with the LOCAL-0025 descriptor + `mobile`.
- AgDR-0212's PR checklist (`responsive-mobile-first-baseline.md`) applies to OLS shell changes; the OLS-specific reviewer note is "actions declared with the LOCAL-0025 descriptor + `mobile`, not hand-placed per breakpoint".
- Reversible: the breakpoint is one constant; the action contract is already in `types.ts`.

## Baseline & Deviations

**Baseline:** [MDN — Responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design) (the mobile-first principle adopted via [AgDR-0212](../AgDR-0212-responsive-mobile-first-frontend-baseline.md)) — **Accessed:** 2026-05-30
**Archived:** https://web.archive.org/web/2026/https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Mobile-first / progressive enhancement — IDE shell enhances from `MobileLayout` upward at 1024px (`use-module-shell.ts`), verified
- "Actions relocate, they don't vanish" — `module-toolbar.tsx` regroups `mobile:true` actions into the module-header overflow on mobile, verified
- Declarative action contract — the responsive flag `ModuleAction.mobile` (this AgDR) composed with the LOCAL-0025 surface descriptor (`category` / `priority` / `context` / `target`) in `lib/module-registry/types.ts:197-234`, verified. *(The former `placement: 'toolbar'|'menu'|'both'` field was removed and superseded by the LOCAL-0025 descriptor — see [LOCAL-0025](AgDR-LOCAL-0025-declarative-module-action-distribution.md).)*

## Artifacts

- This AgDR (**executed**, PO-validated 2026-05-30)
- Governs the responsive shell + adaptive chrome: `mobile-layout.tsx`, `mobile-bottom-bar.tsx`, `mobile-sidebar-overlay.tsx`, `module-toolbar.tsx`, `use-module-shell.ts`
- Explainer: [`docs/architecture/shell.md`](../../architecture/shell.md) (the "Desktop vs mobile" + "Adaptive chrome" sections)
- Companion: [AgDR-0212](../AgDR-0212-responsive-mobile-first-frontend-baseline.md) (the baseline), [AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) (dual shell), [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (declarative-capability contract)

External sources:

- [MDN — Responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design) — the mobile-first principle (via AgDR-0212)
- [Tailwind CSS — Responsive design](https://tailwindcss.com/docs/responsive-design) — the mobile-first utility model (via AgDR-0042)
- [web.dev — Core Web Vitals](https://web.dev/articles/vitals) — the mobile performance baseline (via AgDR-0212)
