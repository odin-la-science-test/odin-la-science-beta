---
id: AgDR-LOCAL-0044
timestamp: 2026-06-16T18:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
user_validated_date: 2026-06-16
user_validated_by: Gabriel Mille
license: CC-BY-4.0
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
---

# Munin Atlas virology catalog — open-licence source set (BV-BRC/UniProt/RCSB-PDB/NCBI/InterPro/ClinicalTrials.gov) + ICTV-rank `ViralTaxon` + source-specific `ViralStrain` schema

> In the context of adding a virology catalog to Munin Atlas backed by a reference-strain ViroDB, facing the fact that viruses do not fit the bacteriology `Taxon`/`Strain` shape, I source six open-licence databases (all commercial-OK with attribution) into an ICTV-rank `ViralTaxon` + `ViralStrain` model, to deliver an attributed virus catalog with **no commercial-licence gate**, accepting per-source attribution. Two-way door.

## Context

- The Munin Atlas platform (`/atlas/*`, `platform: 'atlas'`) hosts catalog/reference modules. Today it has two: `bacteriology` and `mycology` ([AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)). The PO is adding a **third Atlas module, `virology`** ("Atlas virologie"), backed by a **ViroDB** dataset: `ViroDB-SoucheRef-Uniquement.zip` (5.64 MB) holding **18 206 reference virus strains** (the most scientifically load-bearing subset); a further ~15.4 M non-reference strains are explicitly **deferred** (a later ingestion concern, not in scope here).
- **Why a sibling of [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md), not a reuse**: LOCAL-0002 §Decision pt.3/pt.7 made the Darwin Core `Taxon` model reusable for *kingdom-rooted cellular life* (bacteria, fungi). Viruses break those assumptions — the canonical authority (**ICTV**) uses a **realm-rooted 15-rank hierarchy** (not kingdom-rooted), classifies additionally by **Baltimore genome group** (a genome-composition axis with no cellular analogue), and virus genomes are frequently **segmented**, with a **host** and sometimes a **vector**. DwC `Taxon` cannot host this; LOCAL-0002 pt.7 itself names "the source choice is contested for [a module]" as the trigger for a per-module record. So virology earns its own sibling AgDR-LOCAL.
- **The source set is materially better-licensed than BacDive.** The PO supplied six sources; each was verified against its own primary terms page (not the PO's summary). All six permit **commercial** embedding in a paid SaaS, with attribution only — **none carries a DSMZ-style "contact us for commercial" gate**. This is the decisive difference from bacteriology: virology has **no commercial-licence blocker to GA** ([AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) trip-wire (a) / issue #10 does **not** transfer to virology).
- **Most of the module is pure-implementation under existing kernels.** `virology` = `kind:'product'` ([AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) / [AgDR-LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)), `platform:'atlas'` (add to `MUNIN_ATLAS_KEYS`, within-platform — no new platform, [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) trip-wire does not fire), `collection:{views:['table','cards']}` ([AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md)), Collection page-shape via `createCollectionPage` ([AgDR-0230](../AgDR-0230-page-shape-layout-paradigm-taxonomy.md) / [AgDR-LOCAL-0034](AgDR-LOCAL-0034-module-layout-paradigm-taxonomy.md)), `guestAccess:'read'` Atlas FREE tier ([AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)). The module-creation tutorial already uses `virology` as its worked placeholder. Only the **source set** and the **virus schema** are genuinely new — this AgDR records exactly those.

## Source set (verified against primary terms — all commercial-OK)

| Source | Data | Licence (primary-verified) | Commercial | Attribution obligation |
|--------|------|----------------------------|------------|------------------------|
| **UniProt** | protein mapping, GO terms, localisation, PPI, surface proteins | CC-BY 4.0 ([uniprot.org/help/license](https://www.uniprot.org/help/license)) | Yes | Cite UniProt |
| **RCSB PDB** | 3D protein structures | CC0 1.0 ([rcsb.org/pages/usage-policy](https://www.rcsb.org/pages/usage-policy)) | Yes (unrestricted) | Encouraged, not required |
| **InterPro / EMBL-EBI** | protein domains/families/motifs | CC0 1.0 ([interpro license](https://interpro-documentation.readthedocs.io/en/latest/license.html)) | Yes | Cite + keep copyright statement |
| **BV-BRC** | taxonomy, genomes, virus base characteristics, protein lists | US-gov (NIAID/NIH) public domain *of the aggregated GenBank/NCBI records* | Yes | "Data sourced from BV-BRC" + underlying accessions |
| **NCBI / PubMed** | publication metadata (titles, dates, journals) | US-gov (NLM/NIH) public domain ([ncbi policies](https://www.ncbi.nlm.nih.gov/home/about/policies/)) | Yes | Cite NCBI/PubMed; **no NLM/NIH logo** |
| **ClinicalTrials.gov** | vaccines in development / approved | US-gov (NIH) public domain | Yes | "Courtesy of the National Library of Medicine" |

**ICTV** (International Committee on Taxonomy of Viruses, [ictv.global](https://ictv.global/)) is the world nomenclature authority for viruses (the LPSN analogue). Its Virus Metadata Resource (VMR) is **CC-BY 4.0**. ICTV alignment + the exact ICTV/VMR licence-for-commercial-embedding are a **PO-to-confirm fact** (trip-wire (a)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — WRITE-NEW AgDR-LOCAL-0044: adopt the six open-licence sources + a virus-specific `ViralTaxon`(ICTV-rank)/`ViralStrain` schema; reuse the whole existing module kernel (chosen)** | Records the two genuinely-new things once; keeps LOCAL-0002 honestly bacteriology-scoped; no commercial gate so virology reaches GA independently of the DSMZ negotiation; reuses KIND/platform/collection/page-shape so the module is fast scaffolding | One new schema family to maintain; three source caveats to honour; ICTV licence + per-field provenance are PO-to-confirm facts |
| B — REWRITE-OVER LOCAL-0002 into a multi-source "Atlas catalog data" AgDR covering bacteria+fungi+viruses | One catalog-data file | Bloats LOCAL-0002's BacDive/DwC-specific body; mixes the DSMZ-commercial-gate story with the no-gate virus story; loses the clean per-domain trip-wire separation |
| C — Force viruses into the DwC `Taxon` model (reuse LOCAL-0002 verbatim) | No new schema | Wrong: ICTV's realm-rooted ranks + Baltimore axis + segmented genomes + host/vector do not fit DwC; would denormalise or drop load-bearing virus attributes |
| D — Ship a thin `virology` placeholder module now, record the source/schema later | Fast surface presence (a third Atlas card) | Ships an Atlas catalog with no catalog data — the exact "atlas module that isn't a catalog" drift LOCAL-0002 §Decision pt.1 rejects |

## Decision

Chosen: **Option A**, because the six sources are primary-verified commercial-OK (so virology has no licensing blocker BacDive cannot escape), and viruses genuinely need their own schema the DwC model cannot host. Scope:

1. **Sources:** adopt the six open-licence databases above as the ViroDB source set; treat ICTV/VMR as the nomenclature authority pending the PO's ICTV-licence confirmation.
2. **Schema (new Prisma models, shared-reference shape — no `ownerId`/`deletedAt`, per the `Bacterium`/`Fungus` precedent):**
   - `ViralTaxon` — ICTV-aligned hierarchy (realm → kingdom → phylum → class → order → family → genus → species, the 15-rank ICTV chain), `genomeComposition` (Baltimore group enum), binomial `scientificName`.
   - `ViralStrain` — source-specific reference-strain row, FK `taxonId → ViralTaxon.id`, an external anchor `@unique` for idempotent upsert, plus `hostRange[]`, `vector?`, `segmentCount?`, `genbankAccessions[]`, `pdbStructureIds[]`, `uniprotAccessions[]`.
3. **No commercial-licence gate.** Unlike BacDive ([AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)), these sources license/waive their sui-generis database right (CC-BY §4 grants extraction/reuse; CC0 waives it; US-gov works have no EU maker), so the module may ship to **any tier including paid** with attribution only.
4. **Reuse the kernel; record only source+schema here.** `kind:'product'`, `platform:'atlas'` (+`MUNIN_ATLAS_KEYS`), collection views, page-shape, guest read — all pure-implementation under the existing AgDRs cited above; the `virology` PRODUCT classification is added to LOCAL-0030's table in place (rewrite-over).
5. **Boring choice (0 innovation tokens):** source-from-canonical-DB + normalise-by-ID + standard-hierarchy + idempotent upsert is the same boring pattern as LOCAL-0002 (GBIF/OBIS/EOL do this); only the hierarchy authority (ICTV vs DwC) differs.

## Consequences

- **New Prisma models** `ViralTaxon` + `ViralStrain` in `apps/api/prisma/schema.prisma` (shared-reference conventions). Hash-pinned by this AgDR's `verifications`.
- **Module scaffold** (pure-implementation): `apps/web/src/features/virology/definition.ts` mirroring `bacteriology`; add `'virology'` to `MUNIN_ATLAS_KEYS` (`module-catalogue.ts`); add the `virology` PRODUCT row to [AgDR-LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) §2 (in-place rewrite-over); register its `entitySlug` in the [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) morph map; Collection page via `createCollectionPage`.
- **Ingestion** `apps/api/scripts/import-virodb.ts` _(planned — not yet implemented)_ — streaming parse of `ViroDB-SoucheRef-Uniquement.zip` (18 206 ref strains), idempotent upsert by the chosen external anchor, parse the ICTV rank chain into `ViralTaxon`. The ~15.4 M non-reference strains are out of scope (deferred).
- **Attribution surfaces** — create the long-overdue **`docs/legal/data-sources.md`** (promised by [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) §Consequences but never written; `docs/legal/` does not exist) listing per-source attribution for **both BacDive and the six virology sources**: UniProt CC-BY citation, RCSB structure-author credit, InterPro "cite + keep copyright statement", "Data sourced from BV-BRC" + the underlying accessions, "Courtesy of the National Library of Medicine" for NCBI/PubMed/ClinicalTrials.gov, an explicit **no-NLM-logo** rule, and (when confirmed) the ICTV/VMR CC-BY citation.
- **Trip-wires (re-evaluate when these change):**
  - **(a) ICTV alignment + licence — PO-to-confirm FACT.** Confirm ViroDB's taxonomy follows ICTV nomenclature and obtain ICTV/VMR's commercial-embedding terms in writing (CC-BY 4.0 permits commercial use, but verify no "unless otherwise noted" carve-out — same discipline as LOCAL-0002 trip-wire (a), expected to be **lighter**, not a DSMZ-style blocker). Record in `data-sources.md`.
  - **(b) Per-field provenance — PO-to-confirm FACT.** Document which of the six sources each ViroDB field came from, and whether any curated/derived field carries its own licence. The file is in the PO's Downloads, not in-repo; provenance goes in `data-sources.md`.
  - **(c) ClinicalTrials.gov static-copy tension.** NLM "requests that users please not make static copies of studies or search results." Decide per the data: either **deep-link live** to the trial (trials data is volatile anyway) or document the snapshot as a conscious choice. The other five sources are reference data well-suited to a static snapshot.
  - **(d) NCBI third-party carve-out.** Ingest only the PD molecular/metadata layer; **never** ingest PMC full-text article bodies or OMIM (third-party copyright). Never use the NLM/NIH logo (barred for private-sector use) — text acknowledgement only.
  - **(e) BV-BRC contractor-PD nuance.** BV-BRC is a University-of-Chicago NIAID grantee (U24AI183849), not a federal employee — 17 USC 105 public domain flows from the aggregated GenBank/NCBI accessions, **not** automatically from BV-BRC's own curation. Attribute both; do not assert blanket "BV-BRC public domain".
  - **(f) Non-reference strains deferred.** The ~15.4 M non-reference strains are out of scope; revisit (storage, ingestion cost, value) only when reference coverage is shipped.

## Baseline & Deviations

**Baseline:** [ICTV — The International Code of Virus Classification and Nomenclature (realm-rooted 15-rank hierarchy)](https://ictv.global/about/code) + the per-source licences ([CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), [17 USC 105](https://www.law.cornell.edu/uscode/text/17/105)) — **Accessed:** 2026-06-16
**Archived:** https://web.archive.org/web/20260616000000/https://ictv.global/about/code
**SourceTier:** standards-body
**Alignment:** Partial (the `ViralTaxon` model adopts the ICTV rank chain; `ViralStrain` is a source-specific reference-strain shape, not an ICTV-defined record)

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Genome classification | ICTV taxonomy is rank-based only | add `genomeComposition` (Baltimore group enum) on `ViralTaxon` | Baltimore class is a high-value virological axis the VMR carries natively; rank alone loses it |
| Strain identifier | ICTV identifies at the species/exemplar level | `ViralStrain` external anchor `@unique` (per-source id) + `genbankAccessions[]` | the strain/isolate is what ViroDB imports; the taxon is derived |
| Single licence field | one `license:` per AgDR | per-source licences (CC0 / CC-BY-4.0 / US-gov PD) recorded in the source table | the dataset is multi-source; frontmatter `license: CC-BY-4.0` records the most-restrictive (attribution-bearing) member |

## Artifacts

- This AgDR
- [ICTV — Code of Virus Classification & Nomenclature](https://ictv.global/about/code) — standards-body — the realm-rooted 15-rank hierarchy `ViralTaxon` adopts
- [ICTV — Virus Metadata Resource (VMR)](https://ictv.global/vmr) — standards-body — CC-BY 4.0 exemplar-isolate dataset (nomenclature authority)
- [UniProt — Licence (CC-BY 4.0)](https://www.uniprot.org/help/license) — vendor-docs — protein data, commercial-OK with attribution
- [RCSB PDB — Usage policy (CC0 1.0)](https://www.rcsb.org/pages/usage-policy) — vendor-docs — structures, public domain
- [InterPro — Licence (CC0 1.0)](https://interpro-documentation.readthedocs.io/en/latest/license.html) — vendor-docs — protein domains, cite + keep copyright statement
- [NCBI — Policies (US-gov public domain; no logo)](https://www.ncbi.nlm.nih.gov/home/about/policies/) — vendor-docs — publication metadata
- [BV-BRC](https://www.bv-brc.org/) — vendor-docs — virus taxonomy/genomes (cite "Data sourced from BV-BRC" + underlying accessions)
- [Creative Commons — CC-BY 4.0 deed](https://creativecommons.org/licenses/by/4.0/) + [CC0 1.0 deed](https://creativecommons.org/publicdomain/zero/1.0/) — standards-body — commercial-use + sui-generis terms
- Related AgDRs:
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) — the bacteriology sibling this parallels (different licence posture: commercial gate vs none)
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — Munin Atlas platform (virology is a third within-platform module)
  - [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) / [AgDR-LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md) — module-KIND (virology = PRODUCT)
  - [AgDR-LOCAL-0021](AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) — collection capability
  - [AgDR-0230](../AgDR-0230-page-shape-layout-paradigm-taxonomy.md) / [AgDR-LOCAL-0034](AgDR-LOCAL-0034-module-layout-paradigm-taxonomy.md) — Collection page-shape
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — the LOCAL override this exercises (net-new, no `supersedes:`)
  - [AgDR-LOCAL-0046](AgDR-LOCAL-0046-munin-atlas-catalog-data-architecture-multi-source-backbone-fork.md) — the cross-cutting Atlas catalog-data kernel (backbone + multi-source `source` provenance + org fork-to-edit); this per-domain source record is a mapping under it