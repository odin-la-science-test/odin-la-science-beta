---
id: AgDR-LOCAL-0019
timestamp: 2026-05-29T00:00:09Z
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
---

# DOI as canonical publication identifier — Crossref REST API + DataCite as lookup sources for OLS biblio modules (`biblio-watch / reference / notebook`), closing the ORCID/ROR/DOI academic-identifier triangle

> In the context of OLS biblio modules touching academic publications, facing the publication-identifier choice, I decided DOI as canonical + Crossref REST API for lookup (anonymous polite-pool with mailto) + DataCite for research-data DOIs, closing the ORCID/ROR/DOI triangle.

## Context

- This AgDR's **scope is narrow**: ONLY the OLS-academic adoption of DOI + Crossref/DataCite as canonical publication-identifier sources for biblio modules. **Generic engineering** (HTTP client patterns, retry/circuit-breaker, JSON parsing, DOI regex validation) is paved-road material — addressed by [AgDR-0073](../AgDR-0073-opossum-as-circuit-breaker-for-outbound-http.md) (Opossum circuit-breaker) + [AgDR-0052](../AgDR-0052-http-client-axios-backend-native-fetch-frontend.md) (axios + fetch).
- OLS already adopts the other two corners of the academic-identifier triangle:
  - **ORCID** (people) — [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) `UserAffiliation` schema aligned with ORCID API
  - **ROR** (organizations) — [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) trip-wire d + [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) `UserAffiliation.rorId`
  - **DOI** (publications) — **this AgDR** closes the third corner.
- Current OLS implementation:
  - **Schema already prepared**: [`BiblioReference.doi: String?`](../../../apps/api/prisma/schema.prisma) (line 898) — DOI field exists, manual entry today.
  - **3 biblio modules** affected: [`biblio-watch`](../../../apps/api/src/modules/biblio-watch) (citation alerts / monitoring), [`reference`](../../../apps/api/src/modules/reference) (bibliographic manager), [`notebook`](../../../apps/api/src/modules/notebook) (ELN entries cite refs per [LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)).
  - **No Crossref/DataCite integration yet** — DOI is stored, not auto-resolved.
