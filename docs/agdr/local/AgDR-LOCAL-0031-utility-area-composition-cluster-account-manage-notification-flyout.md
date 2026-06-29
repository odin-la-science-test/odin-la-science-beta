---
id: AgDR-LOCAL-0031
timestamp: 2026-06-05T22:10:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-06-05
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/components/common/utility-cluster.tsx
governs:
  - apps/web/src/components/common/utility-cluster.tsx
  - apps/web/src/components/common/user-menu.tsx
  - apps/web/src/components/common/manage-menu.tsx
  - apps/web/src/components/common/activity-bar/activity-bar.tsx
  - apps/web/src/lib/module-registry/registry.ts
---

# Utility-area composition — consolidated top-right cluster (notification flyout · Manage gear · identity avatar); history and passive status placed by source, not in the cluster

> In the context of OLS's utility cluster, facing an over-stuffed avatar and a redirecting bell, I decided a consolidated top-right cluster (notification flyout, Manage gear, avatar), with passive status in the status bar and history kept an IDE view.

## Context

- AgDR-0224 + LOCAL-0024 decided **where** the utility cluster lives (top-right of the header, both modes, never a mode-specific rail). They did **not** decide its **internal composition** — which utilities are cluster members, what the avatar dropdown holds, and how each opens. That gap produced concrete defects (PO review): the avatar dropdown was over-stuffed (profile + settings + theme + language + profiles + logout), **Settings was duplicated** (a cluster gear **and** an avatar item **and** the IDE Activity Bar's `SettingsQuickMenu`), the bell **hard-redirected** to a page instead of opening a notification centre, and SYSTEM surfaces leaked into the product nav + breadcrumb because `getByCategory` had no `kind` filter.
- The composition is **source-led, not OLS-led**. VS Code splits its utility cluster into an **Accounts** menu (identity: sign in/out, sync) and a **Manage** gear menu (app config: Settings, Themes, Profiles, Keyboard Shortcuts) — two distinct affordances, never merged; NN/g utility navigation puts a **secondary, compact** toolset top-right, the avatar dropdown holding only the **account-context subset**; NN/g notification UX = a **badge** on a bell opening a **dropdown of recent items + "see all"**.
- **History is NOT a utility-cluster member** (the correction this rewrite makes). NN/g's utility-navigation item set is account/login, search, locale, share, subscribe, cart, print and notification-class conveniences — **undo / history / activity-log is not in it**; utility navigation reaches ancillary account/site functions, not an app's own state timeline. VS Code renders history (**Timeline**) as a **Side Bar view**, not a top-right item, and exposes undo/redo as **Ctrl+Z/Y** (Edit menu), not a header control. By NN/g **progressive disclosure**, a full state-history browser (recent list + jump-to-arbitrary-state) is an advanced capability to **defer to the expert (IDE) tier**, while plain undo/redo is the frequently-needed core that stays universal.
- **Passive status (online/offline-sync) belongs in the status bar**, not the interactive cluster — it is glanceable info, not an action. Detail in [LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) §101: the status bar gains a **minimal conditional Classic rendering** so the essential offline/pending indicator is visible in both modes without forcing the full power-user bar onto the simple tier.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Consolidated cluster of INTERACTIVE utilities (notification flyout · Manage gear · identity avatar); passive status → status bar; history kept an IDE view + universal undo/redo (chosen)** | Source-grounded (VS Code Accounts-vs-Manage split + Timeline-as-Side-Bar-view; NN/g utility-nav item set + bell-dropdown + progressive disclosure); de-duplicates Settings; bell becomes a notification centre; the avatar stays short; each surface in its sourced shape and tier | Splits the old UserMenu into two menus; the status bar gains a Classic rendering |
| B — History (and online) as cluster icons too, one generic multi-feed flyout | Symmetric "everything in the cluster"; DRY-looking | History is **not** a utility-nav item (category error) and its browser is power-user (progressive-disclosure violation); online is passive info, not an interactive utility; over-generalises ONE real feed (notifications) into a multi-feed abstraction with no second member (YAGNI) |
| C — Keep Settings/account/notifications on the IDE Activity Bar (VS Code-literal bottom placement) | Closest to raw VS Code | Violates AgDR-0224: the Activity Bar is an IDE-only rail; a cross-mode utility cannot live there (no Classic equivalent) |

## Decision

Chosen: **Option A** — the cluster holds only the **interactive cross-mode utilities**; passive status and the history browser are placed where their source dictates, **because** each element's home is then fixed by a reliable source (NN/g utility-nav item set, VS Code Accounts/Manage + Timeline, NN/g progressive disclosure) rather than by surface symmetry, and that corrects the review defects at the root instead of relocating them.

### 1. The cluster (interactive utilities, top-right, identical in both modes)

**🔔 notifications · ⚙ Manage gear · avatar.** Bell and gear are **secondary, de-emphasised icon buttons** (NN/g); the avatar is the only identity element, **sized to match** the icon buttons (`h-6`, not `h-8`).

- **Notifications** is the one **received feed** that fits the utility cluster — a bell + badge + dropdown of recent + "see all" is canonical NN/g notification UX.
- **Online/offline-sync** is **passive status → the status bar**, not a cluster icon (it is info, not an action; see [LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md)).
- **History is not here** — see §3.

### 2. Two menus, split by the VS Code Account-vs-Manage line

- **Avatar → Account menu = identity only**: the name/role label, an **Account** entry (the personal-info page), and an explicit Logout (destructive). Nothing else. The identity destination is **labelled "Account" (FR "Compte"), not "Profile"** — VS Code names its identity menu **Accounts** precisely so it never collides with the Manage gear's **Profiles** (workspace-config sets); OLS adopts the same word so the avatar's "Account" cannot be misread as the gear's "Workspace Profiles". Only the **user-facing label** changes — the route, feature folder and i18n key stay internally `profile` (internal name ≠ display label).
- **⚙ gear → Manage menu = app config**: Settings, Theme, Language, **Workspace Profiles** (always qualified "Workspace" — the plural config sets, distinct from the singular Account). VS Code's Manage gear hosts exactly these. Settings is **removed** from the avatar dropdown **and** from the IDE Activity Bar — the gear is its single canonical home.

### 3. History: universal undo/redo + an IDE-tier browser, NOT a cluster feed

History is a **command-log editing affordance** ([AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md)), not a received feed, so it is **not** a utility-cluster member:

- **undo/redo** (Ctrl+Z / Ctrl+Y) = the **frequently-needed core** → universal, **both modes** (keybindings + Edit affordances). Nielsen heuristic #3 (user control & freedom).
- **the history browser** (recent command-log list + multi-step jump) = an **advanced** capability → the **expert (IDE) tier**: the AgDR-0197 **History Panel** (the IDE Activity Bar panel / a Side Bar Timeline view), exactly as VS Code renders Timeline. In **Classic** (the simple tier) the browser is **not present** — Classic gets **undo/redo only** (Ctrl+Z/Y), not the history browser (NN/g progressive disclosure).

So history **stays an IDE view** (it is **not** removed from the rail), and only **notifications** is reached from the cluster.

### 4. Notification flyout — recent items + "See all"

The notification bell opens a **flyout** (a notification centre), not a hard redirect: recent notifications + in-place actions (mark-read / dismiss) and a **"See all"** footer routing to the notifications FEED page **by role accessor** (`registry.getNotificationRoutePath()`) — never a literal module id or hardcoded route. The component (`SystemFeedFlyout`) is generic and reusable, but there is currently **one** cluster feed (notifications); it is resolved by role (`registry.getNotificationProvider()`), never `getById('notifications')`.

### 5. SYSTEM surfaces out of the product nav

`registry.getByCategory` / `getCategories` (and any nav/breadcrumb consumer) skip `kind !== 'product'` **before** the `?? 'other'` fallback. Notifications (and any future system/cross-cutting surface) no longer leak into the Hugin nav group or breadcrumb. Its `accentColor` drops the Hugin brand for a **neutral/theme** token (AgDR-0224: SYSTEM = no brand). Where the cross-cutting / shared-service **aggregate** views (signets, annotations, archive, files) get their *visible* front-door — out of both the cluster and the product nav — is decided in [AgDR-LOCAL-0036](AgDR-LOCAL-0036-cross-cutting-aggregate-view-front-door.md) (importance-placed: feeds direct like notifications, the rest a top-right "Utilities" sub-menu + overlay "See all").

### 6. Genericity (DRY · no hardcode) — binding for the implementation

- **Reached by role, never named.** The notification flyout's provider + route come from the registry by **role/capability** (`getNotificationProvider()` / `getNotificationRoutePath()`), never a string-literal `getById('notifications')` / `getRoutePath(...)` in the cluster — the ESLint "core never names a module" rule ([LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)) covers it.
- **No premature multi-feed abstraction.** With a single cluster feed (notifications), the per-role accessor is sufficient; a generic `getSystemFeeds()` iteration is **not** introduced (YAGNI) — history is not a cluster feed, so there is no second member to iterate. If a genuine second received-feed surface ever appears, generalise then.
- **Two menus, not duplicated affordances.** Settings has exactly one home (the gear); the avatar and the gear share no item (the de-duplication is the whole point).

## Consequences

- `user-menu.tsx` splits: the avatar dropdown keeps **identity only** (Account + Logout); Settings/Theme/Language/Profiles move to the gear `manage-menu.tsx`; the avatar trigger shrinks to `h-6`.
- The cluster bell opens the notification flyout (stops redirecting); notifications' `activityPanel` is **removed from the rail** (it is reached from the cluster bell).
- **History stays on the IDE rail** (the AgDR-0197 History Panel / Timeline view) — only `settings` and `notifications` leave the rail; `history` does **not**. In Classic, only **undo/redo (Ctrl+Z/Y)** is available — the history browser is IDE-only.
- Online/offline-sync moves from the header cluster to the **status bar** (per [LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md)); the status bar gains a minimal conditional Classic rendering.
- `registry.getByCategory`/`getCategories` become `kind`-aware (products only); notifications' `accentColor` → neutral.
- **Implementation is a separate step.** It composes with [LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) (neutral colour + kind-aware nav), [LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md) (the notification flyout), [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md) (history kept an IDE view) and [LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) (the cluster + status-bar rows).

## Baseline & Deviations

**Baseline:** [VS Code — Custom Layout (Account + Manage buttons)](https://code.visualstudio.com/docs/configure/custom-layout) — **Accessed:** 2026-06-05
**Archived:** https://web.archive.org/web/20260605000000/https://code.visualstudio.com/docs/configure/custom-layout
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects** (the composition follows the source verbatim):

- **Accounts-vs-Manage split** — the avatar Account menu (identity) is kept distinct from the gear Manage menu (Settings/Themes/Profiles), exactly as VS Code separates its Accounts and Manage menus.
- **History as a Side Bar view, not a flyout** — the history browser stays an IDE view (AgDR-0197 History Panel / Timeline), matching VS Code's Timeline-in-the-Explorer; undo/redo stays a Ctrl+Z/Y editor affordance, not a header control.
- **Notification UX** — a bell with a badge opens a dropdown of recent items + "See all", per NN/g notification guidance.
- **History excluded from the cluster** — NN/g's utility-navigation item set does not contain undo/history, so history is not modelled as a utility-cluster member (category fidelity).

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Cluster home | VS Code: Accounts + Manage sit at the Activity Bar bottom (bottom-left) | Top-right header in **both** modes, always | OLS has a Classic mode with **no** Activity Bar; a cross-mode utility cannot live on a mode-specific rail (AgDR-0224 §63); NN/g utility navigation puts this toolset top-right |
| Passive-status home in Classic | VS Code: status lives in the Status Bar, which is a desktop-IDE-only strip | Status Bar in **both** modes — full in IDE, **minimal conditional** in Classic (shows only offline/pending) | Visibility of system status (Nielsen #1) is essential in both modes, but the full power-user bar is not — a conditional strip discloses the essential without the complexity (progressive disclosure) |

## Artifacts

- This AgDR
- [VS Code — Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout) — vendor-docs SourceTier — Account + Manage are two distinct affordances
- [VS Code — Settings Sync](https://code.visualstudio.com/docs/configure/settings-sync) — vendor-docs SourceTier — the **Accounts** menu = identity (sign in/out + sync), distinct from Manage; both sit at the **bottom of the Activity Bar**
- [VS Code — User Interface](https://code.visualstudio.com/docs/getstarted/userinterface) — vendor-docs SourceTier — the **Timeline** (history) is *"accessible at the bottom of the File Explorer"* — a Side Bar view, not a top-right item
- [NN/g — Utility Navigation](https://www.nngroup.com/articles/utility-navigation/) — independent-press SourceTier — secondary compact top-right toolset; its item set (account/login, search, locale, share, cart…) does **not** include undo/history
- [NN/g — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) — independent-press SourceTier — disclose frequently-needed actions up front; defer specialised features (the full history browser) to a secondary/expert path
- [NN/g — Visibility of System Status](https://www.nngroup.com/articles/visibility-system-status/) — independent-press SourceTier — communicate material state changes (offline/unsynced); surface the exceptional selectively rather than redundant "all fine" status
- Related: [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md), [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md), [AgDR-LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md), [AgDR-LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md), [AgDR-0197](../AgDR-0197-undo-redo-and-history-command-log-capability.md)