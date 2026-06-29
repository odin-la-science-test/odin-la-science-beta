---
id: AgDR-0231
timestamp: 2026-06-09T14:30:00Z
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
user_validated_date: 2026-06-09
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/polymorphic-entity-identifiers-canonical-slug.md
---

# Polymorphic entity identifiers — one canonical entity-type slug, derived from the registry and shared by every cross-cutting overlay + the audit projection, mechanically guarded

> In the context of overlays (annotation/bookmark/favorite/audit) keying entities by an opaque `(entityType, entityId)` pair, facing a free-string entity key that diverges per layer and breaks both overlay writes and the audit projection, I decided to derive the canonical slug from the registry and guard it with a membership fitness function, accepting a one-time call-site reconciliation.

## Context

- [AgDR-0225](AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) §4 keys the history/audit projection on the canonical `(entityType, entityId)` and requires the mutation layer to record it — but it **assumes the canonical pair exists and is consistent** across producers and consumers. It does not say **how the `entityType` slug is sourced**, nor how it is kept identical between the layer that *writes* an overlay / audit row and the layer that *queries* it. When the slug is re-declared per layer, the two silently diverge and the projection returns empty or wrong rows.
- The opaque `(entityType, entityId)` reference is the incumbent polymorphic-association pattern (Rails `*_type`; Laravel morph map). Laravel's morph map exists **precisely to decouple the stored type key from internal class names** — i.e. to make it a **stable canonical identifier**. The documented failure mode is re-deriving that identifier ad-hoc at each call-site instead of from one source.
- A closed allow-list ([AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) generated closed-world) that validates the slug server-side is necessary but **insufficient**: it only *rejects* a divergent producer at runtime (a 400), recurs on every new surface, and cannot catch a **silently-tolerant read path** (one that normalises/pluralises and matches the wrong rows). Consistency must be guaranteed **at the source** and by a **build-time** fitness function, not discovered at runtime.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — One canonical entity slug derived from the registry single-source, shared by all overlays + the audit projection, enforced by a membership fitness function (chosen)** | Single source of truth (the registry already declares surface identity); removes the redundant per-call-site declaration that drifts; one identifier unifies the whole overlay family + audit, on write AND read; the invariant becomes mechanical (build-time), not convention; every piece a boring incumbent (polymorphic morph key / ubiquitous language / generated closed-world allow-list / fitness function) | One factory→registry indirection + a one-time per-consumer call-site reconciliation |
| B — Free-string entity key per call-site + server-side allow-list only (status quo) | Nothing to add | Drift is a runtime 400 that recurs per surface; read paths can silently mismatch; violates the registry's single-source / open-closed promise at the overlay layer |
| C — A hand-maintained morph map (Laravel-style `enforceMorphMap` array) kept separate from the registry | Explicit type↔key map | A **second** source that drifts from the registry; re-introduces the dual-declaration this AgDR removes; abandons "generated, never hand-maintained" (AgDR-0204) |
| D — A runtime reconciliation layer (depluralise / alias resolver) bridging divergent keys | Makes existing divergence "work" without touching call-sites | **Adapts to the fault instead of removing it**; a fragile heuristic that hides the inconsistency and adds a 4th identifier space; the divergence persists and recurs |

## Decision

Chosen: **Option A**, because the registry is already the single source of a surface's identity (the open/closed contract the registry claims for UI surfaces — [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)); deriving the overlay / audit slug **from it** removes the redundant second declaration that drifts, and a fitness function makes the invariant mechanical rather than convention. Option **D is explicitly rejected**: reconciling divergent keys at runtime adapts to a construction fault instead of eliminating it. 0 innovation tokens — the polymorphic morph key (Rails / Laravel), ubiquitous language (one canonical term), the generated closed-world allow-list (AgDR-0204), and the architectural fitness function (AgDR-0156) are all incumbents.

### 1. The canonical slug is derived, never re-typed

The canonical entity-type slug is **the one the surface declares in the registry / definition**, consumed by the overlay machinery: the factory that wires annotation / bookmark / favorite / audit onto an entity surface **derives** the slug from the registry. It is **never** a free string re-typed at the overlay call-site. A surface whose entity slug legitimately differs from its module key declares that **once**, as an explicit registry-level override (the morph-map idea: a stable key decoupled from the module name), validated against the closed allow-list.

### 2. One identifier, all consumers, write and read

Every cross-cutting overlay (annotation, bookmark, favorite, audit-trail) **and** the audit-log projection use the **same** canonical slug, on **both** the write path (what is stored) and the read query (what is matched). No layer pluralises or otherwise re-derives it. This is the *ubiquitous language* rule applied to an identifier: one term, used pervasively, "until it flows."

### 3. The allow-list is generated; the guard is build-time

