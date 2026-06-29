---
id: AgDR-LOCAL-0008
timestamp: 2026-05-28T23:59:55Z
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
    config: apps/api/prisma/schema.prisma
governs:
  - apps/api/src/modules/annotation/**
  - apps/api/src/modules/signet/**
  - apps/api/src/modules/favorites/**
  - apps/api/src/modules/archive/**
  - apps/api/src/modules/module-access/entity-vocabulary.ts
  - apps/web/src/components/modules/shared/**
---

# Cross-module user metadata layer — opaque `(entityType, entityId)` references for Annotation / Signet / Favorite / Collection / Archive (W3C Web Annotation + Zotero patterns)

> In the context of OLS 35+ modules, facing cross-module annotate/bookmark/favorite/collect/archive needs, I decided opaque `(entityType, entityId)` references (W3C Web Annotation-aligned) over per-module joins, accepting no FK enforcement.

## Context

- OLS exposes ~35 modules ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) each with their own entity types (bacterium strain, notebook entry, inventory item, calendar event, contact, etc.). Users need a **uniform cross-module metadata layer** to annotate / bookmark / favorite / collect / archive entities **regardless of their module of origin** — a Zotero-like data layer overlaid on the LIMS substrate.
- Five backend modules implement this today on the same data shape:
  - [`Annotation`](../../../apps/api/prisma/schema.prisma) — sticky-note style comment (`content` text + `color` enum) on any entity. Shape: `entityType: String + entityId: BigInt + ownerId + soft-delete`.
  - [`Signet`](../../../apps/api/prisma/schema.prisma) + [`SignetItem`](../../../apps/api/prisma/schema.prisma) — named bookmark folder; items reference entities. Shape: `SignetItem.entityType: String + SignetItem.entityId: BigInt`.
  - [`UserFavorite`](../../../apps/api/prisma/schema.prisma) — single-user starred list (uniqueness on `userId + entityType + entityId`).
  - [`Collection`](../../../apps/api/prisma/schema.prisma) — Zotero-style folder of entities, **module-scoped** (`moduleId: String`) — one collection lives in one module. Adds: visibility (`PRIVATE/SHARED/PUBLIC`), edit policy, fork support, system collections, member sharing via `CollectionMembership`.
  - [`ArchiveEntry`](../../../apps/api/prisma/schema.prisma) — Pocket-style snapshot for later retrieval. Adds: `entitySnapshot: Text` (JSON serialized at archive time) + `tags + notes`. Shape: `sourceModule: String + entityType + entityId`.
- Frontend has matching shared components in [`apps/web/src/components/modules/shared/`](../../../apps/web/src/components/modules/shared): `entity-actions-bar.tsx`, `add-to-signet-dialog.tsx`, `collection-selector.tsx`, `favorite-button.tsx`, `annotation-panel.tsx`, `module-link.tsx`. Every collection-module page mounts the same `EntityActionsBar` for the detail panel — uniform UI affordances.
- **Industry baseline (W3C Web Annotation Data Model, [WAM](https://www.w3.org/TR/annotation-model/))** — W3C Recommendation for the canonical cross-resource annotation/bookmark/tagging pattern. Defines: *"An annotation is considered to be a set of connected resources, typically including a body and target"* with `motivation` field exactly enumerating *"commenting, tagging, bookmarking"* — the OLS use cases verbatim. Target references via IRI (Internationalized Resource Identifier) — *"Bodies or Targets which are External Web Resources MUST have exactly 1 id with the value of the resource's IRI"*. OLS's flat `(entityType, entityId)` is structurally equivalent to W3C's `target.id` where the IRI is `entity://${entityType}/${entityId}`.
- **Industry baseline (Zotero collections + tags)** — Zotero is the de-facto academic reference manager (used in 40K+ universities). Their model per [docs](https://www.zotero.org/support/collections_and_tags): items "can belong to multiple collections and subcollections" non-exclusively (*"functioning like music playlists rather than traditional file folders"*); *"Adding an item to multiple collections does not duplicate the item"*; tags are portable (transfer across libraries), collections are not. Matches OLS Collection design (one entity ∈ many collections via implicit ref).
- The paved road has no AgDR on cross-module user-metadata pattern. AgDR-0067 (NestJS flat feature modules) is the backend module *structure* not their cross-cutting data. Confirmed gap via `grep -i "annotation|bookmark|metadata|cross-module" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Opaque `(entityType: String, entityId: BigInt)` cross-module references on Annotation / SignetItem / UserFavorite / ArchiveEntry; Collection scoped by `moduleId: String`; entityType is a stable lowercase-kebab entity slug (morph-map key, e.g. `bacterium`, `notebook-entry`) validated against a generated allow-list (chosen — current implementation, formalised)** | Aligned with W3C Web Annotation `target` pattern (URI-shaped, just flattened to 2 columns instead of stringified URI); module-decoupled (adding a new module = no schema change to the 5 metadata tables); ownerId index makes per-user queries O(log n); `entityType + entityId` index enables "find all metadata on this entity"; uniform frontend `EntityActionsBar` works across all modules with one prop pair; matches Zotero's "playlist" model (multi-collection membership without duplication) | No FK-level integrity (entityId may dangle if the referenced module-entity is hard-deleted — see trip-wire b); no Prisma `include` to fetch the referenced entity in one query (needs router-aware lookup); `entityType` is allow-list-validated (the morph map) but not DB-FK-enforced |
| B — Polymorphic Prisma relations (per-target-module FK column + DB check constraint) | DB-level FK integrity; Prisma `include` works | Schema change for every new module (35 columns on Annotation, all nullable, exactly-one-must-be-non-null); Prisma doesn't natively support polymorphic associations (Rails-style) — would need custom triggers; explodes the schema |
| C — Single master `Entity` table all modules FK to | Full polymorphism with FK integrity; clean joins | Massive refactor (every module's entity FKs the master table; every query joins through it); introduces a write-hot bottleneck on the master table; no module-name retention without a separate denormalized column; over-engineered |
| D — W3C Web Annotation-aligned full URI strings (`target: String` containing `urn:ols:bacterial-strain:42` or HTTP IRI) instead of `(entityType, entityId)` pair | Full W3C standard alignment; serialisable as JSON-LD for federation export | Loses the BigInt fast-index on entityId (string indexes are slower); no extra interop benefit yet (OLS isn't federating with external annotation servers); parsing the URI on every read is per-call overhead; trip-wire (d) reserves this for if federation lands |
| E — Per-module dedicated metadata tables (`BacteriologyAnnotation`, `NotebookAnnotation`, …) | Maximum type safety; FK integrity per module | 35× duplication of the metadata logic + 35× frontend components — exactly the coupling explosion the registry pattern ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) was designed to avoid |

## Decision

Chosen: **Option A — opaque `(entityType: String, entityId: BigInt)` cross-module references on Annotation / SignetItem / UserFavorite / ArchiveEntry; Collection scoped by `moduleId: String`; uniform frontend shared components**, because:

1. **Aligned with W3C Web Annotation Data Model**: the WAM ([W3C Recommendation](https://www.w3.org/TR/annotation-model/)) defines the canonical pattern for *"a set of connected resources, typically including a body and target"* with `motivation` enumerating "commenting / tagging / bookmarking" — the OLS use cases verbatim. OLS's `(entityType, entityId)` pair is the flat-table normalisation of W3C's `target.id` IRI (`entity://${entityType}/${entityId}` is the canonical encoding). Option D adopts the literal URI form; Option A adopts the structurally-equivalent flat form for query-performance reasons (BigInt entityId indexes are faster than string IRIs at scale).

2. **Aligned with Zotero's "playlist" collection model**: Zotero — the academic-reference-manager incumbent — explicitly endorses *"items can belong to multiple collections and subcollections"* with *"adding an item to multiple collections does not duplicate the item"*. OLS Collection follows: one entity can be in many collections via the implicit reference, never duplicated. The Zotero model is the boring academic-tool incumbent OLS borrows wholesale.

3. **Module decoupling per [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)**: the registry rule fondamentale (core never names a module) extends to the metadata layer — Annotation / SignetItem / UserFavorite / ArchiveEntry / Collection refer to modules only by string (`entityType` / `moduleId`), not by relational join. Adding a 36th module = 0 schema changes to the 5 metadata tables; the new module just declares its `moduleKey` and its entities are immediately annotate-able / bookmark-able / favorite-able / collect-able / archive-able from the frontend `EntityActionsBar`.

4. **Performance**: `(entityType, entityId)` BigInt indexes outperform stringified IRI (Option D) indexes; per-user `ownerId` indexes give O(log n) "my annotations" / "my favorites" / "my archive" queries; per-module-Collection index `(ownerId, moduleId)` gives O(log n) Hub queries (per-module collection list).

5. **Frontend uniformity**: one [`EntityActionsBar`](../../../apps/web/src/components/modules/shared/entity-actions-bar.tsx) component renders the Favorite + Add-to-Signet + Add-to-Collection + Annotate + Archive buttons given `(entityType, entityId)` — every module mounts it identically. Compare Option E (per-module dedicated tables) which would require 35× duplicated UI components.

6. **Trade-off accepted (no FK integrity on the ref)**: `entityId` can dangle if a module hard-deletes its entity. Mitigation: (a) most modules use soft-delete (`deletedAt`) — the ref stays valid pointing to a tombstoned row; (b) a periodic cleanup job ([trip-wire b](trip-wires)) can vacuum dangling metadata rows; (c) the frontend `ModuleLink` resolver returns "[deleted entity]" gracefully when the target is missing. Net: dangling rows are a known cost paid for the decoupling benefit, not a bug.

7. **Override mechanism**: paved-road has no decision on user-metadata layer. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The 5-module cross-cutting metadata + uniform `EntityActionsBar` pattern is non-generalisable to non-LIMS SaaS — a generic CRM doesn't have annotate + archive + collect at this granularity.

8. **Boring choice (0 McKinley innovation tokens) — incl. the `entityType` discriminator form**: opaque `(entityType, entityId)` cross-table references are the standard Rails-style polymorphic-association pattern (without the explicit polymorphic FK constraint, which Prisma doesn't natively support). The discriminator form follows the same incumbents: Rails stores a **per-record entity-type** value, *"the name of the associated model's class … rather than grouping by module or other organizational structure"* ([Rails Active Record Associations](https://guides.rubyonrails.org/association_basics.html)) — so the discriminator is the *entity*, not its module. Laravel formalises the stable-key variant with a **morph map** (`Relation::enforceMorphMap`): a short string key per entity so *"the polymorphic type column values in our database will remain valid even if the models are renamed"* and to *"decouple these values from your application's internal structure"* ([Laravel Eloquent Relationships](https://laravel.com/docs/11.x/eloquent-relationships)). OLS adopts that morph-map form wholesale — a lowercase-kebab slug per entity, validated against a generated allow-list (see § Reference convention) — explicitly rejecting the Prisma-model-name (PascalCase) form Laravel warns against. No new tool, just a documented convention.

9. **`standard-adoption` synthesis kind**: this AgDR adopts the W3C Web Annotation Data Model + Zotero collections model verbatim (modulo the flat-form normalisation). Not `meta-policy` because the data shape directly follows W3C's `motivation` enumeration and Zotero's collection semantics.

## Consequences

### Canonical config

[`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — five models implement the W3C-aligned pattern:

| Model | W3C `motivation` | Extra fields | Storage location |
|---|---|---|---|
| `Annotation` | `commenting` | `content` text + `color` enum | [schema:317](../../../apps/api/prisma/schema.prisma) |
| `SignetItem` (under `Signet` parent folder) | `bookmarking` (with named grouping) | `Signet.name`, `Signet.description`, `addedAt` per item | [schema:354](../../../apps/api/prisma/schema.prisma) |
| `UserFavorite` | `bookmarking` (single-user starred) | unique `(userId, entityType, entityId)` | [schema:1643](../../../apps/api/prisma/schema.prisma) |
| `Collection` (entities held via implicit `(moduleId, entityId)` refs) | `assessing` / `classifying` (Zotero playlist) | `name`, `moduleId`, `visibility`, `editPolicy`, `forkable`, `forkedFromId`, `CollectionMembership` sharing | [schema:511](../../../apps/api/prisma/schema.prisma) |
| `ArchiveEntry` | (no exact W3C motivation; Pocket-style read-later) | `entitySnapshot: Text` (JSON serialised at archive time), `tags`, `notes` | [schema:16](../../../apps/api/prisma/schema.prisma) |

### Reference convention — canonical `entityType` vocabulary (morph map)

`entityType` is a **stable, lowercase-kebab entity slug** — a *morph-map key*, decoupled from internal Prisma model / table names so the stored value survives a model rename (Laravel morph-map rationale). It identifies the **target entity**, not its module: a module may expose several entity types (e.g. a drill-down child), so `entityType` ≠ `moduleId` and `entityType` is not forced to equal `moduleKey` (a single-entity module defaults to it).

| field | namespace | form | examples |
|---|---|---|---|
| `entityType` | the *what* (target entity) | lowercase-kebab slug (morph-map key) | `bacterium`, `notebook-entry`, `inventory-item`, `sop-procedure` |
| `moduleId` (Collection) | the *where* (owning module) | lowercase-kebab module key | `bacteriology` |

W3C alignment is unchanged: `(entityType, entityId)` is the flat form of the W3C `target.id` IRI `entity://${entityType}/${entityId}` (e.g. `entity://bacterium/42`); `ArchiveEntry.sourceModule` carries the WAM `source` provenance hint.

**Single source of truth (the morph map).** The set of valid `entityType` slugs is **generated, never hand-maintained**: each module declares its entity slug(s) on its `ModuleDefinition` (`entitySlug`, default = `moduleKey` for single-entity modules), and a generated constant — the morph map, sibling to the backend `ALL_MODULE_KEYS` catalogue — is the **one** allow-list consumed by **both** the frontend (the `EntityActionsBar` default `entityType`) and the backend validators. Adding a module therefore needs **zero** metadata-side change (trip-wire a). The vocabulary is registered in the Published Language ([`docs/reference/modules.md`](../../reference/modules.md), per [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md)).

This generic mechanism — *one canonical entity slug derived from the registry, consumed unchanged by every overlay write-path and the audit projection, enforced by a membership fitness function* — is the paved-road decision [AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md); this LOCAL fixes only the OLS-specific slug vocabulary (the lowercase-kebab values + the entity-specific slugs `bacterium` / `fungus` / `inventory-item` / `sop-procedure`) and the LIMS UI bindings (`EntityActionsBar`). **Mandate (AgDR-0231 §1):** the overlay page-config factories ([`createCollectionPage`](../../../apps/web/src/lib/create-collection-page.tsx) / [`createDrilldownPage`](../../../apps/web/src/lib/create-drilldown-page.tsx)) MUST **derive** the overlay `entityType` / `moduleId` from the module's `ModuleDefinition` (`entitySlug`), **never** re-type a free string at the call-site. A divergent call-site literal (e.g. a plural page `moduleKey` like `references` against the canonical singular `reference`) is precisely the failure mode AgDR-0231's parity fitness function ([`run-modulekey-catalogue-sync`](../../../scripts/fitness/run-modulekey-catalogue-sync.sh), extended to resolve overlay slugs against the morph map) exists to catch at build time — server-side allow-list rejection (a 400) is the backstop, not the guard.

**Uniform validation contract.** `Annotation`, `SignetItem` and `UserFavorite` validate `entityType` **identically**: membership in the generated morph map (positive/allow-list validation, [OWASP ASVS 5.1.3](https://owasp.org/www-project-application-security-verification-standard/)). The previous split — a closed UPPERCASE enum on `Annotation` (`ParseEnumPipe`) vs free `z.string()` on favorites/signet — is removed: the standalone `Annotation` enum and the `as AnnotationEntityType` cast that laundered invalid values past the type-checker are deleted in favour of the shared morph-map type.

**Relation to [AgDR-0204](../AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) (open-world vs closed-world classification).** `entityType` is a *third* classification mechanism that AgDR-0204's binary does not enumerate. It is **closed-world** (dev-controlled, finite, authoritative membership — like a CWA enum) yet it does **not** drive `switch`/`if` business logic (so it fails AgDR-0204's enum test) and is **not** user-extensible (so it is not an OWA Label either). Encoding it as a literal Prisma enum would be exactly the *enum-sprawl* failure mode AgDR-0204 rejects — and would force a migration per module, breaking trip-wire (a). The morph map resolves this in AgDR-0204's own spirit: a **generated, system-only allow-list** giving CWA-grade authoritative membership (positive validation per the OWASP ASVS L2 baseline, [AgDR-0131](../AgDR-0131-application-security-baseline-owasp-asvs-l2.md)) via a **runtime cross-check** ([Zod](https://zod.dev), [AgDR-0065](../AgDR-0065-zod-as-validation-library.md)) against the generated set — structurally the same mechanism AgDR-0204 prescribes for Labels (`z.string()` + cross-check against the labels endpoint), but sourced from the module registry instead of a user-extensible table. In the OpenAPI contract `entityType` is therefore an **open `type: string`**, not a closed `enum`, per [AgDR-0076](../AgDR-0076-rest-api-conventions-zalando-guidelines-rfc-9110-9111-9112.md) (Zalando Rule 112 — prefer extensible enums for an *evolving* vocabulary: a closed enum would break generated consumers on every new module, and Rule 240 would force UPPER_SNAKE casing, conflicting with the kebab slugs). The runtime allow-list is the hard constraint.

### Frontend uniform components

[`apps/web/src/components/modules/shared/`](../../../apps/web/src/components/modules/shared) hosts the 6 cross-module components that consume `(entityType, entityId)`:

- `entity-actions-bar.tsx` — the unified action bar (Favorite + Add-to-Signet + Add-to-Collection + Annotate + Archive). Mounted by every collection-module detail panel.
- `add-to-signet-dialog.tsx` — pick a Signet folder.
- `collection-selector.tsx` — pick a Collection (filtered by `moduleId`).
- `favorite-button.tsx` — toggle UserFavorite.
- `annotation-panel.tsx` — list + edit Annotations.
- `module-link.tsx` — render a clickable link to `entity://${entityType}/${entityId}` (resolves via `registry.getByModuleKey` → route).

### Trip-wires (must re-evaluate before / when these change)

- **(a) Add a new module — zero metadata-side change required**. The new module just declares its `moduleKey` ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) and its `entityType` slug (morph-map key, default = `moduleKey`), which the generated morph map picks up automatically; existing `EntityActionsBar` and the shared validators work immediately. *Reverse trip-wire*: if a new module needs metadata semantics outside W3C's `commenting / bookmarking / classifying`, evaluate whether to add a new metadata table rather than overload an existing one.
- **(b) Dangling refs cleanup**: when a module hard-deletes (vs soft-deletes), Annotation / SignetItem / UserFavorite / ArchiveEntry / Collection-referenced refs go stale. Ship a periodic job `apps/api/src/modules/metadata-vacuum/` (BullMQ — [AgDR-0094](../AgDR-0094-bullmq-as-background-jobs.md)) that nightly: (i) lists all metadata refs, (ii) checks each referenced entity exists via the module registry, (iii) soft-deletes (deletedAt) the metadata rows pointing to vanished entities. Do not hard-delete metadata (preserve audit trail).
- **(c) `entityType` slug rename**: because the morph map decouples the slug from the Prisma model name, renaming a *model* (e.g. `Bacterium` → `BacterialStrain`, as in [LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)) no longer touches metadata — the slug stays stable, which is the entire morph-map benefit. If the *slug itself* is ever changed, ship a one-shot migration to UPDATE `entityType` across all metadata tables atomically **and** update the morph-map declaration; document the renamed slug in the migration name.
- **(d) Federation / external annotation servers**: if OLS ever federates with external annotation servers (Hypothes.is, Pundit, etc.), migrate to Option D (full IRI form) per the W3C Web Annotation protocol. Trip-wire activates with an actual federation deal — not speculatively.
- **(e) JSON-LD export**: W3C Web Annotation serialises as JSON-LD. If OLS exports annotations / signets for backup or interchange, ship an exporter that maps `(entityType, entityId)` → URI-form for the JSON-LD output (and the inverse for import).
- **(f) Collection cross-module merging**: today Collection is `moduleId`-scoped (one collection holds entities of one module). If users demand cross-module collections (e.g. "all my favorites across bacteriology + notebook + project"), introduce a `MultiModuleCollection` or drop the `moduleId` field — but treat as a substantial UX/data-model change with its own trip-wire AgDR; do not silently expand the existing model.
- **(g) Tags as a first-class table**: today only ArchiveEntry has `tags: String?` (denormalised). If tagging becomes cross-cutting (annotate, signet, collection all want tags), add a `Tag` master table + a polymorphic `TagAssignment(tagId, entityType, entityId)` table — same `(entityType, entityId)` pattern as the rest. Zotero's *"tags are portable"* sentence motivates this if/when tag export becomes a feature.
- **(h) Permission/ACL on annotations**: today Annotation is owner-scoped (each user sees only their own). If shared annotations land (collaborative comment threads — already used by Hypothes.is), extend the model with visibility + sharing semantics; do not retrofit silently.

## Baseline & Deviations

**Baseline:** [W3C Web Annotation Data Model (Recommendation)](https://www.w3.org/TR/annotation-model/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528225059/https://www.w3.org/TR/annotation-model/
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Target reference form | W3C: `target.id` is an IRI (`entity://...`, `urn:...`, or HTTP URI) | OLS: 2-column normalisation `(entityType: String, entityId: BigInt)` | Performance — BigInt indexes outperform string-IRI indexes at scale; no current federation use case that requires the URI form. URI form is reserved for trip-wire (d) (federation) + trip-wire (e) (JSON-LD export) |
| `motivation` enumeration | W3C enumerates ~13 motivation values (`commenting`, `tagging`, `bookmarking`, `assessing`, `classifying`, `editing`, `highlighting`, `identifying`, `linking`, `moderating`, `questioning`, `replying`, `describing`) | OLS uses dedicated tables per motivation (Annotation = commenting; Signet/Favorite = bookmarking; Collection = assessing/classifying; ArchiveEntry = no W3C analogue) | Per-motivation tables give specialised storage shape (e.g. Annotation needs `content` + `color`; Collection needs `visibility` + `editPolicy`). A single Motivation enum on a master table would lose this specialisation |
| Annotation body | W3C: zero-or-more `body` resources (text, image, URI) per target | OLS Annotation: single `content` text + `color` | Sufficient for OLS sticky-note UX; multi-body annotations are a Hypothes.is-style use case not currently planned |
| Serialisation format | W3C: JSON-LD with `@context: "http://www.w3.org/ns/anno.jsonld"` | OLS: plain Prisma rows / OpenAPI JSON | Internal storage doesn't need JSON-LD; the exporter (trip-wire e) maps to JSON-LD when interchange is needed |
| Collection semantics | W3C Annotation Collection: ordered list of annotations (not generic content) | OLS Collection: Zotero-style folder of entities (any module's entities, not annotations) | OLS Collection adopts Zotero's model (collection-of-items), not W3C's collection-of-annotations. Different problem, different baseline ([Zotero](https://www.zotero.org/support/collections_and_tags) explicit) |

## Artifacts

- This AgDR
- [W3C Web Annotation Data Model (Recommendation)](https://www.w3.org/TR/annotation-model/) — standards-body SourceTier — primary baseline for `(entityType, entityId)` ↔ W3C `target.id` IRI alignment
- [W3C Web Annotation Protocol](https://www.w3.org/TR/annotation-protocol/) — standards-body SourceTier — federation API spec (trip-wire d)
- [Zotero — Collections and Tags](https://www.zotero.org/support/collections_and_tags) — vendor-docs SourceTier — Zotero collection-as-playlist model, archived at https://web.archive.org/web/20260528225117/https://www.zotero.org/support/collections_and_tags
- [Hypothes.is — Open Annotation](https://web.hypothes.is/blog/the-w3c-recommends-an-annotation-standard/) — vendor-blog SourceTier — W3C Web Annotation deployment reference
- [Laravel — Eloquent Relationships (polymorphic / morph map)](https://laravel.com/docs/11.x/eloquent-relationships) — vendor-docs SourceTier — `enforceMorphMap` stable-key rationale for the `entityType` vocabulary; **Accessed:** 2026-06-05
- [Rails — Active Record Associations (polymorphic)](https://guides.rubyonrails.org/association_basics.html) — vendor-docs SourceTier — per-record entity-type discriminator (entity-grained, not module-grouped); **Accessed:** 2026-06-05
- [OWASP ASVS V5.1.3 — positive/allow-list input validation](https://owasp.org/www-project-application-security-verification-standard/) — standards-body SourceTier — the uniform morph-map validation contract
- [Notion — Intro to databases (Relations)](https://www.notion.com/help/intro-to-databases) — vendor-docs SourceTier — cross-database reference pattern context
- [Pocket](https://getpocket.com/) — vendor-docs SourceTier — read-later archive pattern (ArchiveEntry baseline)
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — canonical config (verification_config); 5 metadata models
  - [`apps/api/src/modules/annotation/`](../../../apps/api/src/modules/annotation), [`signet/`](../../../apps/api/src/modules/signet), [`favorites/`](../../../apps/api/src/modules/favorites), [`collection/`](../../../apps/api/src/modules/collection), [`archive/`](../../../apps/api/src/modules/archive) — backend services
  - [`apps/web/src/components/modules/shared/`](../../../apps/web/src/components/modules/shared) — 6 shared frontend components consuming `(entityType, entityId)`
- Related AgDRs:
  - [AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md) — **the paved-road generic pattern this LOCAL applies**: canonical entity slug derived from the registry + a membership fitness guard (the generic half lifted upstream; this LOCAL keeps the OLS slug vocabulary + UI bindings)
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism this AgDR exercises
  - [AgDR-0067](../AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) — backend module shape
  - [AgDR-0094](../AgDR-0094-bullmq-as-background-jobs.md) — BullMQ for the metadata-vacuum job (trip-wire b)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — registry pattern this AgDR extends (cross-module metadata as a registry consumer)
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) — `Bacterium` → `BacterialStrain` rename example (trip-wire c)
  - [AgDR-0204](../AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) — classification-mechanism boundary; the `entityType` morph map is the generated closed-world third case (see § Reference convention)
  - [AgDR-0131](../AgDR-0131-application-security-baseline-owasp-asvs-l2.md) — OWASP ASVS L2 baseline; the morph-map positive-validation contract is an application of it
  - [AgDR-0065](../AgDR-0065-zod-as-validation-library.md) — Zod is the validator that runtime-cross-checks `entityType` against the morph map