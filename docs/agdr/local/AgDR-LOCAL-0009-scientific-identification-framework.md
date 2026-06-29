---
id: AgDR-LOCAL-0009
timestamp: 2026-05-28T23:59:58Z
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
    config: apps/web/src/components/modules/shared/identification-ui.tsx
---

# Scientific identification framework — multi-access key (`identifyByProfile`) + numerical-code lookup (`identifyByApiCode`) as reusable per-module SPI

> In the context of OLS scientific catalog modules, facing redundant identification flows, I decided a 2-mode framework (multi-access biochemical key + API-numerical-code lookup) as a per-module SPI with shared UI, accepting per-module config duplication.

## Context

- OLS Munin Atlas modules ([LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)) host scientific catalogs (`bacteriology`, `mycology`, future `mycology-edible` / `mycology-toxic` / `parasitology` / etc.). Each catalog needs a **species identification workflow** — the user enters observed characteristics, the system returns scored candidate species. This is the LIMS-meets-apprentissage core differentiator per [`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §1.
- Two industry-canonical identification paradigms cover the OLS audience:
  - **Multi-access keys** (Wikipedia: [Single access key](https://en.wikipedia.org/wiki/Single_access_key) — *"multi-access keys allow users to choose identification steps freely and adapt to different taxa as well as different circumstances of identification"*) — user fills any subset of biochemical / morphological tests; system scores against catalog, returns ordered candidates. Used in microbial / mycology / botanical identification for 100+ years.
  - **Numerical profile codes (bioMérieux API)** (Wikipedia: [Analytical Profile Index](https://en.wikipedia.org/wiki/Analytical_Profile_Index)) — *"a classification system for bacteria based on biochemical tests… All test results are compiled to obtain a profile number, which is then compared with profile numbers in a commercial codebook (or online) to determine the identification."* The API 20E system (7-digit codes for *Enterobacteriaceae*) is the clinical-microbiology incumbent globally.
- Current OLS implementation:
  - Backend ([`bacteriology.service.ts`](../../../apps/api/src/modules/bacteriology/bacteriology.service.ts)): `identifyByProfile(dto)` accepts a partial biochemical profile (`catalase`, `oxydase`, `coagulase`, `lactose`, `indole`, `mannitol`, `mobilite`, `gram`, `morpho`, `hemolyse`) → returns ordered `ScoredBacterium[]` via per-field match scoring.
  - Frontend (`IdentificationConfig` consumed by [`identification-ui.tsx`](../../../apps/web/src/components/modules/shared/identification-ui.tsx)): per-module config exports `profileSections` (groups of `boolean` / `toggle` fields), `apiCodeLabel`, `apiCodeValidator`, `apiCodeTransform` — see [`bacteriology/identification-config.ts`](../../../apps/web/src/features/bacteriology/identification-config.ts) (7-digit API code, biochemical profile in 4 sections) and [`mycology/identification-config.ts`](../../../apps/web/src/features/mycology/identification-config.ts) (3 sections: yeast/mold/filamentous toggle, pathogen/edible/toxic category, aerobic/dimorphic/encapsulated booleans).
  - One UI component renders both modules' identification UX uniformly via the config.
- The paved road has no AgDR on scientific identification patterns — generic B2B SaaS has no LIMS species-identification surface. Confirmed gap via `grep -i "identification|species|biochem|maldi" docs/agdr/` in spr.
- **Alternative identification methods deliberately out of scope for v1**:
  - MALDI-TOF MS (protein fingerprint, Bruker Biotyper / Vitek MS) — requires lab hardware integration, post-MVP.
  - 16S rRNA sequencing — requires NCBI BLAST integration, post-MVP.
  - MIDI Sherlock (fatty acid methyl ester profile) — niche, deferred.
  - AI / ML classifier (LLM-based species identification) — speculative; trip-wire (e) only.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Generic identification framework: per-module `IdentificationConfig` (profile sections + API code spec) + shared `identification-ui.tsx` + backend `identifyByProfile` / `identifyByApiCode` SPI (chosen — current implementation, formalised)** | Reusable across bacteriology + mycology + future identification modules with one shared UI; per-module config carries domain-specific field names (catalase vs aerobic) + API code format (7-digit numerical vs free-text); multi-access key pattern (Wikipedia-canonical) lets user fill partial profile; scoring partial matches yields a ranked list — matches educational use case (student fills what they know, learns what differentiates candidates); zero hardware dependency; integrates with existing module-registry ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) | Single-trait-vs-multi-trait scoring tuning is per-module (mycology needs different weighting than bacteriology); no support yet for hierarchical keys (dichotomous tree-walk style — Wikipedia "single-access key"); no automated re-train when the catalog updates |
| B — Per-module ad-hoc duplication (each catalog ships its own identification UI + service from scratch) | Maximum per-module freedom; no shared-contract conformance burden | 2 catalogs × ~500 LOC identification UI duplicated = drift inevitable; new identification modules pay full re-implementation cost; loses the "ajouter un module = create files in features/<mod>/ only" rule from [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) |
| C — External integration with bioMérieux apiweb (or similar commercial DB) | Authoritative source (apiweb is the bioMérieux clinical-grade catalog); no in-house scoring logic | Licensing cost + API rate limits + privacy implications (sending student lab data to vendor); breaks self-hosted deployment ([LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) sovereignty); the OLS positioning explicitly differentiates on local-control ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique) |
| D — AI/ML classifier (LLM-based species ID from features) | Modern; could improve fuzzy-match accuracy | Speculative without OLS-scale labelled training data; opaque scoring (hard to explain to a student "why this species" — the educational value collapses); inference costs add up. Trip-wire (e) revisits if usable models emerge |
| E — Hierarchical dichotomous-key only (Wikipedia "single-access key") | Pedagogically pure (matches textbook identification trees); deterministic | Single-access keys *"become problematic when required information is unavailable"* ([Wikipedia: Single access key](https://en.wikipedia.org/wiki/Single_access_key)) — student missing one test is stuck. Multi-access keys (Option A) are the documented improvement at this granularity |
| F — MALDI-TOF MS input panel | Modern clinical-grade identification | Requires lab hardware (Bruker Biotyper or Vitek MS); not v1; trip-wire (f) when hardware-LIMS integration lands |

## Decision

Chosen: **Option A — generic identification framework with `IdentificationConfig` per module + shared frontend `identification-ui.tsx` + backend `identifyByProfile` / `identifyByApiCode` SPI**, because:

1. **Multi-access key is the Wikipedia-canonical pattern**: *"multi-access keys allow users to choose identification steps freely and adapt to different taxa as well as different circumstances of identification"* ([Single access key](https://en.wikipedia.org/wiki/Single_access_key)). OLS's `identifyByProfile` accepting `undefined` for missing fields + scoring partial matches IS the multi-access pattern. No invention — Wikipedia-grounded.

2. **API numerical code is the bioMérieux-canonical clinical pattern**: API 20E (7-digit) for *Enterobacteriaceae* is the global clinical-microbiology incumbent ([Wikipedia: Analytical Profile Index](https://en.wikipedia.org/wiki/Analytical_Profile_Index)). OLS's `apiCodeValidator: (code) => /^\d{7}$/.test(code)` directly accepts API 20E codes. For mycology where no equivalent numerical-code standard exists, the format is free-text (`code.length >= 3`) — per-module specialisation via `IdentificationConfig`.

3. **Per-module config is the [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry pattern at the identification grain**: each module ships its `identification-config.ts` declaring `profileSections` (field groups) + `apiCodeValidator` (per-domain format). The shared frontend component reads it. Zero core change to add a parasitology identification module — just write its config.

4. **Educational value preserved (Option D rejected)**: showing the scored top candidates with WHY each scored highly (which fields matched) is the pedagogic core — students learn which characters differentiate species. An AI classifier collapses to "this is *E. coli*" with no explanation; Option A's per-field scoring is intrinsically interpretable.

5. **Self-hosted sovereignty (Option C rejected)**: external apiweb integration would break the OLS commitment ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique) that data stays on European self-hosted servers. The in-house scoring + per-module catalog (BacDive ingestion from [LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md), MycoBank pending) keeps the identification flow local.

6. **Override mechanism**: paved-road has no decision on scientific identification — non-generalisable. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md).

7. **Boring choice (0 McKinley innovation tokens)**: multi-access identification keys are 100+ years old; the bioMérieux API code system is the 50-year-old clinical incumbent. Both are the textbook patterns — OLS borrows wholesale.

8. **`standard-adoption` synthesis kind**: this AgDR adopts the multi-access key pattern + API numerical code pattern verbatim — both are named standards in microbiology/mycology pedagogy and clinical practice.

## Consequences

### Canonical config (frontend SPI contract)

[`apps/web/src/components/modules/shared/identification-ui.tsx`](../../../apps/web/src/components/modules/shared/identification-ui.tsx) declares `IdentificationConfig`. Per-module `getXxxIdentificationConfig(t: TFunction): IdentificationConfig`:

```typescript
interface IdentificationConfig {
  profileSectionTitle: string;
  profileSections: ProfileSection[];     // groups of `boolean` / `toggle` fields
  apiCodeLabel: string;
  apiCodePlaceholder: string;
  apiCodeValidator: (code: string) => boolean;   // regex for bacteriology (`/^\d{7}$/`), free-text for mycology
  apiCodeTransform: (value: string) => string;   // strip non-digits for bacteriology, uppercase for mycology
}
```

Per-module configs:
- [`bacteriology/identification-config.ts`](../../../apps/web/src/features/bacteriology/identification-config.ts) — 4 sections (Gram, morphology, biochemical profile, hemolysis), 7-digit API 20E numerical code.
- [`mycology/identification-config.ts`](../../../apps/web/src/features/mycology/identification-config.ts) — 3 sections (type yeast/mold/filamentous, category pathogen/edible/toxic/medicinal/fermentation, characteristics aerobic/dimorphic/encapsulated/melanin-producer), free-text code ≥3 chars uppercase.

### Backend SPI

Each identification-capable module's service implements:

```typescript
async identifyByProfile(dto: IdentifyDto): Promise<{ entity: T; score: number }[]>;
async identifyByApiCode(code: string): Promise<T | null>;
```

Returns ordered scored candidates (descending score). Scoring is per-field match (1 per matched field; 0 for missing/mismatched). Future weighted scoring is per-module (e.g. Gram = 2x in bacteriology, mycology aerobic = 1x) — trip-wire (c).

### Bottom-panel activity log integration

Each identification run logs to the bottom-panel "Identifications" tab (per-module `bottomPanelTabs` in [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — see `bacteriology/definition.ts` `bottomPanelTabs`). Persists in `UserProgress.identificationsRun` count for gamification ([P2-1 future AgDR](BACKLOG-LOCAL.local.md)).

### Trip-wires (must re-evaluate before / when these change)

- **(a) New identification module = create `identification-config.ts` + implement backend SPI**: 0 core change. Document in `apps/web/CONVENTIONS.md` §Identification.
- **(b) Per-field weighted scoring**: today every matched field scores 1 point. If telemetry shows scoring quality issues (top match isn't the obvious species), introduce per-field weights in `IdentificationConfig` (e.g. `weight: 2` for Gram, `weight: 1` for biochemicals). Resist speculative weighting — only adjust on observed mis-rankings.
- **(c) Hierarchical key support (single-access tree)**: if a module needs a dichotomous tree-walk (e.g. for guided exam-prep mode), extend `IdentificationConfig` with `treeWalk?: TreeNode` and have `identification-ui.tsx` render the tree variant. Multi-access stays the default.
- **(d) MALDI-TOF input**: when lab-hardware integration ships (post-MVP), add a third mode (`identifyByMaldiSpectrum`) — same SPI shape, MALDI-Bruker-DB-aligned scoring. Renders as a file-upload box for `.mzML` spectra.
- **(e) AI/ML classifier**: if a usable open-source species-classification model emerges (e.g. a fine-tuned LLM with biochemical features as input), add a `identifyByAi` SPI alongside the existing two — never replace, only augment. Display AI score next to per-field scoring for student transparency.
- **(f) 16S rRNA sequencing input**: when notebook-module (LIMS) lands sequence-attachment, add `identifyBy16S` that queries NCBI BLAST. Same SPI shape, external API.
- **(g) Cross-module identification (multi-domain)**: if a sample needs both bacteriology + mycology identification (mixed culture), today the user runs both separately. If telemetry shows this is recurrent, design a `MultiDomainIdentification` mode that fans out to all registered identification SPIs.
- **(h) API code format evolution**: bioMérieux apiweb releases new API systems periodically (API NH, API STAPH, API Coryne, etc.). Each is per-genus and may have a different code format. The per-module `apiCodeValidator` design accommodates — but if one module needs to support multiple API formats simultaneously (e.g. bacteriology with API 20E *or* API 20NE), extend `IdentificationConfig.apiCodes: ApiCodeSpec[]` to an array.
- **(i) Catalog drift**: identification scoring depends on catalog data freshness ([LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) for bacteriology). Document catalog re-sync cadence as a fitness function.

## Baseline & Deviations

**Baseline:** [Wikipedia — Single access key (multi-access keys section)](https://en.wikipedia.org/wiki/Single_access_key) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528225330/https://en.wikipedia.org/wiki/Single_access_key
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Key structure | Wikipedia describes single-access (dichotomous tree) and multi-access (free-pick fields) | OLS adopts multi-access (`identifyByProfile`) | Multi-access accommodates students with incomplete observation; single-access is *"problematic when required information is unavailable"*. Trip-wire (c) adds tree-walk if exam-prep mode demands it |
| Scoring model | Wikipedia describes match-or-no-match leaves | OLS scores per-field match → ranked candidate list | Match-or-no-match yields no candidates when partial data; ranked scoring degrades gracefully. The pedagogic value (showing top-5 candidates with reasons) requires scoring |
| API code system | bioMérieux apiweb is the clinical-standard implementation (proprietary catalog + look-up service) | OLS accepts the **format** (7-digit for bacteriology) but uses its own catalog (BacDive via [LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)) | Sovereignty — OLS does not hit apiweb online; local catalog match. Code format is the public-domain numerical structure; the catalog content is OLS-sourced |
| Per-module specialisation | bioMérieux ships separate kits (API 20E, API 20NE, API STAPH, API STREP, API NH, ...) each with its own panel + code | OLS `IdentificationConfig` per module — bacteriology config covers the generic biochemical panel; mycology has different fields entirely | One generic config per OLS module is the right grain (matches OLS module = one domain); per-API-kit support would require trip-wire (h) extension |

## Artifacts

- This AgDR
- [Wikipedia — Single access key (incl. multi-access keys)](https://en.wikipedia.org/wiki/Single_access_key) — community-repo SourceTier — multi-access key pattern baseline
- [Wikipedia — Analytical Profile Index (bioMérieux API system)](https://en.wikipedia.org/wiki/Analytical_Profile_Index) — community-repo SourceTier — API 20E numerical-code lookup baseline
- [bioMérieux — apiweb commercial identification service](https://apiweb.biomerieux.com/) — vendor-docs SourceTier — clinical-grade reference, considered as Option C
- [Bruker — MALDI Biotyper](https://www.bruker.com/en/products-and-solutions/microbiology-and-diagnostics/microbial-identification/maldi-biotyper-systems.html) — vendor-docs SourceTier — MALDI-TOF reference (trip-wire d)
- [NCBI BLAST](https://blast.ncbi.nlm.nih.gov/Blast.cgi) — standards-body SourceTier — 16S rRNA sequence identification (trip-wire f)
- Code surface this AgDR governs:
  - [`apps/web/src/components/modules/shared/identification-ui.tsx`](../../../apps/web/src/components/modules/shared/identification-ui.tsx) — canonical config + shared UI component (verification_config)
  - [`apps/web/src/features/bacteriology/identification-config.ts`](../../../apps/web/src/features/bacteriology/identification-config.ts) — per-module config (biochemical + API 20E)
  - [`apps/web/src/features/mycology/identification-config.ts`](../../../apps/web/src/features/mycology/identification-config.ts) — per-module config (mycology fields, free-text code)
  - [`apps/api/src/modules/bacteriology/bacteriology.service.ts`](../../../apps/api/src/modules/bacteriology/bacteriology.service.ts) `identifyByProfile` + `scoreAgainstProfile` — backend implementation
  - `apps/web/src/features/<future-id-module>/identification-config.ts` — extension point for new identification modules
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) — BacDive catalog feeding the bacteriology identification scoring
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — Munin Atlas placement of identification-capable modules
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — registry pattern this AgDR extends (identification SPI as a registry consumer)
  - Future P2-1 (gamification) — identification runs feed `UserProgress.identificationsRun`