- Industry baseline (fetched):
  - **Crossref REST API** ([Crossref docs](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)) — *"No sign-up is required to use the REST API."* Endpoint `https://api.crossref.org/works/{doi}`. Returns *"titles, authors, journals, ORCID numbers for individuals and ROR identifiers for organizations, funding data, license information, post-publication updates, abstracts"* in JSON. Polite-pool access via `?mailto=` parameter — better rate limits + responsive support. *"Almost none of the metadata is subject to copyright"* (apart from some abstracts). **The Crossref response carries ORCID + ROR** → closes the OLS academic-identifier triangle automatically.
  - **DataCite Metadata Schema** ([schema.datacite.org](https://schema.datacite.org/)) — *"a list of core metadata properties chosen for an accurate and consistent identification of a resource for citation and retrieval purposes"*. DataCite focuses on research data DOIs (datasets, software, samples) and coordinates with Crossref (Open Funder Registry). For OLS biblio: Crossref = publications (canonical), DataCite = research datasets (secondary).
- The paved road has no AgDR on DOI/Crossref/DataCite — this is academic-domain. Confirmed gap.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — DOI as canonical publication identifier + Crossref REST API for publication lookup (anonymous polite-pool with mailto identification) + DataCite for research-data DOIs (secondary) (chosen)** | Closes the ORCID/ROR/DOI academic-identifier triangle (Crossref response already carries ORCID + ROR — automatic integration with [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) + [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)); DOI is the world-canonical identifier for academic publications (~150M+ DOIs across Crossref + DataCite); Crossref API is free + anonymous; polite-pool with mailto gives OLS responsive support without auth headaches; schema already has the `doi` field — implementation cost is just the lookup adapter; DataCite covers research-data DOIs (increasing share of academic output) | Crossref lookup adds an external dependency (network call per DOI resolution — cache aggressively); polite-pool mailto requires a stable email (`tech@ols.eu` or similar); rate limits on the public pool need monitoring; metadata enrichment latency on first DOI entry (then cached) |
| B — Invented identifier scheme (OLS-internal `ref-12345`) | No external dependency | Won't survive contact with real researchers who already cite via DOI; loses interop with academic publishing ecosystem (PubMed, Scopus, Web of Science, ORCID Works); cannot import existing reference managers (Zotero, EndNote, Mendeley) without rewriting their DOI fields; abandons the [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md)/[LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) academic-identifier triangle commitment |
| C — Use only Crossref (no DataCite) | Simpler — one API | Loses research-data DOIs (datasets, software — increasingly important for reproducibility). Trip-wire (c) activates DataCite later when use case emerges |
| D — External reference manager integration (Zotero / Mendeley / EndNote API) | Reuse user's existing library | Vendor lock-in (Mendeley discontinued + Elsevier-owned); per-vendor auth flow; OLS still needs to import the data → still hits DOI internally; better to source from DOI primary + import-from-Zotero secondary |
| E — Manual entry only (no API integration ever) | Zero infrastructure | Forces every user to manually re-enter publication metadata; loses the productivity differentiator vs paper-bibliography workflow; opposite of the apprentissage / LIMS productivity pitch |

## Decision

Chosen: **Option A — DOI as canonical publication identifier + Crossref REST API (anonymous polite-pool) + DataCite (research data, secondary)**, because:

1. **Closes the ORCID/ROR/DOI academic-identifier triangle**: Crossref response carries ORCID iDs for authors + ROR IDs for affiliations. Lookup a DOI → automatic enrichment of author affiliations against OLS `UserAffiliation` ([LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md)) and organization metadata ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)). No invented mapping — direct adoption.

2. **DOI is the world-canonical identifier for academic publications**: ~150M+ DOIs minted (Crossref + DataCite). Required by major journals, funders, repositories. Adopting any non-DOI identifier (Option B) abandons the academic interop.

3. **Crossref API is free + anonymous** ([Crossref docs](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) — *"No sign-up is required to use the REST API"*). No API key management, no auth flow. Polite-pool with `?mailto=tech@ols.eu` (or similar) gives OLS responsive support + better rate limits without OAuth complexity.

4. **DataCite for research-data DOIs**: increasing share of academic output is research data (datasets, software, samples). Crossref doesn't cover these; DataCite does. Two-source lookup: try Crossref first, fall back to DataCite on 404. Both are free anonymous APIs.

5. **Schema already prepared**: [`BiblioReference.doi: String?`](../../../apps/api/prisma/schema.prisma) line 898 already exists. Implementation cost = adding a lookup adapter, not a schema migration.

6. **External dependency risk mitigated**: Crossref + DataCite are foundational academic infrastructure (Crossref founded 2000, DataCite 2009). Both are nonprofits with high uptime SLAs. Cache resolved metadata aggressively (DOI metadata rarely changes post-publication — *"post-publication updates"* are rare events). Network call on first-ever-lookup is acceptable.

7. **Override mechanism**: paved-road has no decision on academic publication identifiers (non-generalisable). This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The DOI/Crossref/DataCite adoption is OLS-academic-specific.

8. **Boring choice (0 McKinley innovation tokens)**: DOI is 25+ years old (IDF 2000), Crossref REST API is the canonical lookup. No invention.

9. **`standard-adoption` synthesis kind**: this AgDR adopts the DOI standard + Crossref + DataCite APIs verbatim. R44 not triggered by this synthesis kind.

## Consequences

### Canonical config

