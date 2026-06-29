---
id: AgDR-LOCAL-0002
timestamp: 2026-05-28T22:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
user_validated_date: 2026-05-28
user_validated_by: Gabriel Mille
license: CC-BY-4.0
license_osi: not-applicable
cost_model: freemium-gated
cost_exception_reason: BacDive (DSMZ) data is CC-BY 4.0 — a GENERAL licence permitting commercial use with attribution (NOT academic-only). Separately, the DSMZ about page asks commercial users to "contact us", and the EU Database Directive 96/9/EC Art.7 sui-generis right (distinct from, and surviving, CC-BY) covers bulk extraction of the ~90k-strain dump. Build-phase implementation (zero users) is AUTHORISED now (PO decision, 2026-06-16); only the DSMZ commercial-licence email + go-live sign-off are deferred to the legal pre-GA pass (PO-owned), enumerated in this AgDR's Consequences trip-wire (a). The dual residual risk (R1 entity-level commercial use, R2 sui-generis on the bulk dump) is recorded in §Decision, not softened.
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
---

# Munin Atlas catalog data — BacDive (bacteriology) + Darwin Core `Taxon` + source-specific `Strain` model, ID-anchored idempotent ingestion

> In the context of OLS Munin Atlas catalogs, facing per-module reference-data needs, I source canonical databases (BacDive for prokaryotes; MycoBank pending for fungi) via ID-anchored upsert into Darwin Core `Taxon` + source-specific `Strain`, to deliver reliable attributed re-syncable catalog data, accepting CC-BY attribution and a DSMZ commercial-contact gate before GA.

## Context

