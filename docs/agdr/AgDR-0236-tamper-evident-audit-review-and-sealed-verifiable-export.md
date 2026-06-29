---
id: AgDR-0236
timestamp: 2026-06-12T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications: []
---

# Tamper-evident audit-review projection + sealed verifiable export

> In the context of a B2B SaaS with an immutable hash-chained audit log sold into audited buyers, facing that the log is operator-only, I decided an org-scoped audit-review projection plus a 1-click sealed export (PDF + verifiable archive with hash-chain segment, signed Merkle root, standalone verifier), to achieve self-service inspection evidence, accepting clause-mapping stays consumer-local.

## Context

- This kernel sits **directly on [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)** (audit logs in a dedicated Postgres schema — trigger-driven, append-only, SHA-256 per-row hash chain, daily signed Merkle root externalised to a WORM bucket, per-tenant DEK crypto-shred). [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) **defers two trip-wires** verbatim: a tenant-facing audit UI ("deferred until first paying enterprise customer asks") and read access beyond Grafana + a CLI export. This kernel **activates exactly those two deferrals** as a first-class product capability, without changing the storage decision.
- **Generalizable (Gate B = PAVED).** "Project an immutable audit log into a filterable review screen" and "emit a sealed export whose integrity a third party can re-verify offline against an externalised signed root" are engineering primitives valuable to **any** SaaS facing an external auditor — not specific to one domain. The buyer class is broad: SOC 2 Trust Services Criteria CC7.2/CC7.3 (system-event monitoring) plus an audit-log **export** expectation; HIPAA §164.312(b); ISO 27001 A.8.15. Per [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md), a generalizable engineering decision belongs on the paved road; per [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) this was reached by forced retrieval over the corpus (no existing paved or LOCAL AgDR covers audit review, sealed export, or readiness scoring). Because consumer `docs/agdr/` mirrors are immutable ([AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md)), it is authored here in spr and re-vendored downstream.
- **What is explicitly OUT of this kernel** (pushed to the consumer LOCAL): the mapping of each artifact to a specific accreditation clause, and any "readiness score" — those are domain-specific and non-generalizable.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **A — Generic review-projection screen + sealed verifiable export kernel; clause-mapping/scoring left to the consumer (chosen)** | Reuses the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) hash-chain + signed Merkle root verbatim; one read-model + one export job, zero new write-model; export is offline-verifiable by the auditor without trusting the vendor; consumer-neutral (no domain clauses baked in) | Two surfaces to build (screen + export+verifier); export-verifier must be a stable, documented format |
| B — Ship only the CLI export AgDR-0136 already deferred | Minimal | Not self-service; an operator-only CLI is not an inspection wedge; no in-product review screen; below 2026 auditor expectation of self-serve evidence |
| C — Bake domain clause-mapping + scoring into the paved kernel | "Complete" out of the box | Violates Gate B — clause maps are domain-specific (medical-lab ≠ fintech ≠ GxP); forces every consumer to carry irrelevant clauses; wrong altitude for the paved road |
| D — A second, export-oriented audit store (WORM-only) | Export-native | Duplicates [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md); loses the SQL review model; rejected for the same reasons AgDR-0136 rejected object-storage-only |

## Decision

Chosen: **Option A** — because an inspection-ready read-model + sealed export reuses the existing immutable log instead of introducing a parallel evidence store. The paved road gains a **tamper-evident audit-review + sealed-verifiable-export capability** over the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) log:

1. **Audit-review projection (read-model).** A tenant/org-scoped screen projecting `audit.events` with server-side filters on `actor`, `occurred_at` range, `action`, `resource_type/id`, `outcome`. Read-only via the `audit_reader` role; **no write-model, no new table.** Scoped to the caller's tenant/org (no cross-tenant leakage); honours the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) crypto-shred (erased PII renders as illegible ciphertext, never re-exposed).
2. **Sealed export bundle (1-click).** A signed archive containing: (a) a **human-readable PDF** of the filtered evidence; (b) a **machine-verifiable archive** — the selected rows in canonical JSON, the contiguous `prev_row_hash → row_hash` chain segment, the relevant **signed Merkle root(s)** copied from the WORM bucket, and a **standalone verifier** (recompute the chain + check the root signature) so an auditor confirms integrity **offline, without trusting the exporter**. The bundle is content-hashed and the export action is audited (`data.export.requested`). The machine-verifiable archive **SHOULD additionally be emitted in an interoperable, named provenance format — a C2PA / ISO 22144 Content Credential** — so a third-party validator that does not know this vendor's bespoke layout can still parse and verify it. In that profile the contiguous `prev_row_hash → row_hash` chain plus the externalised signed Merkle root form the C2PA **hard binding** (per the C2PA specification a hard binding is *"one or more cryptographic hashes that uniquely identifies … the asset"*), the row / actor / action fields become C2PA assertions, and the export signature is the C2PA claim signature. The vendor's own signed root remains the canonical integrity anchor; C2PA is the **interchange skin over it, not a second source of truth**.
3. **Verification is the product, not a claim.** "Tamper-evident" is meaningless if the customer cannot check it; bundling the verifier + signed root is the load-bearing choice that distinguishes this from a plain CSV dump.

## Consequences

