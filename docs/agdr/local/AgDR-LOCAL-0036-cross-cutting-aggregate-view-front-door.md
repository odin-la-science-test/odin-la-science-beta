---
id: AgDR-LOCAL-0036
timestamp: 2026-06-09T21:04:24Z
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
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/cross-cutting-aggregate-view-front-door.md
---

# Visible front-door for cross-cutting / shared-service aggregate views — by importance, in the cross-mode utility area

> In the context of OLS's utility area (LOCAL-0031), where AgDR-0224 §3 requires a reachable aggregate view for cross-cutting surfaces yet signets/annotations/archive/files have none visible (#168), I decided their front-door follows importance — feeds get a direct top-right affordance (notifications), the rest a "Utilities" sub-menu + a "See all" from each overlay — never a mode-specific rail nor the product hub.

## Context

This is **not** generalizable to the paved road: the *general* rule already exists — [AgDR-0224 §3](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) mandates that a cross-cutting surface get "a per-entity action bar **plus** a dedicated aggregate view", placed in "the **utility area** (NN/g: a separate, always-visible global cluster, canonically top-right) … **never a mode-specific rail**". What is **OLS-local** is *which OLS region* realises that, given OLS's specific shell: the dual **Classic vs IDE** modes, the [LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) top-right cluster (notifications · Manage · avatar), the [LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) regions, and the `mobile-bottom-bar`.

**The set (defined by rule, not a hardcoded list).** The concerned surfaces are **every `kind:'cross-cutting'` or `kind:'shared-service'` surface that exposes an aggregate view**. Today (verified against the registry) that is exactly four — `signets`, `annotations`, `archive` (cross-cutting) + `file-storage` (shared-service) — plus `notifications` (`kind:'system'`), which **already has its door** (the cluster bell). The [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) overlay family may grow (favorites / collections / activity have **no** aggregate page today; if one gains a page it joins **by rule**, no edit here). Note `file-storage` is a shared-service *tool*, slightly apart from the entity-overlay aggregates — but it is reached the same way.