The closed allow-list (the morph-map vocabulary) is **derived / generated from the registry**, never hand-maintained in parallel (AgDR-0204 generated closed-world). It remains the runtime defense-in-depth. The **primary** guard is a build-time **fitness function** (§4); runtime rejection (a 400) is a backstop, not the mechanism that keeps the system consistent.

### 4. Mechanical enforcement (fitness function)

Per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), a build-time check asserts that **every overlay slug a surface actually wires** (the resolved `entityType` after any declared override) is a **member of the canonical vocabulary**. This catches *both* a divergent key *and* a coincidentally-valid-but-wrong key, and fails the build rather than shipping a runtime 400. A consumer pins this verifier and wires it into its fitness harness. **Corollary** (generalised from the discovery that motivated this AgDR — a guard that existed but was never wired): the harness itself must assert that every verifier file is registered, so "a verifier exists but nothing runs it" is mechanically impossible.

### 5. Derivation from the registry, not a per-surface flag

The canonical-slug derivation applies to every surface that carries cross-cutting overlays **by derivation from the registry declaration** — mirroring how [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) derives gating / placement and [AgDR-0225](AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) derives CRUD-lifecycle from `kind`. No new per-surface boolean.

## Consequences

- Overlays + the audit projection share one identifier **by construction**; a new product gets correct overlay keying and a correct audit trail for free.
- The server-side allow-list stays as defense-in-depth; the build-time fitness function is the primary guard (drift fails the build, not the user's request).
- A bounded, one-time per-consumer reconciliation of any divergent call-site literals; no registry rewrite.
- The runtime-reconciliation anti-pattern (Option D) is explicitly off the paved road.
- **Reversible:** the derivation is an additive factory → registry indirection; the override escape hatch preserves legitimate non-default slugs.
- **Consumer concern (`AgDR-LOCAL`):** the concrete slug vocabulary, the per-surface overrides, and how each overlay binds into the consumer's entity UI — recorded in the consumer's `AgDR-LOCAL`. This paved-road AgDR defines only the pattern + the guard.

## Baseline & Deviations

**Baseline:** [Laravel — Eloquent Relationships: Custom Polymorphic Types (morph map)](https://laravel.com/docs/11.x/eloquent-relationships) — **Accessed:** 2026-06-09
**Archived:** https://web.archive.org/web/20260514151841/https://laravel.com/docs/11.x/eloquent-relationships
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Where the type↔key map lives | A runtime `Relation::enforceMorphMap([...])` array, hand-declared in a service provider | The canonical slug is **derived from the module registry** (single source) + a **generated** allow-list — not a hand-maintained parallel map | A hand-maintained map is a second source that drifts; deriving from the registry is the SSOT (a hand-map is exactly Option C, rejected) |
| Scope of the morph key | Decouples the stored `*_type` for **one ORM polymorphic relation** | One canonical slug spans **all** cross-cutting overlays (annotation / bookmark / favorite / audit) **and** the audit projection, frontend + backend, write + read | The consistency problem is cross-layer, not per-relation; one identifier must serve the whole overlay family |
| Enforcement | Convention (you remember to register the type in the map) | A **build-time fitness function** (every resolved overlay slug ∈ the canonical vocabulary) + the harness asserts the verifier is wired | The motivating defect arose precisely because consistency was convention-only and the one guard was never wired into the harness |

## Artifacts

- This AgDR
- [Laravel — Eloquent Relationships: Custom Polymorphic Types / morph map](https://laravel.com/docs/11.x/eloquent-relationships) — vendor-docs — a stable string `type` key decoupled from internal class names so the stored value "remain[s] valid even if the models are renamed"
- [Ruby on Rails — Active Record Associations: Polymorphic Associations](https://guides.rubyonrails.org/association_basics.html) — vendor-docs — the incumbent `(*_id, *_type)` polymorphic reference (one association belongs to many models via a type column)
- [Martin Fowler — Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html) — personal-blog — one canonical term used pervasively across model and code ("not being satisfied until it flows")
- [W3C — Web Annotation Data Model (Recommendation)](https://www.w3.org/TR/annotation-model/) — standards-body — overlay targets referenced by a single stable identifier ("Bodies or Targets which are External Web Resources MUST have exactly 1 `id` with the value of the resource's IRI")
- Related paved-road AgDRs: [AgDR-0225](AgDR-0225-product-crud-lifecycle-base-service-and-history-projection.md) (audit / history projection keyed on the canonical pair — this AgDR sources that pair), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (the audit log projected), [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) (the generated closed-world allow-list the vocabulary uses), [AgDR-0224](AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) (the KIND derivation pattern), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (the fitness-function verification model), [AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) (the service layer the overlay/audit writers sit in)