- OLS modules split between two platforms (cf. [`docs/explanation/design-direction.md`](../../explanation/design-direction.md) + [`apps/web/src/lib/accent-colors.ts`](../../../apps/web/src/lib/accent-colors.ts)): **Munin Atlas** (`/atlas/*`, `platform: 'atlas'` in feature `definition.ts`) hosts catalog/reference modules ; **Hugin Lab** (`/lab/*`) hosts workflow modules. Today Munin Atlas has exactly 2 features: `bacteriology` and `mycology`.
- The current Prisma model `Bacterium` ([`apps/api/prisma/schema.prisma:227`](../../../apps/api/prisma/schema.prisma)) is clinical-diagnosis-shaped — flat `species` + `strain` strings + biochemical-test booleans (`catalase`, `oxydase`, `coagulase`, `lactose`, `indole`, `mannitol`, `mobilite`, `hemolyse`). It carries no taxonomic hierarchy, no external anchors (`BacDive_ID`, `DSM_Number`, accessions), no provenance — it is heritage from the pre-Munin OLS backend and does not deliver what `/atlas/bacteriology` promises (a catalog browse experience).
- We hold a **90 485-strain `bacdive_all_strains_merged.json` snapshot** (122 MB) prepared by an OLS associate. Format confirmed BacDive by anchor fields (`BacDive_ID`, `DSM_Number`, `Detail_View=bacdive.dsmz.de/strain/<id>`, hierarchical `Taxonomy` string). 21 stable fields union'd over the first 200 records: `BacDive_ID, DSM_Number, Description, Detail_View, Culture_Collection_Number, Taxonomy, Type_Strain, Gram_Stain, Cell_Shape, Motility, Colony_Incubation_Period, Culture_Medium, Growth_Temperatures_Positive, Enzymes, Metabolite_Utilization, Isolation_Sample_Type, Isolation_Country, Isolation_Location, Biosafety_Level, 16S_Sequence_Accessions, Genome_Sequence_Accessions`.
- **BacDive** ([bacdive.dsmz.de](https://bacdive.dsmz.de/about), Leibniz Institute DSMZ, Braunschweig) is the world-canonical catalog for prokaryotic strain data — peer-reviewed ([Schober et al. 2025, *NAR*, doi:10.1093/nar/gkae959](https://doi.org/10.1093/nar/gkae959)), under **CC-BY 4.0** (a general licence permitting commercial use with attribution — **not** academic-only), with the DSMZ about page **additionally** asking commercial users *"If you wish to use BacDive commercially contact us"* (a separate commercial-contact request, no published price list). Note the **EU Database Directive 96/9/EC Art.7 sui-generis right** is distinct from CC-BY and survives it — bulk-loading the ~90k dump is "extraction of a substantial part", a right CC-BY attribution does not extinguish (see §Decision residual risk R2). BacDive's `Taxonomy` field is fed by **LPSN** ([lpsn.dsmz.de](https://lpsn.dsmz.de/), co-hosted at DSMZ since 2020) — the canonical nomenclature reference for prokaryotes — so importing BacDive carries LPSN-conformant names without a separate fetch.
- **Darwin Core** ([dwc.tdwg.org/terms/](https://dwc.tdwg.org/terms/), TDWG standards body) provides the international canonical hierarchical taxonomy vocabulary: `kingdom`, `phylum`, `class`, `order`, `family`, `genus`, `specificEpithet`, `scientificName`, `taxonRank`, `taxonomicStatus`. **No DwC term for "type strain"** — that is BacDive-specific (DSMZ designates type strains per the International Code of Nomenclature of Prokaryotes, ICNP).
- **Mycology source candidate**: **MycoBank** ([mycobank.org](https://www.mycobank.org/), Westerdijk Fungal Biodiversity Institute, federated with Index Fungorum at Kew). MycoBank fetch this session returned `Loading…` — canonical-source status to confirm in a follow-up. Either way, the `Taxon` shape (DwC) works for fungi (`kingdom=Fungi`), so the Taxon model is reusable when the mycology source lands; only the source-specific `Strain`-equivalent table is per-module.
- **OLS is a commercial SaaS** (4 associates, freemium product, paid tiers planned). Free-vs-paid module placement does *not* change commercial-licence applicability for scientific DBs: BacDive evaluates at the **entity** level (OLS = commercial entity → any embedding in OLS is commercial use). Cf. standard practice across NCBI / Reaxys / BacDive licensing. → Gate to address with DSMZ before bacteriology module reaches GA.
- The current clinical-identification endpoint (`BacteriologyService.identifyByProfile`, `IdentifyBacteriumDto` taking catalase/oxydase/coagulase/lactose/indole/mannitol/mobility/gram/morpho/hemolyse) is a real OLS feature ; it can be preserved by keeping those columns as **optional** fields on the new `BacterialStrain` model (any strain may carry a clinical profile, none is required by BacDive).
- Zero users in production (`AgDR-0085` expand-contract migration applies ; per CLAUDE.local.md "Override gate: DB schema", direct schema rewrite + `pnpm prisma migrate reset` is authorised pre-launch).
- **PO decision (2026-06-16): implement BacDive NOW in build-phase**, without having yet contacted DSMZ and without a commercial agreement. The schema refactor + ingestion proceed immediately; the gate is on **go-live, not implementation**. The DSMZ commercial-licence email + go-live sign-off are deferred to the legal pre-GA pass (see trip-wire (a)). The residual risk is recorded honestly below (§Decision pt.11) and PO-owned — it is **not** softened away.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Refactor to `Taxon` (Darwin Core) + `BacterialStrain` (BacDive-shape, anchors + properties) + clinical optional (chosen)** | Aligns with Munin Atlas product promise (catalog); BacDive_ID + DSM_Number enable idempotent re-sync from upstream; DwC `Taxon` reusable for mycology + future Munin catalogs; clinical identification endpoint preserved as filtered-search over strains; explicit provenance, citation, attribution surfaces | One-time schema migration + ingestion script work (~90 k upserts, idempotent); commercial-licence-contact DSMZ gate before GA; UI needs catalog browser + strain detail pages |
| B — Keep current `Bacterium` clinical-only, map subset of BacDive fields | No schema migration ; ingestion can flatten BacDive into existing columns | Loses ~80 % of BacDive (no taxonomic hierarchy stored, no external anchors → no re-sync, no citation deep-link, no accessions, no isolation, no biosafety, no type-strain marker); perpetuates "atlas module that isn't a catalog" architectural drift |
| C — Dual-model: keep `Bacterium` (clinical) + add `BacterialStrain` (catalog) beside | Backward-compat with current clinical endpoint with zero touch | Two parallel models for the same domain entity → query/aliasing overhead, doubled maintenance, orphan clinical table accrues curation tax indefinitely ; clinical-strain join becomes a permanent foot-gun |

## Decision

Chosen: **Option A — refactor to `Taxon` (Darwin Core-aligned hierarchical) + `BacterialStrain` (BacDive-shape with external anchors) + clinical fields preserved as optional Strain properties**, because:

1. **Product-promise alignment**: Munin Atlas (`/atlas/*`) is defined as the *catalog* platform of OLS (cf. [`design-direction.md` §Visual identity, "Munin Atlas (catalog + Atlas modules)"](../../explanation/design-direction.md)). The current clinical-only `Bacterium` does not deliver a catalog ; refactor is what makes the module honest to its `/atlas/bacteriology` route.
2. **Canonical-source adoption**: BacDive (DSMZ Leibniz Institute) is the world-canonical strain catalog for prokaryotes, peer-reviewed and continuously updated (per [Schober et al. 2025 *NAR*](https://doi.org/10.1093/nar/gkae959)); building OLS bacteriology on it inherits scientific authority OLS could not produce in-house, and lets future re-syncs propagate upstream curation.
3. **Standard-aligned hierarchy**: Darwin Core (TDWG) is the international standard taxonomy vocabulary; using its canonical rank chain (`kingdom > phylum > class > order > family > genus > specificEpithet`) makes the `Taxon` model interoperable cross-database (NCBI Taxonomy, GBIF, etc.) and **reusable for the mycology module** (same hierarchy, `kingdom=Fungi`), avoiding a parallel taxonomy table per Atlas module.
4. **Schema separation `Taxon` ⟂ `Strain` is normal form**: a taxon is the abstract entity (species *Escherichia coli*); a strain is a concrete deposit (DSM 30083, ATCC 25922, …). Many strains per taxon. Foreign key `BacterialStrain.taxonId → Taxon.id`. Tabular flattening (Option B's path) would denormalise both.
5. **ID-anchored idempotent upsert**: `BacterialStrain.bacdiveId Int @unique` is the load-bearing constraint enabling re-runs of the import script to converge to the upstream state without duplicates and without manual data-cleanup ; explicit `dsmNumber` and `cultureCollectionNumbers[]` give cross-collection citation depth (ATCC, JCM, CIP, NCTC…).
6. **Clinical endpoint backward-compat**: keep `catalase`, `oxydase`, `coagulase`, `lactose`, `indole`, `mannitol`, `mobilite`, `hemolyse`, `gram`, `morpho` as optional fields on `BacterialStrain` ; the existing `BacteriologyService.identifyByProfile` becomes a filter query over strains carrying a clinical profile. **More strain candidates to match against** is a strict improvement.
7. **Mycology forward-compat**: a `Taxon` modelled on DwC works equally for the future `FungalSpecimen` (or `MycologySpecimen`) model when mycology source lands (MycoBank or equivalent). One AgDR-LOCAL covers both Munin Atlas modules ; no per-module decision needed unless the source choice itself is contested for mycology.
8. **Free-tier ≠ non-commercial use**: standard scientific-DB licensing (NCBI / Reaxys / BacDive) evaluates use at the entity level. OLS = commercial SaaS entity → any embedding of BacDive in OLS, in any tier, is commercial use. Free placement does not bypass DSMZ's "contact us for commercial" line. → Gate explicitly listed in Consequences trip-wires.
9. **Boring choice (0 McKinley innovation tokens)**: source-from-canonical-DB + normalise-by-ID + DwC-aligned hierarchy + idempotent upsert are the boring industry pattern (GBIF, OBIS, EOL, BHL — all do this). No novel mechanism invented here; this is OLS catching up to the SaaS-science conventional path.
10. **Override mechanism**: the paved-road `templates/backend/apps/api/prisma/schema.prisma` does not define a `Bacterium` model (generic B2B SaaS has no scientific catalog domain), so this AgDR-LOCAL is **net-new** (no `supersedes:`) per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) ; the academic-catalog domain is non-generalisable to spr's audience, locking the decision LOCAL.
11. **Residual risk — recorded, NOT softened (PO decision 2026-06-16: implement now in build-phase)**. Implementing BacDive carries two real risks the CC-BY licence does **not** dispose of, both PO-owned:
    - **R1 — entity-level commercial use.** CC-BY 4.0 permits commercial use, but the DSMZ about page *additionally* asks commercial users to contact them. OLS is a commercial SaaS entity, so any-tier embedding is the commercial use DSMZ asks about — unresolved until the pre-GA email (trip-wire (a)).
    - **R2 — sui-generis database right (EU Database Directive 96/9/EC Art.7).** Bulk-loading the ~90k-strain dump is "extraction / re-utilisation of a substantial part" — a right *separate from* copyright that **survives** the CC-BY licence (attribution compliance does not extinguish it). The exposure exists at Directive level regardless of attribution; precise French transposition (CPI L341-1) is a legal-pass question.
    Neither risk blocks build-phase implementation (zero users); both are dated and PO-owned. Fallbacks in trip-wire (a) (academic-tier-only / NCBI public-domain subset / drop the module) remain available if DSMZ refuses or the sui-generis exposure is judged too high pre-GA. Per authority-precedence ([AgDR-0176](../AgDR-0176-citation-source-quality-extension.md)), this corrects the over-reassuring `docs/explanation/business-model.md:177` ("licence permissive, commercial use allowed") by ADDING the two missing caveats (R1, R2) — the line is not false, it is incomplete.

## Consequences

- **New Prisma models** (in `apps/api/prisma/schema.prisma`, shared-reference table conventions per existing `Bacterium`/`Fungus` precedent — no `ownerId`, no `deletedAt`, reference data common to all users):
  - `Taxon` — DwC-aligned hierarchical taxonomy, indexed on `scientificName` and `(genus, specificEpithet)`.
  - `BacterialStrain` — BacDive-shape strain, FK `taxonId → Taxon.id`, `bacdiveId Int @unique`, optional clinical fields.
- **Old `model Bacterium`** — deprecated through expand-contract ([AgDR-0085](../AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md)) ; since OLS has zero production users, the contract phase is immediate (drop the table after the new path validates locally — CLAUDE.local.md DB schema override gate).
- **Ingestion script** `apps/api/scripts/import-bacdive.ts` _(planned — not yet implemented)_ — streaming JSON parse (122 MB file, can't fit fully in memory comfortably), upsert by `bacdiveId`, parses `Taxonomy` string into Taxon row, parses multi-valued fields by their explicit delimiters (`|` for accessions/temperatures, `,` for culture collection numbers), strips inline `<I>…</I>` HTML observed in `Isolation_Sample_Type`. Idempotent re-run.
- **Service layer** `apps/api/src/modules/bacteriology/bacteriology.service.ts` refactored — `findAll`, `findById`, `search`, `identifyByProfile` rewritten over `BacterialStrain` (with join to `Taxon` when needed). `identifyByProfile` becomes a Prisma `where` over the optional clinical columns ; matching score logic unchanged.
- **DTO + API contract** ([AgDR-0080](../AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) — Zod DTOs updated, `openapi.json` regenerated, orval frontend client regenerated.
- **Frontend** `apps/web/src/features/bacteriology/` — page becomes a catalog browser (search by name, filter by taxon hierarchy, biosafety level, type-strain marker, etc.) ; strain detail page added (`/atlas/bacteriology/strain/:bacdiveId`). The clinical identification quiz remains available.
- **Attribution surfaces** (CC-BY 4.0 art. 3 obligation):
  - In-UI block on each catalog page citing BacDive (Schober et al. 2025) + DOI deep-link + snapshot date.
  - New `docs/legal/data-sources.md` (or `LICENSE-DATA.md`) listing BacDive sourcing, snapshot date, retrieval method, CC-BY 4.0 attribution text.
  - `BacterialStrain.detailViewUrl` field stores the `bacdive.dsmz.de/strain/<id>` deep-link surfaced as "View on BacDive →" on strain detail.
- **Trip-wires (must re-evaluate before / when these change)**:
  - **(a) Commercial-licence contact with DSMZ + sui-generis sign-off — pre-GA legal gate, NOT a build-phase blocker.** Build-phase implementation (schema + ingestion) is authorised NOW (PO decision 2026-06-16, zero users). Deferred to the legal pre-GA pass (PO-owned): send a short query to BacDive describing OLS (commercial SaaS, freemium, embedding the BacDive catalog), request licensing terms in writing, AND obtain a sign-off on the Art.7 sui-generis exposure (R2). Record both in `docs/legal/data-sources.md`. The module must not reach GA / real users until resolved. If DSMZ refuses or prices it out of reach, fallback: (i) keep bacteriology academic-tier-only, (ii) switch to NCBI Taxonomy public-domain subset (loses strain detail), (iii) drop the module pre-GA.
  - **(b) Provenance documented** — confirm with the associate: BacDive snapshot date (the JSON's internal export date if any, else the file mtime 2026-05-06), retrieval method (official BacDive download tool / API export / web scrape / other). Record in `docs/legal/data-sources.md`. Provenance does not change the licence (CC-BY 4.0 governs the data wherever it travels) but it documents auditability.
  - **(c) Mycology source confirmed** — re-fetch MycoBank ([mycobank.org](https://www.mycobank.org/page/Home)) ; if `Loading…` persists, fall back to Index Fungorum ([indexfungorum.org](http://www.indexfungorum.org/), Royal Botanic Gardens Kew, maintenance unclear) or wait until associate provides a mycology snapshot. Mycology refactor can land in a separate session ; the `Taxon` model created by this AgDR-LOCAL is already mycology-ready.
  - **(d) BacDive licence change** — if DSMZ tightens CC-BY 4.0 or restructures the dataset, re-run the import or fall back to NCBI Taxonomy procaryote subset (public domain, less detail) ; the trip-wire is the `LICENSE-DATA.md` snapshot of the licence text dated at first ingestion.
  - **(e) Multi-source taxonomy drift** — if NCBI / LPSN / BacDive ever disagree on a name, default to the BacDive `Taxonomy` field (the source we import) ; surface the conflict in a `taxonomic_status` column populated from BacDive's status or a `mismatch` flag, never silently reconcile.
  - **(f) DwC term evolution** — Darwin Core ratifies terms periodically (TDWG); track via `dwc:` namespace stability ; trip-wire when a term used here is deprecated.

## Baseline & Deviations

**Baseline:** [Darwin Core (TDWG) Quick Reference Guide — Taxonomy and Occurrence terms](https://dwc.tdwg.org/terms/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://dwc.tdwg.org/terms/
**SourceTier:** standards-body
**Alignment:** Partial (the `Taxon` model adopts DwC taxonomic ranks verbatim ; the `BacterialStrain` model is BacDive-shape, not DwC-Occurrence, because the data is strain-deposit centric, not occurrence/observation centric)

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Type-strain marker | No DwC term for type strain / type material | `isTypeStrain: Boolean` on `BacterialStrain` (sourced from BacDive `Type_Strain` field) | BacDive's type-strain designation follows ICNP and is a high-value scientific attribute; loss of it would betray BacDive sourcing |
| Geographic occurrence | DwC `decimalLatitude`, `decimalLongitude`, `locality`, `country` (structured) | Raw `isolationCountry: String?`, `isolationLocation: String?` (textual) | BacDive does not provide structured lat/lon — only textual locality strings; no source data to populate the structured DwC fields |
| Taxonomic identifier | DwC `taxonID` (single canonical LSID/URI per taxon) | OLS `Taxon.scientificName` + computed key `(genus, specificEpithet)`; separately `BacterialStrain` has multiple anchors (`bacdiveId`, `dsmNumber`, `cultureCollectionNumbers[]`) | DwC `taxonID` is taxon-level; BacDive's anchors are strain-level (the strain is what we import, the taxon is derived). Multi-collection accession is BacDive native (one strain ↔ many collection numbers across ATCC/DSM/JCM/CIP/…). |
| Author/citation per record | DwC `bibliographicCitation` per occurrence | One global attribution block per Munin Atlas page citing BacDive + LPSN, plus `Strain.detailViewUrl` per strain | Per-record citation overkill at 90 k strains; aggregated attribution + deep-link satisfies CC-BY 4.0 art. 3 |

## Artifacts

- This AgDR
- [BacDive — About (CC-BY 4.0 terms, commercial-contact line)](https://bacdive.dsmz.de/about) — vendor-docs SourceTier — canonical source, licence terms
- [EU Database Directive 96/9/EC Art.7 — sui-generis right (WIPO Lex mirror)](https://www.wipo.int/wipolex/en/text/126788) — standards-body SourceTier — the bulk-extraction right (R2), separate from and surviving CC-BY
- [BacDive — API documentation](https://api.bacdive.dsmz.de/) — vendor-docs SourceTier — endpoint shape (informative ; the import uses the JSON dump in `bacdive_all_strains.zip`, not the live API, per OLS associate's prep)
- [Schober I., et al. (2025). BacDive in 2025: the core database for prokaryotic strain data. *Nucleic Acids Research*, 53(D1)](https://doi.org/10.1093/nar/gkae959) — peer-reviewed primary literature — canonical citation for any attribution
- [LPSN — List of Prokaryotic names with Standing in Nomenclature](https://lpsn.dsmz.de/) — vendor-docs SourceTier — co-hosted at DSMZ, feeds BacDive's `Taxonomy` field
- [Freese H. M., et al. (2026). TYGS and LPSN in 2025: a Global Core Biodata Resource. *Nucleic Acids Research*, 54, D884–D891](https://doi.org/10.1093/nar/gkae1011) — peer-reviewed primary literature — LPSN canonical citation
- [Darwin Core (TDWG) — Quick Reference Guide](https://dwc.tdwg.org/terms/) — standards-body SourceTier — international taxonomy vocabulary
- [NCBI Taxonomy](https://www.ncbi.nlm.nih.gov/taxonomy/) — vendor-docs SourceTier — US public-domain fallback (covers ~10 % of described prokaryote species, less depth than BacDive)
- [MycoBank](https://www.mycobank.org/) — pending — candidate canonical source for mycology module (status to confirm in follow-up)
- [Index Fungorum](http://www.indexfungorum.org/) — vendor-docs SourceTier — alternative mycology nomenclature (Royal Botanic Gardens, Kew)
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — the LOCAL override mechanism this AgDR exercises
  - [AgDR-0085](../AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md) — expand-contract migration this refactor follows
  - [AgDR-0086](../AgDR-0086-db-seeding-prisma-faker-fishery-stack.md) — seed stack (for test data ; this AgDR adds production catalog data import, distinct concept)
  - [AgDR-0084](../AgDR-0084-prisma-as-the-orm.md) — Prisma as ORM, target of the new models
  - [AgDR-0080](../AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md) — contract regeneration after service refactor
  - [AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) — precedent for the OLS-domain LOCAL decision pattern
  - [AgDR-LOCAL-0046](AgDR-LOCAL-0046-munin-atlas-catalog-data-architecture-multi-source-backbone-fork.md) — the cross-cutting Atlas catalog-data kernel (backbone + multi-source `source` provenance + org fork-to-edit); this per-domain source record is a mapping under it