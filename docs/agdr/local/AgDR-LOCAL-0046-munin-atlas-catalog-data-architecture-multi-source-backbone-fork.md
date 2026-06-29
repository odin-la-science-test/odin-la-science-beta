---
id: AgDR-LOCAL-0046
timestamp: 2026-06-18T20:10:00Z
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
user_validated_date: 2026-06-18
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
  - subject: code
    mechanism: script
    invocation: automated
    script: apps/api/src/modules/collection/collection.service.spec.ts
governs:
  - apps/api/src/modules/bacteriology/**
  - apps/api/src/modules/mycology/**
  - apps/api/src/modules/virology/**
  - apps/api/src/modules/collection/**
  - apps/api/prisma/schema.prisma
---

# Munin Atlas catalog-data architecture — per-domain canonical backbone (adapt-on-ingest) + `source` provenance + org fork-to-edit overlay (two-state model)

> In the context of Munin Atlas catalog modules with public, curated, and org data, facing no shared editability model, I decided a per-domain backbone with `source` provenance, exposed read-only as a selectable system collection an org forks to edit — two states, no third placeholder — accepting a staged build. Two-way door.

## Context

- Munin Atlas (`/atlas/*`) hosts the catalog/reference modules — today `bacteriology`, `mycology`, `virology` ([AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)). The PO's product intent: **each module's collection grows from multiple source classes** — (1) **public** external datasets (BacDive; the ViroDB six-source set; MycoBank), (2) **OLS-curated** own data, (3) **org-contributed** data, which is read-only by default but **editable in an org's own fork**.
- **No cross-cutting AgDR owns this.** The catalog-data concern was scattered and partly unbuilt:
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) (cellular-life sources, DwC `Taxon`) + [AgDR-LOCAL-0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md) (virus sources, ICTV `ViralTaxon`) are **per-domain source records**; neither defines a shared architecture.
  - Each module **hand-rolls** its `Taxon`⟂`Strain` models + a bespoke adapt-on-ingest import; there is **no common base** and (before Stage 0) **no `source` provenance** on the strain rows.
  - The fork/collection machinery ([AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) ↔ [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md)) is the right primitive for "org edits its own copy", but LOCAL-0023 §Break (b) records it as a **decorative island** — `collectionId` is a write-only label no service reads.
- **Stage 1 shipped a HALF of the fork wiring, leaving the read/edit model incoherent (the correction this rewrite-over pins).** A 2026-06-18 audit (grounded against GitHub fork vendor-docs + the AgDR corpus) found the catalog read/edit/fork model carries base flaws that must be **fixed at the base, not papered over**:
  - **Dead active-collection control.** `use-collection-filters.ts` already calls `useData({ collectionId: activeCollectionId })`, but the catalog `api.getAll` is parameterless and the backend `findAll(orgIds, userId)` ignores `collectionId` and always returns the full viewable union — selecting a collection only changes the React-Query key, never the rows.
  - **Read/select asymmetry.** The access-resolver read-widens every `system:true` catalog's **rows** into `findAll`, but `accessibleWhere` has no `system` branch, so `GET /collections` never returns the reference catalog — its rows show in the data view with no selectable "Reference catalog" entry.
  - **Three conflated `default`-like containers** per (org, catalog module): the platform `system:true,defaultCollection:true` reference catalog; a **per-org empty `Default - <module>`** minted by `getOrCreateDefault` (a `defaultCollection:true` row into which nothing is ever filed — a write-behind-a-`GET`); and any fork. The FE `useDefaultCollection` resolves to the inert per-org `Default`, which never holds the reference rows the user actually sees.
  - **Orphaned contributions + source-prefix-only immutability.** `create()` defaults `collectionId:null`, so a contribution is reachable only via the `organizationId` branch, never via a collection; and reference-row immutability rests solely on the open `source` string not starting `org:` — no `col.system` backstop.
- **The pattern is canonical, not novel (boring choice).** The three origin classes map onto an established triad: **public-multi-source + curated common base** = the GBIF **backbone**; **conflict resolution** = MDM **golden-record** survivorship; **org-editable copy** = **fork-with-lineage** (GitHub, adopted as [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md)). GitHub's fork model has exactly **two addressable states** — the read-only upstream and the independently-owned fork — and provisions **no empty per-account placeholder** mirroring upstream; that is the canonical shape the corrected Stage-1 model adopts verbatim.
- **Gate A (existing AgDRs).** Composes — must not contradict — [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) (fork + read-vs-edit + org-owned-container), [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md) (Collection instantiation + record inheritance via the shared resolver — break (b) closed here for the catalog case), [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (the `Collection` entity + `system`/`forkable`/`forkedFromId` fields), [AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) (collection capability + `defineEditable` + single `onPatch` channel), [AgDR-0202](../AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md) (in-view edit, create keeps its submission button), [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (`BaseCollectionService` + batch delete/restore), [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (org-owned records + `createdById` attribution), [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) (the owning `Organization` / personal-lab), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL + org-scoped `where`, no tenant-RLS), [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)/[0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md) (per-domain source mappings under this kernel), and the **freemium axis** [AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md)/[AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) (fork is a PRO action — `RequiresProTierGuard` on `POST /fork`; a distinct monetisation axis this neither weakens nor strengthens).
- **Gate B (scope).** **Local.** The academic-catalog domain is non-generalisable to spr's B2B audience (same lock as LOCAL-0002 pt.10 / LOCAL-0044). The *generic* patterns (backbone + survivorship + fork) are industry-canonical (GBIF/MDM/GitHub) and are the **grounding**, not a paved extraction. This is a **rewrite-over** of this same record (build-phase, in-place per `AGENTS.local.md`): it pins the Stage-1 wiring + the corrections the original left implicit — no new primitive, no `supersedes:` chain.

## Options Considered

### Architecture (the kernel — unchanged)

| Option | Pros | Cons |
|--------|------|------|
| **A — Canonical per-domain backbone (adapt-on-ingest) + lightweight `source` provenance + read-only-as-system-collection + org fork-to-edit, staged (chosen)** | One coherent model across all Atlas modules; matches GBIF/MDM/GitHub canonical triad; honours per-source attribution; reuses the existing fork primitive; cheap floor, heavy machinery deferred | Three sub-builds to sequence; wires the LOCAL-0023 break-(b) machinery for the catalog case |
| B — Status quo: per-module ad-hoc, no cross-cutting model | Zero diff | Perpetuates the fragmentation; the multi-source + contribution intent has nowhere to live |
| C — Build the full GBIF/MDM backbone + survivorship engine now | Maximal capability up front | Over-engineering at today's single-primary reality (n=1 trap) |
| D — Drop adapt-on-ingest, store each source raw, reconcile at read-time | No transform step | Read-time reconciliation across heterogeneous shapes is far costlier; GBIF/MDM normalise on write |

### Stage 1 — catalog read/edit/fork wiring (the sub-decision this rewrite-over pins)

| Option | Pros | Cons |
|--------|------|------|
| **A — Selectable read-only reference + lazy org fork; DROP the per-org empty `Default` for catalog modules (chosen)** | Exactly the GitHub two-state fork model the AgDRs adopt; kills all the base flaws at once; the `!system` UI gate is one generic point reused by every collection module; reuses existing fork + resolver machinery | Contract regen (`findAll` gains `collectionId`) + cache-key change; `getOrCreateDefault` made catalog-aware |
| B — Keep the 3-way (system + per-org `Default` + fork), just wire the selector | Smaller conceptual change; contributions get a home without forking | Keeps a **second** editable container beside the fork — the "no third surface" violation GitHub/LOCAL-0046 reject; two `defaultCollection:true` rows persist; contributions bypass fork-with-lineage (no `forkedFromId`) |
| C — Contribute-new via per-org `Default`, fork only to edit reference rows | Add a new strain without copying the whole catalog | Splits org data across two containers (`Default` + fork) — "my copy" becomes a union the user must assemble; the selector cannot point at one coherent copy |
| D — Hide the active-collection selector for catalog modules (flat read-only list) | Smallest diff; honestly reflects today's dead control | Abandons the org-fork-to-edit capability (the whole point of Stage 1); regresses the product intent |

## Decision

Chosen: **Architecture A** (unchanged) **+ Stage-1-wiring A**, because the requirement is genuinely multi-source yet today's reality is single-primary, and because the canonical fork model the AgDRs already adopt **has exactly two addressable states** — so the corrected catalog model is a clean two-state fork overlay, not a three-container tangle:

1. **Adapt-on-ingest stays the default.** Each module's importer normalises its source(s) into the per-domain canonical `Taxon`⟂`Strain` schema (the GBIF interpretation step). Unchanged.
2. **`source` provenance is a cheap floor (Stage 0, shipped).** Every strain row carries an **open `String`** `source` (`'bacdive'`, `'virodb'`, `'org:<id>'`); `@@unique([source, externalId])`. The three origin classes are a **conceptual framing, never a closed enum** — a new source/origin-class needs no migration. `source` is **provenance, not an authorization key**.
3. **The catalog is a two-state fork overlay (Stage 1 — pinned here).** A catalog module exposes exactly two addressable states to a tenant:
   - **(a) the read-only reference catalog** — the `Collection { system: true, defaultCollection: true }`, owned by the platform org, **read-widened to every org** and now **selectable** (its `GET /collections` visibility is added so the user can pick it, marked read-only — closing the read/select asymmetry); it is the **read default**.
   - **(b) the org's own fork** — copy-with-lineage ([AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md)/[AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md)), created **lazily on first edit intent**, org-owned (`organizationId`, `createdById` attribution only), `forkedFromId` → the reference, rows re-stamped `source='org:<id>'`. It is the **editable copy**.

   There is **no third surface**: `getOrCreateDefault` is **catalog-aware** and does **not** mint a per-org empty `Default - <module>` for the Atlas catalog keys (the system catalog is the read default, the fork is the editable copy).
4. **Reads are scoped to the active collection.** Catalog `findAll` takes an optional `collectionId`: a viewable system-catalog id → the reference rows; a fork id → the org's copy; absent → the full viewable union (back-compat). `collectionId` enters the list **cache key**. Selection picks the namespace (GitHub: *"you either view upstream or work in your fork"*).
5. **Writes are filed into the fork, and immutability is anchored on collection identity.** `create()`/`update()` targeting an editable (fork) collection stamp `collectionId = fork.id` (no orphaning at `null`). Reference-row immutability is anchored on **`col.system`** (the row's collection is a system catalog), with the `source` not-`org:` check kept only as a provenance discriminator, not the sole guard.
6. **One generic edit gate.** The FE resolves `isEditable = !activeCollection?.system` **once** in the collection layout and threads it to the three channels — create (`renderEditor` + `newItemConfig`), in-cell edit (`useFieldPatch` + `defineEditable`), bulk delete (`useBatchDelete`) — so the UI mirrors the server invariant for **every** collection module, not just catalogs ([AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md)/[AgDR-0202](../AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md)).
7. **Survivorship stays deferred (Stage 2)** to a real second primary source — priority + "never silently reconcile" (GBIF/[LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) trip-wire (e)). The fork overlay and the backbone are **separate axes**.
8. **Boring choice (0 innovation tokens):** GBIF backbone + MDM survivorship + GitHub fork are the canonical patterns; OLS composes them, inventing nothing.

## Consequences (staged build — each stage independently shippable)

- **Stage 0 — shipped:** `source String` on the `*Strain` models + `@@unique([source, externalId])`; backfill (`'virodb'`/`'bacdive'`); per-source attribution in `docs/legal/data-sources.md` (issue **#631**, legal bucket). [LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)/[0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md) become mappings of this kernel.
- **Stage 1 — pinned by this rewrite-over (the base correction):**
  - **Backend:** `getOrCreateDefault` is catalog-aware (no per-org empty `Default` for Atlas keys; reference catalog is the read default); `accessibleWhere` gains a `system` branch so the reference catalog is **selectable read-only**; `canView`/`canEdit` get explicit `col.system` awareness (read-allow / write-deny) so the invariant does not rely only on the resolver; each catalog `findAll` accepts an optional viewable `collectionId` and scopes to it; the list **cache key** includes `collectionId`; `create()`/`update()` file into the active fork and anchor immutability on `col.system`.
  - **Contract:** `pnpm contract:generate` so `*ControllerFindAll` accepts the `collectionId` query param (`pnpm contract:check` green).
  - **Frontend:** the **single generic `!system` gate** in the collection layout; the reference catalog surfaced read-only in the selector; per-catalog `api`/`hooks` migrated to the generic CRUD factory (`useCreate`/`useUpdate`/`useDelete`/`useBatchDelete`, `identify*` retained), `getAll` forwarding `collectionId`; per-catalog `schema.ts` + `<X>Editor.tsx` (create form via `useDraftForm` + `SidebarForm*`), and page wiring (`renderEditor`, `newItemConfig`, `hasEdit:false`, `collection.editable.fields`, `useFieldPatch`, `useBatchDelete`) — line-for-line the established collection-module pattern (`contacts`).
  - **Freemium:** forking remains the PRO-gated action ([AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md)/[AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)); the two-state model does not change the gate.
- **Stage 2 — deferred:** survivorship (source-priority, conflict surfaced via a `status`/`mismatch` field, never silently reconciled).
- **No shared `Taxon` table is forced** across domains (viruses are ICTV realm-rooted — [LOCAL-0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md)); the shared layer is the architecture (origin classes + `source` provenance + two-state fork overlay), not one physical table.
- **Build-phase, zero users:** schema/model changes go through the `CLAUDE.local.md` DB-override gate (migrate reset).

## Baseline & Deviations

**Baseline:** [GitHub — About forks (fork = independently-owned copy-with-lineage; two states: read-only upstream + the fork)](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks) — **Accessed:** 2026-06-18
**Archived:** https://web.archive.org/web/20260618000000/https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks
**SourceTier:** vendor-docs
**Alignment:** Full (for the Stage-1 two-state fork overlay)

The backbone/provenance kernel additionally rests on [GBIF Backbone Taxonomy](https://www.gbif.org/dataset/d7dddbf4-2cf0-4f39-9b2a-bb099caae36c) (standards-body, **Partial** — survivorship deferred) and MDM golden-record survivorship.

**Verified aspects:**

- A fork is *"a new repository that shares code and visibility settings with the original 'upstream' repository"* — copy-with-lineage; the upstream is shown beneath the fork name (the `forkedFromId` pointer).
- *"Forks are … independent copies of repositories"* — the fork is independently owned; the catalog fork is org-owned with `createdById` attribution only.
- GitHub provisions **no empty per-account placeholder** mirroring upstream — exactly two addressable states (read-only upstream / the fork) — which is precisely why the corrected catalog model **drops** the per-org empty `Default - <module>`.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Survivorship engine | GBIF merges all sources by priority up front; MDM runs continuous match/merge/survivorship | Deferred to Stage 2 | Single-primary today; the merge engine blind to a real 2nd source is the n=1 trap |
| Backbone scope | GBIF: one global backbone for all life | Per-domain canonical schema (DwC for cellular, ICTV for viral) | Viruses cannot share the DwC `Taxon` (LOCAL-0044) |
| Default container | GitHub: no per-account placeholder; upstream is the read default | Catalog modules mint no per-org empty `Default`; the system catalog is the read default | Matches GitHub's two-state model; removes the conflated third container |
| Read scope | GitHub: you view upstream OR your fork | `findAll` scoped by active `collectionId` (system→reference, fork→org copy) | Makes the already-present (but dead) active-collection selector load-bearing |

## Artifacts

- This AgDR (rewrite-over — pins the Stage-1 wiring + the base correction)
- [GitHub — About forks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks) — vendor-docs — the two-state fork-with-lineage baseline
- [GBIF Backbone Taxonomy](https://www.gbif.org/dataset/d7dddbf4-2cf0-4f39-9b2a-bb099caae36c) — standards-body — multi-source backbone + per-record provenance
- [GBIF — Taxonomy interpretation (adapt-each-source-to-canonical)](https://techdocs.gbif.org/en/data-processing/taxonomy-interpretation) — standards-body — the adapt-on-ingest step
- [Golden record (informatics) — Wikipedia](https://en.wikipedia.org/wiki/Golden_record_(informatics)) — independent reference — MDM match/merge/survivorship + provenance layer
- Related AgDRs: [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) (fork model), [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md) (collection/fork — break (b) closed here), [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) (Collection entity), [AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) + [AgDR-0202](../AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md) (edit-UX), [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (BaseCollectionService), [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (org-owned records), [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) (owning org), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (authorization), [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) + [AgDR-LOCAL-0044](AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md) (source mappings), [AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md) + [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) (fork = PRO), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (the LOCAL override this exercises)