[`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) is the source of truth (verification_config) — `BiblioReference.doi: String?` already exists. Implementation: Crossref + DataCite lookup adapters in `apps/api/src/common/doi/` (new directory) consuming HTTP via [AgDR-0052](../AgDR-0052-http-client-axios-backend-native-fetch-frontend.md) axios + [AgDR-0073](../AgDR-0073-opossum-as-circuit-breaker-for-outbound-http.md) circuit-breaker.

### Lookup flow

```
User pastes DOI → BiblioReferenceService.resolve(doi: string):
  1. Validate DOI format: ^10\.\d{4,}/.+$
  2. Check cache (24h TTL via Valkey AgDR-0091).
  3. If miss → Crossref GET https://api.crossref.org/works/{doi}?mailto=tech@ols.eu
     - 200 → parse + cache + return
     - 404 → fall through to DataCite
     - 503 → circuit-breaker open per AgDR-0073
  4. Fallback DataCite GET https://api.datacite.org/dois/{doi}
     - 200 → parse + cache + return
     - 404 → return null (DOI unknown to either; user enters manually)
  5. Enrichment: extract author ORCID iDs → cross-reference UserAffiliation;
     extract affiliation ROR IDs → cross-reference Organization.rorId (LOCAL-0006).
```

### `mailto` identification

OLS will register `tech@ols.eu` (or equivalent) in the Crossref polite-pool. This identifies OLS as a courteous consumer and gives better rate limits + responsive support. Document in `apps/api/docs/external-api-identifiers.md`.

### Triangle closure (ORCID + ROR + DOI = LOCAL-0001 + LOCAL-0006 + LOCAL-0019)

A typical Crossref response for a paper looks like:
```json
{
  "DOI": "10.1038/s41586-020-2649-2",
  "title": ["Array programming with NumPy"],
  "author": [
    { "given": "Charles", "family": "Harris", "ORCID": "http://orcid.org/0000-0001-8772-1496",
      "affiliation": [{ "name": "ITER", "id": [{ "id": "https://ror.org/01tkqfb15", "id-type": "ROR" }] }] },
    ...
  ]
}
```

The Crossref response **carries the ORCID + ROR identifiers**. OLS `BiblioReferenceService.resolve()` extracts them and:
- For author ORCIDs that match an OLS user's `UserAffiliation` ORCID: highlight "your paper" / "Dr. X's paper" in the UI.
- For author affiliation RORs: link to the `Organization` if it's a registered OLS tenant.

This is the academic-identifier triangle in action — DOI lookup enriches users + orgs without manual mapping.

### Affected modules

- **`biblio-watch`** (citation alerts) — uses DOI to fetch updates from Crossref / DataCite + check if cited authors are OLS users.
- **`reference`** (bibliographic manager) — DOI is the primary entry point; manual entry only as fallback.
- **`notebook`** ([LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)) — `NotebookEntry.content` may cite references by DOI; future `NotebookEntryReference` join table (trip-wire b) tracks which refs each entry cites.

### Generic SaaS bits (paved-road, NOT in this AgDR)

- HTTP client (axios + native fetch — [AgDR-0052](../AgDR-0052-http-client-axios-backend-native-fetch-frontend.md)).
- Circuit-breaker for outbound HTTP ([AgDR-0073](../AgDR-0073-opossum-as-circuit-breaker-for-outbound-http.md) Opossum).
- Cache (Valkey — [AgDR-0091](../AgDR-0091-valkey-as-in-memory-store.md)).
- DOI regex validation (universal).
- CSL JSON citation style format — paved-road sweep candidate when citation export ships.

### Trip-wires (OLS-specific only)

- **(a) Polite-pool `mailto`**: register a stable email at Crossref. Monitor 503/429 responses; if rate limits become a problem, request a higher allocation from Crossref support.
- **(b) `NotebookEntryReference` join**: when notebook entries should formally cite biblio references (vs free-text DOI mentions), add a polymorphic `(notebookEntryId, bibliographicReferenceId)` join table.
- **(c) DataCite scope expansion**: today Crossref-first + DataCite-fallback. If OLS users start adding research-data DOIs frequently (datasets, software), tune the order or query both in parallel.
- **(d) CSL JSON export**: users may want to export their `reference` collection in CSL JSON format (Zotero / Pandoc / RMarkdown standard). Adopt CSL JSON when export feature ships.
- **(e) Zotero/EndNote import**: trip-wire (option D supplement) — accept `.bib` / `.ris` / Zotero JSON imports that backfill the `doi` field; OLS resolves the DOIs via Crossref + enriches.
- **(f) Cache staleness**: DOI metadata can have post-publication updates (corrections, retractions). 24h cache TTL is acceptable for most use cases. Trip-wire if users complain about stale data.
- **(g) ORCID/ROR cross-reference UI**: when Crossref returns ORCID + ROR, the OLS UI should signal "this paper has authors who are OLS users" + "this paper is from your institution". Build the UI when biblio modules ship the import flow.
- **(h) GDPR (Crossref/DataCite responses contain authors)**: the responses contain personal data (author names, emails sometimes). Treat as third-party data per [AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md); document the third-party processor in the OLS privacy notice.

## Baseline & Deviations

**Baseline:** [Crossref REST API documentation](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://www.crossref.org/documentation/retrieve-metadata/rest-api/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Polite-pool | Crossref recommends `?mailto=` for responsive support | OLS will use `tech@ols.eu` (or similar) | Direct adoption |
| Data caching | Crossref: no specific recommendation | OLS: 24h TTL via Valkey | Generic SaaS cache pattern; DOI metadata rarely changes |
| Research-data DOIs | Crossref doesn't cover (DataCite scope) | OLS: Crossref-first + DataCite-fallback | Direct adoption of the two-registry model |
| Authentication | Crossref API is anonymous; OAuth ORCID for Works management | OLS: anonymous lookup only (no Works management) | OLS doesn't post DOIs (we consume metadata, not produce works) |
| Rate limits | Crossref polite-pool ~50 req/s | OLS: cache aggressively + monitor 503/429 | Trip-wire (a) for rate-limit response |

## Artifacts

- This AgDR
- [Crossref REST API documentation](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) — vendor-docs SourceTier — primary baseline + polite-pool guidance
- [DataCite Metadata Schema (schema.datacite.org)](https://schema.datacite.org/) — vendor-docs SourceTier — research-data DOI baseline
- [International DOI Foundation (DOI.org)](https://www.doi.org/) — standards-body SourceTier — DOI handle system overview
- [ORCID — Adding & updating data (works) on an ORCID record](https://info.orcid.org/documentation/api-tutorials/api-tutorial-add-and-update-data-on-an-orcid-record/) — vendor-docs SourceTier — closes the ORCID/ROR/DOI triangle on the ORCID side (works added to a record via the member API, incl. DOIs)
- [ROR — Research Organization Registry](https://ror.org/) — vendor-docs SourceTier — organization-ID side of the triangle ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md))
- [CSL — Citation Style Language](https://citationstyles.org/) — community-repo SourceTier — citation-format standard (trip-wire d)
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — `BiblioReference.doi` field (verification_config)
  - [`apps/api/src/modules/{biblio-watch,reference,notebook}/`](../../../apps/api/src/modules) — biblio modules consuming DOI
  - Future `apps/api/src/common/doi/` — Crossref + DataCite lookup adapters
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0052](../AgDR-0052-http-client-axios-backend-native-fetch-frontend.md) — HTTP client (axios + fetch)
  - [AgDR-0073](../AgDR-0073-opossum-as-circuit-breaker-for-outbound-http.md) — circuit-breaker for outbound Crossref/DataCite calls
  - [AgDR-0091](../AgDR-0091-valkey-as-in-memory-store.md) — Valkey cache for DOI resolution
  - [AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) — GDPR for Crossref/DataCite third-party data
  - [AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) — ORCID (people side of triangle); Crossref response ORCIDs enrich `UserAffiliation`
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — ROR (org side of triangle); Crossref response RORs cross-reference `Organization`
  - [AgDR-LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) — notebook entries citing references via DOI