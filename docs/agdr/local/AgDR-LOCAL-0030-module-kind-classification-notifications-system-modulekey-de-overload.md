---
id: AgDR-LOCAL-0030
timestamp: 2026-06-05T15:27:50Z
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
    config: apps/web/src/lib/module-registry/types.ts
governs:
  - apps/web/src/lib/module-registry/types.ts
  - apps/web/src/features/*/definition.ts
  - apps/api/src/modules/module-access/module-catalogue.ts
---

# OLS module-kind classification — `ModuleDefinition.kind` + notifications product→system migration + `moduleKey` de-overload (applies AgDR-0224)

> In the context of OLS applying the AgDR-0224 KIND taxonomy, facing 36 surfaces flattened into "modules" with no `kind` axis, I decided to add `kind` to `ModuleDefinition`, classify every surface, migrate notifications product→system, and de-overload `moduleKey`, accepting one contract field plus a bounded migration.

## Context

- [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) defines the paved-road KIND taxonomy (PRODUCT / SYSTEM-SHELL / CROSS-CUTTING / SHARED-SERVICE, by the Fowler-CQRS deletion test) and the per-kind treatment pattern. This AgDR is the OLS-specific application: which surface is which kind, plus the concrete migrations the gap exposes.
- OLS today has no `kind` axis ([`types.ts`](../../../apps/web/src/lib/module-registry/types.ts) carries only `platform: 'atlas'|'lab'|'system'` + a 7-value `category`). All 36 registered modules flatten into one `platform:'lab'` product surface. The downstream symptoms (from the coherence map): notifications ships as a gated Lab product; `category:'systeme'` is inverted (it tags the 4 non-system surfaces); the shell hardcodes `getById('notifications')` 3×; and `moduleKey` is overloaded across four concerns.
- The classification is determined by the deletion test on the actual code, not by preference: a surface that owns a domain write-model is PRODUCT; one that only aggregates/reflects others is SYSTEM-SHELL; one that overlays others' entities is CROSS-CUTTING ([LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)); one consumed via an SPI is SHARED-SERVICE ([LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) FileStorageSPI).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Add a dedicated `kind` field + classify all surfaces + migrate notifications→system + de-overload `moduleKey` (chosen)** | Encodes the AgDR-0224 axis as data; `platform` answers which-hub, `kind` answers what-it-is, layout answers content-shape — three orthogonal axes; resolves mis-gating, the inverted label, the hardcoded ids and the overload at the root; bounded migration (one field + reclassification, no registry rewrite) | One contract field; a per-surface classification pass; the notifications route + chrome must be re-wired |
| B — Reuse the dead `platform:'system'` value to mean "system kind" | No new field | Conflates which-hub with what-it-is (AgDR-0224 Option C); a `system` platform is not a hub; leaves cross-cutting / shared-service unrepresentable |
| C — Keep `category:'systeme'` as the kind signal | No new field | It is already the inverted label (tags annotations/signets/archive/file-storage, not the system surfaces); a display-grouping enum cannot carry the kind axis |

## Decision

Chosen: **Option A**, because AgDR-0224 mandates `kind` as a first-class axis orthogonal to platform and layout, and OLS must represent it as data to treat each surface correctly.

### 1. `kind` on `ModuleDefinition`

Add `kind: 'product' | 'system' | 'cross-cutting' | 'shared-service'` (primary kind) plus boolean **capability flags** for dual roles (`providesNotifications`, `providesFileBucket`) — per AgDR-0224 (primary kind + flags, so gating/UI logic stays single-valued while the SPI role is still expressible). Orthogonal to `platform` and to the layout choice.

### 2. Classification of OLS surfaces

| Kind | Surfaces |
|---|---|
| **product** (~31) | bacteriology, mycology, virology, phylogeny · chat, video-call, mail, support, quickshare · inventory, equipment, storage-location, cell-count, cell-culture, microplate · notebook, notes, references, biotools, buffer-calc, biblio-watch · calendar, meeting, reservation, budget, organization, project, supplier, contact · sop, validation, oos-alert |
| **system** | notifications · (already non-modules: settings, profile, history/activity, auth, command-palette, search, the Atlas/Lab/Home hub pages) |
| **cross-cutting** | annotation, signet, favorites, collection, archive (the 5 [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) overlays) |
| **shared-service** | file-storage · (dual role: chat + video-call are `product` **and** `providesNotifications`) |

### 3. notifications product→system migration

- `kind:'system'`; removed from the gated hub product surface and from the tier catalogue.
- `collection` (table/cards) → the **FEED** layout (the SYSTEM aggregator-stream view in the open catalogue — [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) §10); it keeps an **un-gated FEED index** reachable from the utility area, not a `/lab/...` product route. The FEED is **interactive** (its own stream actions — sort / mark-read / dismiss / clear), not read-only.
- The shell reaches it via **`registry.getNotificationProvider()`** (a role accessor resolving the surface that declares the notification-feed capability, the explicit-default pattern of AgDR-0224), replacing the 3 hardcoded `getById('notifications')` call-sites (status-bar, mobile-bottom-bar, classic-sidebar). An ESLint `no-restricted-syntax` rule bans string-literal `getById('<literal>')` / `getRoutePath('<literal>')` in `components/common/**` — the "core never names a module" guardrail ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) made mechanical.

### 4. `moduleKey` de-overload

`moduleKey` stops carrying four concerns at once:
- **registry↔backend correlation** — stays `moduleKey`.
- **access-tier gating** — the catalogue keysets ([`module-catalogue.ts`](../../../apps/api/src/modules/module-access/module-catalogue.ts)) list **only `kind:'product'` keys**; notification / history / favorites / signet / annotation / archive / collection / file-storage are removed.
- **AI-egress allow-list** ([LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md) `ALL_MODULE_KEYS`) — derived from the product catalogue (or its own constant), so un-gating a surface never silently shrinks the egress allow-list.
- **`entityType` morph-map vocabulary** ([LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)) — a separate identifier list, already distinct from gating.

### 5. Cleanup

- Delete the inverted `category:'systeme'` grouping; its 4 surfaces take their real `kind` (annotation/signet/archive → cross-cutting; file-storage → shared-service). `category` remains a pure UI display bucket.
- Delete the dead `platform:'system'` value (unused; system surfaces are non-modules or `kind:'system'`, neither needs a `system` platform).

## Consequences

- New `kind` field + capability flags on `ModuleDefinition`; the registry exposes `getNotificationProvider()` (and stays the only place a surface is named). Bounded migration — no registry rewrite.
- Gating catalogue shrinks to products only; `ALL_MODULE_KEYS` (egress) is split into its own derivation; `entityType` stays separate.
- notifications becomes a FEED in the utility area, un-gated; the 3 hardcoded ids are gone and lint-guarded.
- `category:'systeme'` + `platform:'system'` deleted.
- **Implementation is a separate step** (this AgDR is the decision): the `kind` field + classification, the notifications migration, the FEED layout, the catalogue/egress split, and the lint rule are wired in code afterwards, verified by typecheck/lint + `/browser-test` for the UI move. The shell-region re-consistency edits (LOCAL-0024/0022/0007/0027 + `docs/architecture`) are a companion rewrite-in-place sweep.

## Baseline & Deviations

**Baseline:** [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html) — **Accessed:** 2026-06-05
**Archived:** https://web.archive.org/web/20260605000000/https://martinfowler.com/bliki/CQRS.html
**SourceTier:** independent-press
**Alignment:** Full

**Verified aspects:**

- PRODUCT = owns a domain write-model: chat owns conversations, inventory owns items, support owns tickets — each survives the deletion test, matching Fowler's owns-domain write side.
- SYSTEM = aggregates/projects: notifications owns no domain — it aggregates every module's events via the `notificationProvider` SPI; history projects the command log — Fowler's separate read model.
- CROSS-CUTTING = overlay: annotation/signet/favorites reference other modules' entities via opaque `(entityType, entityId)`, owning no entity — a projection keyed on others' aggregates.

No deviation from the CQRS criterion; the only OLS-specific content is the concrete 36-surface mapping plus the Munin/Hugin platform and tier-catalogue specifics, which are LOCAL by construction (per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md)).

## Artifacts

- This AgDR
- [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) — paved-road KIND taxonomy this AgDR applies
- [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html) — independent-press SourceTier — the deletion-test classification criterion
- [VS Code — Contribution Points](https://code.visualstudio.com/api/references/contribution-points) — vendor-docs SourceTier — notifications = core, not a contributed module (notifications→system)
- [Nielsen Norman Group — Utility Navigation](https://www.nngroup.com/articles/utility-navigation/) — independent-press SourceTier — system/utility surfaces live in a separate utility area, not primary nav
- Related LOCALs: [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (registry / ModuleDefinition), [LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) (gating), [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (cross-cutting), [LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md) (notification provider), [LOCAL-0029](AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md) (egress allow-list), [AgDR-0203](../AgDR-0203-lucide-react-plus-custom-svg-dual-channel-icon-system.md) (icon channel), [AgDR-0207](../AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (view catalogue — defines the FEED view, §10)