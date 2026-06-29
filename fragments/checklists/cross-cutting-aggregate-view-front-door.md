<!-- Source: AgDR-LOCAL-0036 -->

# Cross-cutting aggregate-view front-door — conformance checklist (AgDR-LOCAL-0036)

Tier-3 manual-review checklist. Applies to the PR that wires a visible front-door for the cross-cutting / shared-service **aggregate "all my X" views** (today: signets, annotations, archive, files). Confirm the front-door is visible, role-resolved, importance-placed, and cross-mode — without re-entering the product hub, the product nav, or a mode-specific rail.

## Defined by rule, not a list

- [ ] The set is derived: **every `kind:'cross-cutting'` / `kind:'shared-service'` surface exposing an aggregate view** — resolved from the registry (`kind !== 'product'`), never a hardcoded list of module ids.
- [ ] A surface is reached **by role** (`registry` filtered), never by a string-literal `getById('signets')` (LOCAL-0004 / LOCAL-0030 guardrail).

## Importance placement (NN/g progressive disclosure)

- [ ] A **received-feed** surface (needs a badge / at-a-glance count) gets a **direct top-right affordance** (the notifications bell pattern).
- [ ] A **no-feed** surface (signets/annotations/archive/files) lives in the **top-right "Utilities" sub-menu** — a low-emphasis button, **not** a fourth always-on cluster icon.
- [ ] Each LOCAL-0008 overlay dialog (add-to-signet / annotate / favourite / archive) carries a **"See all my X →"** footer reusing `SystemFeedFlyout`'s `seeAllRoute` / `seeAllLabel`.
- [ ] **Mobile:** the surfaces sit under the bottom-bar **"More"** overflow, never as a primary tab (the bar keeps its ≤5 product destinations).

## Cross-mode, never mode-specific or product nav

- [ ] The **primary** home is the cross-mode top-right utility area (present in both Classic and IDE) — **not** the IDE menu-bar, **not** the IDE Activity Bar, **not** the Classic product sidebar (all mode-specific and/or product nav; AgDR-0224 §3 "never a mode-specific rail").
- [ ] **Never** a product-hub card / product-nav entry (`useHubModules` stays `kind === 'product'`; LOCAL-0031 §5).
- [ ] Any secondary (an IDE Activity-Bar "Utilities" panel as a History sibling, a separated home strip) is **additive** and clearly **not** mixed with the product grid.

## Consistency

- [ ] Label is **"Utilities"** everywhere (the Ctrl+K group label), never "Library"; the term "utility cluster" stays reserved for bell · Manage · avatar.
- [ ] **Terminology is consistent** across the entry, the overlay action, and the page title (one label per surface — never "signet" here and "bookmark" there).
- [ ] No new write-model / route — the aggregate pages already exist; this PR adds only front-doors.