**The gap (#168).** These pages are correctly **out of the product hub** (`useHubModules` filters `kind === 'product'`; LOCAL-0031 §5) and **out of the cluster's 3 reserved items** (notifications · Manage · avatar). After [#163] they show under the Ctrl+K **Utilities** group — a keyboard path — but [NN/g](https://www.nngroup.com/articles/hamburger-menus/) shows keyboard-only / hidden nav ≈ halves discoverability, so a **visible** affordance is still missing.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **A — Importance rule in the cross-mode top-right utility area + "See all" from overlays (chosen)** | One generic rule (feed → direct, else → sub-menu) instead of a per-surface matrix; top-right is the sourced utility-area home, present + identical in both desktop modes (cross-mode); reuses `SystemFeedFlyout` + the cluster; honours AgDR-0224 §3 ("utility area", "never a mode-specific rail") | One sub-menu affordance to add; on mobile the front-door is the already-visible Search → "Utilities" group (#163), not a new bar slot |
| B — Product-hub cards | Maximally visible | Violates AgDR-0224 §3 / LOCAL-0031 §5 — presents cross-cutting as products (the inconsistency [#163] fixed) |
| C — A direct cluster icon per surface | Visible | Over-fills the cluster (LOCAL-0031 §1 reserves it for the **one** received feed + Manage + avatar); these surfaces are not feeds (no badge), so progressive disclosure says sub-menu, not a top-level icon |
| D — A mode-specific rail as the primary (IDE menu-bar / IDE Activity Bar / Classic product sidebar) | Each is locally convenient | Each exists in **one** mode only and/or is the product nav — AgDR-0224 §3 forbids a mode-specific rail for a cross-mode utility, and LOCAL-0031 §5 forbids mixing into the product nav |

## Decision

Chosen: **Option A** — **because** the front-door must be *visible* (AgDR-0224 §3), *cross-mode* (signets exist in every mode), and *out of both the product hub and the product nav* (LOCAL-0031 §5) — and the **only** region satisfying all three is the **top-right utility area**, which AgDR-0224 §3 names as the canonical home and which LOCAL-0031 §1 keeps **identical in both desktop modes**. Placement then follows **importance** (NN/g progressive disclosure — the same rule LOCAL-0031 already applies: notifications is a direct bell, settings live inside the Manage sub-menu):

- **Important / received-feed / needs a badge → a direct top-right affordance** (today: `notifications`, the bell + `SystemFeedFlyout`).
- **Occasional / no feed → a top-right "Utilities" sub-menu** (a low-emphasis button beside the cluster, opening a plain list: Signets · Annotations · Archive · Files) — *not* a fourth always-on icon.
- **Mobile → the already-visible Search → "Utilities" group** ([#163]), _not_ a dedicated bottom-bar slot. OLS's `mobile-bottom-bar` carries **no product destinations** (Home · Notifs · Search · Tabs · Account = system chrome), so NN/g's "tab-bar of products + _More_ overflow" shape does not apply here: a utility slot in that bar would over-promote a low-emphasis surface — its sibling Manage/settings gets no bar slot either. The hidden-nav discoverability penalty is largely moot on mobile, where **Search is a visible tap target** and the palette opens onto a labelled "Utilities" group, so the visible affordance already exists.
- **Every overlay → a "See all my {X} →" footer** on the LOCAL-0008 dialogs (add-to-signet / annotate / favourite / archive), reusing `SystemFeedFlyout`'s `seeAllRoute` — the notifications precedent.

**Label:** **"Utilities"** everywhere (consistent with the Ctrl+K group shipped in [#163]) — not "Library". The term **"utility cluster"** is reserved for the bell · Manage · avatar trio (LOCAL-0031), so the sub-menu is labelled *Utilities*, not *cluster*.

**Explicitly NOT used (grounded):**
- ❌ **The product hub / product-nav cards** — AgDR-0224 §3 + LOCAL-0031 §5 (non-products never presented as products).
- ❌ **The IDE menu-bar** (top-left) — it exists only in IDE mode (LOCAL-0024) and hosts *commands*, not view nav → mode-specific, disqualified as primary.
- ❌ **The Classic left sidebar** — it is the *product navigation* and is Classic-only → mixing utilities there re-creates the [#163] inconsistency.

**Acceptable but optional secondaries** (additive, deferred, never the primary): a "Utilities" panel in the **IDE Activity Bar** (a mono-glyph workbench sibling of the History panel, LOCAL-0031 §3) and a **separated "Utilities" strip on the home** (visually distinct from the product grid, never a product card). Resolved **by role** (`registry` filtered on `kind !== 'product'`), never a hardcoded id (LOCAL-0030 guardrail), with **consistent terminology** across every entry.

## Consequences

- **New (OLS):** one top-right "Utilities" sub-menu + a `seeAllRoute` footer on the LOCAL-0008 overlay dialogs. On mobile, **no new affordance** — the front-door is the existing, visible Search → "Utilities" group (#163). **No new write-model, no new route** — the aggregate pages already exist (`/lab/signets`, `/lab/annotations`, `/lab/archive`, `/lab/files`); this adds only *front-doors*.
- **Reuses:** the top-right cluster region (LOCAL-0031), `SystemFeedFlyout`, and the command-palette "Utilities" group (#163) — no new shell primitive; the menu-bar, the Classic product sidebar, and the **mobile bottom bar** are **untouched**.
- **Wiring deferred to issue #168**; this AgDR is the decision + a tier-3 review checklist. The importance rule (not a frozen matrix) is the acceptance contract.
- **Reversible / additive:** front-doors are additive; the URL + Ctrl+K paths stay.
- **PO-validated** (2026-06-10): importance rule + desktop "Utilities" sub-menu (#174) + overlay "see all" footers (#176) shipped; the **mobile** front-door is the visible Search → "Utilities" group (#163) — a dedicated bottom-bar slot was built then **reverted** as disproportionate (the bar carries no products).

## Baseline & Deviations

**Baseline:** [NN/g — Utility Navigation](https://www.nngroup.com/articles/utility-navigation/) (secondary tools get a separate, less-prominent placement, canonically top-right; progressive disclosure — important stays visible, the rest is disclosed in a menu) — **Accessed:** 2026-06-09
**Archived:** https://web.archive.org/web/20260609000000/https://www.nngroup.com/articles/utility-navigation/
**SourceTier:** independent-press
**Alignment:** Full

**Verified aspects:**

- Utility / secondary tools sit in a separate, less-prominent placement, **canonically top-right** — adopted as the cross-mode primary (the LOCAL-0031 cluster region).
- **Progressive disclosure**: high-frequency / feed surfaces stay directly visible, occasional ones are disclosed inside a menu — adopted as the importance rule (notifications direct; signets/annotations/archive/files in the "Utilities" sub-menu).
- NN/g's mobile "tab-bar ≤5 + overflow" ([NN/g — mobile nav](https://www.nngroup.com/articles/mobile-navigation-patterns/)) presupposes a bar of **product destinations**; OLS's bottom bar is non-product system chrome, so utility nav is **not** given a bar slot. The mobile front-door is instead the **visible Search** affordance — the palette's labelled "Utilities" group (#163) — which keeps a low-emphasis surface off a primary slot while staying discoverable (Search is a visible tap target, unlike desktop Ctrl+K).

**Deviations:**

| Aspect | Baseline | Our choice | Rationale |
|--------|----------|------------|-----------|
| Realising region (desktop) | NN/g: a generic top-right cluster | OLS's specific LOCAL-0031 cluster | OLS already operates this region cross-mode; no new primitive |
| Realising region (mobile) | NN/g: utility nav in the bottom tab-bar "More" overflow | The command-palette "Utilities" group (#163), reached via the **visible Search** button — no bottom-bar slot | NN/g's pattern assumes a bar of *products*; OLS's bottom bar is non-product system chrome, so a utility slot would over-promote a low-emphasis surface (its sibling Manage/settings has no slot either). Search is a visible tap target, so discoverability holds |

## Artifacts

- This AgDR-LOCAL (executed — desktop "Utilities" sub-menu #174, overlay "see all" footers #176; mobile = the command-palette "Utilities" group #163)
- [NN/g — Utility Navigation](https://www.nngroup.com/articles/utility-navigation/) — independent-press — utility tools sit top-right, secondary, importance-disclosed (the core rule)
- [NN/g — Basic Patterns for Mobile Navigation](https://www.nngroup.com/articles/mobile-navigation-patterns/) — independent-press — tab-bar ≤5 + overflow assumes a _product_ bar; OLS's bottom bar is non-product, so secondary tools defer to the visible Search rather than a slot
- [NN/g — Hamburger Menus and Hidden Navigation Hurt UX Metrics](https://www.nngroup.com/articles/hamburger-menus/) — independent-press — hidden/keyboard-only nav ≈ halves discoverability (why a visible front-door is required)
- [VS Code — User Interface](https://code.visualstudio.com/docs/getstarted/userinterface) — vendor-docs — the Activity Bar hosts workbench tools (Explorer, History) → the optional IDE-secondary "Utilities" panel is a History sibling
- [Apple HIG — Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) — vendor-docs — the "More" overflow for secondary mobile destinations (considered; **not adopted** — OLS's bottom bar carries no product destinations)
- Internal: [AgDR-0224 §3](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) (utility-area + "never a mode-specific rail" — applied), [AgDR-LOCAL-0031](AgDR-LOCAL-0031-utility-area-composition-cluster-account-manage-notification-flyout.md) (the cluster this extends), [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (the overlay family), [AgDR-LOCAL-0024](AgDR-LOCAL-0024-shell-canonical-regions-parameterized-vocabulary.md) (region vocabulary), [AgDR-LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) (role-accessor)