- **New (paved):** an `audit_reader`-backed review read-model + filter API; a sealed-export job (PDF render + canonical-JSON + chain-segment + signed-root copy + verifier) emitted to the consumer; the export-bundle format spec is the documented, stable contract.
- **Reuses, unchanged:** [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) storage, hash chain, Merkle root, WORM bucket, crypto-shred, role separation. No new database, no new tamper-evidence stack (boundary-token boundary held).
- **Deliberately deferred to the consumer:** clause-mapping and any readiness/scoring index — domain-specific (see the consumer LOCAL that applies this).
- **Trip-wire — C2PA durability is COMPLEMENTARY, not the root of trust.** A C2PA / Content-Credential manifest travelling *with* an exported file is **fragile**: the C2PA specification gives a hard binding no normative survival guarantee across re-encode / transcode / metadata-strip, and a soft binding (perceptual fingerprint / invisible watermark) *"shall not be used as a hard binding"*. Durable provenance therefore stays the **server-side [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) hash chain + externally-signed Merkle root**, which a verifier re-checks offline regardless of what happened to any embedded manifest. The C2PA layer is an interoperability / disclosure convenience; it never replaces the externalised-root verification path.
- **Re-evaluation triggers:** a tenant-facing real-time stream (vs on-demand export); export-format versioning when the canonical-JSON shape evolves; signed-root rotation policy; a C2PA / ISO 22144 version bump, or the EU AI Act Art. 50 Code of Practice finalisation (expected Jun 2026) changing the required marking profile.

## Baseline & Deviations

**Baseline:** [FDA — 21 CFR Part 11 §11.10(b) (accurate & complete copies of records … suitable for inspection, review, and copying by the agency) and §11.10(e) (secure, computer-generated, time-stamped audit trails … available for agency review and copying)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) + [AICPA SOC 2 Trust Services Criteria CC7.2/CC7.3](https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- **Copies for inspection (§11.10(b)):** the sealed export produces accurate & complete copies suitable for inspection, review and copying.
- **Audit-trail availability (§11.10(e)):** the review projection surfaces the secure, time-stamped trail for agency/buyer review.
- **Domain neutrality:** clause-mapping deliberately deferred to the consumer LOCAL — no deviation introduced.

**Baseline (interoperable content-credential profile):** [C2PA Technical Specification 2.1 — Manifest / Claim / Assertions, hard binding vs soft binding](https://spec.c2pa.org/specifications/specifications/2.1/specs/C2PA_Specification.html) + [ISO/DIS 22144 — Authenticity of information: Content Credentials (C2PA v2 fast-tracked to ISO)](https://www.iso.org/standard/89855.html) + [EU AI Act Art. 50(2) — machine-readable, interoperable, effective, robust marking of AI-generated content (applies 2 Aug 2026)](https://artificialintelligenceact.eu/article/50/) + [European Commission — Code of Practice on Transparency of AI-Generated Content (final expected Jun 2026)](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://spec.c2pa.org/specifications/specifications/2.1/specs/C2PA_Specification.html
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- **Interoperable manifest:** the export carries a third-party-parseable Content-Credential manifest over the existing bundle (C2PA manifest/claim/assertion model, ISO/DIS 22144).
- **Durability scope-limit (documented, not a deviation):** a hard binding has no normative survival guarantee across re-encode/strip and a soft binding *"shall not be used as a hard binding"* — the durable root of trust stays the server-side [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) hash chain + externalised signed Merkle root; C2PA is a fragile complement (see the Consequences trip-wire).

## Artifacts

- This AgDR (paved kernel)
- [FDA 21 CFR Part 11 §11.10(b)(c)(e)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11) — standards-body — copies-for-inspection + audit-trail-availability requirement the export/review realise
- [AICPA SOC 2 Trust Services Criteria](https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services) — standards-body — the generalizable audited-buyer class (CC7.2/CC7.3 + audit-log export expectation)
- [C2PA Technical Specification 2.1](https://spec.c2pa.org/specifications/specifications/2.1/specs/C2PA_Specification.html) — standards-body — Content Credential manifest/claim/assertion model + the hard-binding vs soft-binding distinction the export profile maps onto (and whose durability caveat it inherits)
- [ISO/DIS 22144 — Authenticity of information: Content Credentials](https://www.iso.org/standard/89855.html) — standards-body — the C2PA v2 content-credential model fast-tracked to an ISO standard, giving the export profile an ISO-named, interoperable target
- [EU AI Act Art. 50](https://artificialintelligenceact.eu/article/50/) — standards-body — §50(2) machine-readable AI-output marking (interoperable/effective/robust) the content-credential export aligns with (applies 2 Aug 2026)
- [European Commission — Code of Practice on Transparency of AI-Generated Content](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content) — standards-body — the de-facto Art. 50 marking-profile benchmark (final expected Jun 2026); a re-evaluation trigger if it pins a specific profile
- [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (the immutable tamper-evident AuditLog this kernel projects, exports, and verifies — and the durable provenance root that C2PA complements but never replaces)
- Mechanism-extraction governance: [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) (LOCAL/PAVED split), [AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md) (immutable vendored mirror → paved kernel authored upstream), [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (forced-retrieval grounding).
- Consumer LOCAL mapping: each downstream consumer applies this kernel and adds its domain accreditation clause-map (e.g. COFRAC / ISO 15189 / 21 CFR Part 11 / ALCOA+) and any inspection-readiness score — neither of which belongs in this consumer-neutral kernel.
</content>
