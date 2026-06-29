---
id: AgDR-0232
timestamp: 2026-06-11T00:00:00Z
agent: claude-code
model: claude-fable-5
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
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-entity-link-morph-membership.sh
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/generic-entity-link-edge-overlay-and-graph-canvas-view.md
---

# Generic `EntityLink` directed-edge overlay (the binary generalization of the unary entity reference) + a graph/canvas collection view registered in the open view-type catalogue, with a mandatory accessible Table fallback

> In the context of overlays keying one entity by `(entityType, entityId)`, facing the need to relate two arbitrary entities and visualise the result, I decided a polymorphic FK-free `EntityLink` edge keyed on the registry morph slug at both endpoints plus a graph view in the open catalogue, accepting app-side integrity for zero schema change per module.

## Context

- [AgDR-0231](AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md) and its consumer application establish the **unary** overlay reference: a single `(entityType, entityId)` pair keying annotation / bookmark / favorite / archive / audit onto **one** entity, where `entityType` is the registry-derived morph-map slug (Laravel `enforceMorphMap` / Rails polymorphic discriminator), never a free string. The cross-cutting overlay family ([AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) cross-cutting KIND) currently has 6 members, all unary.
- A recurring product need is **relating two arbitrary entities** — "this strain is derived from that strain", "this experiment cites that reference", "this task blocks that task" — i.e. a **directed edge** between two entities that may live in **different** modules. This is the **binary** generalization of the unary reference: `(sourceType, sourceId) → (targetType, targetId)`. No paved-road decision covers it; modelling it per relation would re-introduce the per-module schema coupling the overlay family exists to avoid.
- Relating entities is only half the need: users want to **see** the resulting relationship structure as a node-edge **graph / canvas**, and to lay nodes out freely. [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) already defines an **open `viewType → renderer` registry** (string-keyed, headless, Zustand-persisted) explicitly designed for consumers to register module-specific custom views without modifying the dispatcher — a graph/canvas view is exactly such a registered entry, not a new mechanism.
- The hard sub-problem is modelling a relation whose two endpoints are each **polymorphic across all modules**. [Bill Karwin, *SQL Antipatterns* ch.7 "Polymorphic Associations"](https://www.oreilly.com/library/view/sql-antipatterns/9781680500073/f_0043.html) <!-- # agdr-skip-url-check --> names the FK-free polymorphic column pair an *antipattern* precisely because the database cannot enforce referential integrity across a heterogeneous target set, and recommends a common super-table instead. The decision below adopts the antipattern **deliberately and bounded** for the open cross-type case, with the integrity obligation moved app-side and a documented two-way-door migration to Karwin's super-table.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Polymorphic FK-free `EntityLink(sourceType, sourceId, targetType, targetId, linkType, …)` overlay, both endpoints keyed on the registry morph slug, guarded by a build-time membership fitness function + runtime allow-list (chosen)** | The binary generalization of the established unary overlay (7th family member, same morph-map slug space on both ends); **zero schema change to the overlay when a new module is added** (the module-decoupling invariant); no FK explosion; reuses the AgDR-0231 slug + AgDR-0156 guard verbatim; most reversible (documented migration to super-table exists) | DB cannot enforce referential integrity across the heterogeneous endpoints (Karwin's named antipattern cost); integrity + orphan-vacuum move app-side |
| B — Join-table-per-type-pair (`StrainCitesReference`, `TaskBlocksTask`, …) with real FKs | True DB-level FK integrity on both ends; `include`-able | **+N tables per new module / per new relation kind** — the exact coupling the overlay family removes; blocks future modules (the PO's stated never-be-blocked priority); combinatorial explosion |
| C — Common super-table / class-table inheritance (Karwin's recommended fix — every linkable entity FKs a shared `Entity` identity table) | FK integrity restored; clean polymorphic joins | Couples **every** module's entity to one shared identity table (invasive retro-fit across 35+ modules); write-hot bottleneck; still a schema touch per module to register; over-engineered for current need |
| D — Exclusive arcs (Karwin solution 1 — one nullable FK column per possible target type, `CHECK` exactly-one-non-null) | FK integrity per arc | Adds a nullable FK column **per module per endpoint**; sparse wide table; **blocks new modules** identically to B; the wide-sparse antipattern |
| E — Native graph database (Neo4j / Postgres AGE) for edges | Purpose-built for graph traversal + integrity | Out of the committed Postgres + Prisma stack (a new datastore + ops surface); rejected on stack-discipline grounds, not merit |

## Decision

Chosen: **Option A — a polymorphic, FK-free `EntityLink` directed-edge overlay keyed on the registry-derived morph slug on both endpoints, guarded by a build-time membership fitness function, plus a graph/canvas view in the open AgDR-0207 catalogue with a mandatory accessible Table fallback** — because the sourced options do **not** cleanly rank (every integrity-preserving option B/C/D buys DB-level referential integrity at the price of per-module schema friction, and E leaves the committed stack), so two tiebreakers decide: (i) the PO's stated priority that the platform must **never be blocked by a future module** — only the polymorphic overlay is **zero schema change per new module**; and (ii) **reversibility** (the two-way-door heuristic, AgDR-0233) — the polymorphic overlay is the **most reversible** option because a documented data-migration path to Karwin's super-table (Option C) exists if DB-level integrity ever becomes a hard requirement. It is also a **boring** choice: the polymorphic discriminator pair (Rails / Laravel), React Flow (the incumbent React node-edge canvas), and the AgDR-0207 open registry are all established; 0 McKinley innovation tokens.

### 1. `EntityLink` is the binary generalization of the unary reference

The unary overlay reference `(entityType, entityId)` keys an overlay onto **one** entity. `EntityLink` keys a **directed edge** between **two**: `(sourceType, sourceId) → (targetType, targetId)`. **Both** endpoints use the **same** registry-derived morph-map slug space as the unary reference (AgDR-0231 §1) — never a new free-string namespace. `linkType` (the relation kind — `derived-from`, `cites`, `blocks`, …) is a closed-world-allow-list-validated slug, same classification posture as `entityType` ([AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) generated closed-world). An optional `metadata` JSON carries edge-specific payload.

### 2. No foreign keys, by design — the module-decoupling invariant

`EntityLink` declares **no Prisma relations / FKs** to any module entity. This is the deliberate antipattern (Karwin ch.7): adding a 36th module is **0 schema change** to the overlay — the new module's entities are immediately link-able as either endpoint the moment their slug enters the morph map. This is the same invariant that lets the unary overlay family decouple from modules; `EntityLink` is its edge-shaped seventh member, a cross-cutting KIND surface ([AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)), owner/visibility-scoped ([AgDR-0213](AgDR-0213-resource-sharing-visibility-fork-model.md)), soft-deleted + AuditLog-journaled ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md), [AgDR-0225](AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) §4).

### 3. Mechanical membership guard (build-time) + runtime backstop

Per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), a build-time fitness function asserts that **every** slug `EntityLink` can carry on **either** endpoint is a member of the canonical morph-map vocabulary — the same guard AgDR-0231 §4 prescribes for the unary slug, extended to the source **and** target columns. The runtime allow-list (positive validation, OWASP ASVS V5.1.3) is the defence-in-depth backstop; the build-time check is the primary guard. This is what replaces, app-side, the DB-level integrity the FK-free design forgoes.

### 4. Both-endpoints ownership check at edge-create (closes the BOPLA class)

Creating an edge is an authorization decision on **two** objects. The create path MUST verify the caller **can-access the source AND the target** before persisting the edge — never source-only. A source-only check is the [OWASP API3:2023 Broken Object Property Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/) failure class (an edge whose target the caller cannot read leaks the target's existence / relation), the same pattern an OLS pentest finding surfaced for overlay writes. Both-endpoints object-level authorization is the closing control.

### 5. Graph/canvas view = an open-catalogue entry, not a new mechanism

The node-edge visualisation registers as a `viewType → renderer` entry keyed `'graph'` (or `'canvas'`) in the **existing open AgDR-0207 registry** — string-keyed, headless data layer, Zustand-persisted, dispatcher unchanged (Open/Closed). The renderer is **React Flow** ([@xyflow/react](https://reactflow.dev/), MIT-licensed, free self-host). Freeform node positions are user-draggable (dnd-kit is already present) and stored as **per-user view state** in a `CanvasLayout(userId, canvasKey, entityType, entityId, x, y, width?, height?)` table — **layout state, never record content**. An optional **dagre** ([dagrejs/dagre](https://github.com/dagrejs/dagre), MIT) auto-layout toggle computes positions for un-placed nodes. The bespoke-SVG renderer is kept **only** for the static phylogeny tree (a fixed-topology dendrogram, not a freeform editable graph).

### 6. Mandatory accessible Table fallback (WCAG 2.2 AA)

A node-edge canvas is inherently hard to navigate non-visually. React Flow ships keyboard tab-navigation, `role="group"`, ARIA descriptions and an `aria-live="assertive"` region, but a spatial graph cannot, alone, satisfy a screen-reader workflow. Therefore the `'graph'` view **MUST** ship alongside a registered `'table'` view of the **same** `EntityLink` rows (source, linkType, target columns) as the accessible equivalent, per [AgDR-0141](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md) (WCAG 2.2 AA). The Table fallback is not optional — it is the conformant path for assistive-tech users; the graph is the visual enhancement.

## Consequences

### `EntityLink` Prisma model sketch

```prisma
model EntityLink {
  id         BigInt    @id @default(autoincrement())
  sourceType String    // registry morph slug (AgDR-0231) — NOT a free string
  sourceId   BigInt
  targetType String    // registry morph slug — same vocabulary as sourceType
  targetId   BigInt
  linkType   String    // CWA-allow-list slug (derived-from, cites, blocks, …)
  metadata   Json?
  ownerId    BigInt
  createdAt  DateTime  @default(now())
  deletedAt  DateTime? // soft-delete (AgDR-0225)

  @@index([ownerId, sourceType, sourceId])
  @@index([targetType, targetId])
  @@unique([sourceType, sourceId, targetType, targetId, linkType])
}
```

The 5-tuple `@@unique` makes an edge idempotent (one `linkType` per ordered pair). The two indexes serve "edges out of X" (owner-scoped) and "edges into Y" (reverse traversal). **No FK** to any module entity — the design invariant.

### `CanvasLayout` per-user view state

```prisma
model CanvasLayout {
  userId     BigInt
  canvasKey  String   // which canvas (collection / saved view)
  entityType String
  entityId   BigInt
  x          Float
  y          Float
  width      Float?
  height     Float?
  @@id([userId, canvasKey, entityType, entityId])
}
```

This is **view state** (where *this user* placed *this node* on *this canvas*) — never the relationship data itself, which lives in `EntityLink`. Two users may lay the same graph out differently; deleting a layout row loses no relation.

### Trip-wires (re-evaluate the decision when any fires)

- **(a) Regulated-consumer DB-level integrity requirement** → migrate to the super-table (Option C, Karwin's recommended fix). The two-way-door migration: stand up the shared `Entity` identity table, backfill from existing slugs, add FKs, drop the polymorphic columns. **This is why Option A was chosen over B/D — A is the reversible door.**
- **(b) Orphan rate exceeds a set threshold** → the FK-free design lets an endpoint dangle when a module hard-deletes an entity. Ship an **orphan-vacuum job** (the unary overlay's trip-wire pattern): nightly, list `EntityLink` endpoints, resolve each against the module registry, soft-delete edges whose endpoint vanished. If orphan rate stays high, that is the signal to take door (a).
- **(c) Edge payload size** → the `metadata` JSON + the wired graph bundle (React Flow + dagre) are checked at wire time against the bundle budget ([AgDR-0030](AgDR-0030-size-limit-as-bundle-size-budget-tool.md) size-limit); a heavy graph view must lazy-load its renderer chunk.
- **(d) Cross-module collection of edges** → if a consumer needs a saved, shareable canvas of edges spanning modules, model it as a collection over `EntityLink` rows ([AgDR-0213](AgDR-0213-resource-sharing-visibility-fork-model.md) sharing/visibility), not a new table.
- **(e) Graph traversal at scale** (deep multi-hop queries) → if recursive-CTE traversal over `EntityLink` becomes a bottleneck, that is the trigger to re-evaluate Option E (a native graph store) — not speculatively.

### Reversibility

**Two-way door** (AgDR-0233): the polymorphic overlay is the most reversible option — a documented data migration to the super-table (Option C) exists (trip-wire a). The graph/canvas view is purely additive (a registry entry; removing it changes no data). The `CanvasLayout` table holds only disposable view state.

### Consumer concern (`AgDR-LOCAL`)

This paved-road AgDR defines only the **pattern**: the polymorphic edge shape, the both-endpoints morph-slug invariant, the membership guard, the both-endpoints authz control, and the open-catalogue graph view + mandatory Table fallback. The concrete `linkType` vocabulary, which entity pairs are link-able, and how the graph view binds into a consumer's entity UI are recorded in the consumer's `AgDR-LOCAL`.

## Baseline & Deviations

**Baseline:** [Bill Karwin — *SQL Antipatterns*, ch.7 "Polymorphic Associations"](https://www.oreilly.com/library/view/sql-antipatterns/9781680500073/f_0043.html) — **Accessed:** 2026-06-10
**Archived:** https://web.archive.org/web/20250902215632/https://www.oreilly.com/library/view/sql-antipatterns/9781680500073/f_0043.html
**SourceTier:** independent-press
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Modelling a relation to a heterogeneous (polymorphic) target | Karwin classifies the FK-free polymorphic column pair as an **antipattern**; recommends a common super-table (class-table inheritance) for DB-level FK integrity | We **deliberately adopt the FK-free polymorphic pair** for the open cross-type edge case, with integrity moved app-side | The super-table couples every module's entity to one shared identity table and still needs a per-module touch — it blocks the never-be-blocked-by-future-modules priority; the antipattern's only real cost (lost DB integrity) is mitigated app-side (§3) and the super-table remains a documented two-way-door migration (trip-wire a) |
| Where referential integrity is enforced | At the **database** (FK constraints) | At the **application** (build-time morph-membership fitness function + runtime allow-list + orphan-vacuum job) | DB FKs cannot span a polymorphic target set without the super-table; app-side membership validation + a nightly vacuum give equivalent practical integrity without the per-module schema coupling |
| Accessibility of the visual surface | (out of scope for Karwin — data-model book) | A node-edge graph **MUST** ship a registered Table fallback of the same `EntityLink` rows (WCAG 2.2 AA, AgDR-0141) | A spatial canvas alone cannot satisfy a screen-reader workflow even with React Flow's built-in keyboard/ARIA support; the Table is the conformant equivalent path |

## Artifacts

- This AgDR
- [Bill Karwin — *SQL Antipatterns*, ch.7 "Polymorphic Associations"](https://www.oreilly.com/library/view/sql-antipatterns/9781680500073/f_0043.html) — independent-press — names the FK-free polymorphic column pair an antipattern and the super-table the recommended fix; the baseline we deviate from deliberately for the open cross-type case <!-- # agdr-skip-url-check -->
- [Ruby on Rails — Active Record Associations: Polymorphic Associations](https://guides.rubyonrails.org/association_basics.html) — vendor-docs — the incumbent `(*_id, *_type)` polymorphic reference, generalised here to two endpoints
- [Laravel — Eloquent Relationships: Custom Polymorphic Types (morph map)](https://laravel.com/docs/11.x/eloquent-relationships) — vendor-docs — the stable morph-map slug key shared by both `EntityLink` endpoints (decoupled from internal class names)
- [React Flow (@xyflow/react)](https://reactflow.dev/) — vendor-docs — MIT-licensed, free-self-host React node-edge graph/canvas renderer; ships keyboard tab-navigation, `role="group"`, ARIA descriptions, `aria-live` region (chosen renderer, §5; accessibility caveat motivating the mandatory Table fallback, §6)
- [dagre (dagrejs/dagre)](https://github.com/dagrejs/dagre) — community-repo — MIT-licensed directed-graph auto-layout, the optional auto-arrange toggle for un-placed nodes (§5)
- [OWASP API Security Top 10 — API3:2023 Broken Object Property Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/) — standards-body — the both-endpoints object-level authorization control at edge-create (§4)
- [OWASP ASVS V5.1.3 — positive/allow-list input validation](https://owasp.org/www-project-application-security-verification-standard/) — standards-body — the runtime morph-slug + `linkType` allow-list backstop (§3)
- Related paved-road AgDRs: [AgDR-0231](AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md) (the unary reference this generalises to a binary edge — same morph slug + same fitness guard), [AgDR-0207](AgDR-0207-view-mode-toggles-table-cards-timeline-kanban-gantt-per-collection-module.md) (the open `viewType → renderer` catalogue the graph view registers in), [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) (cross-cutting KIND — `EntityLink` is the 7th overlay-family member), [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) (the generated closed-world allow-list `linkType` + the slugs use), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (the membership fitness-function model), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) + [AgDR-0225](AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) (soft-delete + AuditLog journalling of edge mutations), [AgDR-0213](AgDR-0213-resource-sharing-visibility-fork-model.md) (owner/visibility scope), [AgDR-0141](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md) (the WCAG 2.2 AA Table-fallback obligation), [AgDR-0030](AgDR-0030-size-limit-as-bundle-size-budget-tool.md) (the wire-time bundle budget). The two-way-door reversibility heuristic invoked here is AgDR-0233.
