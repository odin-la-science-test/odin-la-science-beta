---
title: 'Inspection evidence & readiness — clause map'
description: 'Reference for the inspection surface: how OLS maps its audit trail and quality signals to accreditation clause clusters for inspection readiness (evidence-assist, not a conformity assertion).'
last_updated: '2026-06-18'
audience: 'operator'
status: 'review'
agdr_refs: ['AgDR-LOCAL-0040']
---

# Inspection evidence & readiness — clause map

> Reference for the `inspection` surface (AgDR-LOCAL-0040, #478). Written in English per AgDR-0002.

## What this is — and is NOT

The inspection-readiness **score** and the sealed **evidence export** are an internal,
evidence-**assist** capability: they surface the audit trail and quality signals OLS
already holds and map them to accreditation clause clusters so a lab can prepare for an
inspection in one screen, one click.

> **They are NOT an assertion of accreditation or regulatory conformity.** A real
> external compliance claim requires confirming the exact clause numbers against the
> **purchased** ISO 15189:2022 and the **current** COFRAC SH REF 02 revision (open
> sources give document granularity only — the clause references below are clusters, not
> a certified mapping). Do not fabricate clause numbers, and do not present the score or
> the export as a certificate.

## Readiness-score axes → clause clusters

The score is the mean of the **measured** axes only; an axis with no data is reported
`not_measured` and excluded (it never flatters the score). An axis below full coverage is
`partial`, never `pass` — the over-claim trip-wire.

| Axis (`key`)                 | Measures                                                                  | Clause clusters                                                  | Notes                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `audit_chain_integrity`      | The AgDR-0136 hash chain verifies intact end-to-end (`verifyChain`).      | 21 CFR Part 11 §11.10(e); ALCOA+ _Enduring_; ISO 15189 §8.4      | `pass` only when the whole chain verifies; `fail` (score 0) on any break, with the first broken row id.                |
| `notebook_counter_signature` | Fraction of `SIGNED` notebook entries that are counter-signed (4-eyes).   | 21 CFR Part 11 §11.50; ALCOA+ _Attributable_                     | `validatedBy`/counter-sign today is a display attribution, **not** an MFA-bound e-signature — see below.               |
| `sop_currency`               | Fraction of SOPs that are `ACTIVE` (vs draft/archived).                   | ISO 15189 §8.3 (control of documents); COFRAC SH REF 02          | Document-currency signal; reported `partial` below 100 %.                                                              |
| `ai_actions_signoff`         | Fraction of journaled `actorType=AI` actions carried to a human sign-off. | EU AI Act Art. 14 (human oversight); Art. 50 (AI-output marking) | `not_measured` until AI-provenance journaling lands (AgDR-LOCAL-0043 / #486); AI-proposed-but-unsigned is never green. |

### Known partials (honest gaps, surfaced not hidden)

- **Part 11 e-signatures** — the notebook counter-signature / validation approval fields
  are display strings, not MFA-bound electronic signatures. The score marks these
  `partial`, not `pass`. Closed once regulated e-signatures land (AgDR-LOCAL-0039).
- **AI oversight** — the `ai_actions_signoff` axis stays `not_measured` until AI actions
  are journaled with `actorType=AI` + model id/version (AgDR-LOCAL-0043 / #486). An AI may
  propose but is never the terminal author of a record (Art. 14).

## Sealed evidence export → clause clusters

`POST /inspection/export` produces a downloadable JSON evidence bundle (the export action
is itself journaled into the immutable log):

| Artifact in the bundle                                                          | Clause cluster                                                                                                                   |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Canonical audit rows, on demand, org-scoped                                     | 21 CFR Part 11 §11.10(b) (copies suitable for inspection/review/copying); §11.10(c) + ALCOA+ _Available_ (retrievable on demand) |
| Per-row chain hashes (`prevHash`/`rowHash`) + the live full-chain verify status | 21 CFR Part 11 §11.10(e) (secure, time-stamped, available audit trail); ALCOA+ _Enduring_ / _Complete_                           |
| Self-describing manifest (sha256 + the rowHash recipe + canonical field order)  | Offline re-verifiability of the above                                                                                            |

### Sealed export → PDF + C2PA Content Credential (landed)

Two additional renderings of the same org-scoped bundle (each export action is itself
journaled into the immutable log):

- `POST /inspection/export/pdf` — a human-readable **PDF** (non-cryptographic; the JSON
  bundle stays the authoritative hash-verifiable artefact). 21 CFR Part 11 §11.10(b)
  human-readable copy.
- `POST /inspection/export/c2pa` (#487) — a **C2PA / ISO 22144 Content Credential**: a
  signed SVG summary with the provenance manifest embedded, establishing the lab as the
  origin of the provenance chain (lab-as-origin `claim_generator`) and carrying an EU AI
  Act Art. 50(2) AI-output disclosure (the `actorType=AI` row count). The manifest
  hard-binds back to the AgDR-0136 chain head of the exported segment.
  - **Carrier = SVG, by design.** c2pa-rs 0.49 (the engine behind `c2pa-node`) supports
    PDF for _read_ only — embedding a manifest into a PDF returns `UnsupportedType` — and
    in-memory signing is JPEG/PNG-only. SVG is a first-class, write-supported C2PA asset
    generated as a pure-JS string: no extra native dependency, browser-viewable, verifiable
    by any C2PA tool.
  - **Native build.** `c2pa-node` ships no musl prebuilt, so on the alpine/musl prod image
    its native addon is compiled from Rust source (a Rust + OpenSSL toolchain in the
    builder stage, `SKIP_BINARY_DOWNLOAD=1`); the runtime stage stays toolchain-free.
  - **Signer.** Uses the lab's configured ES256 cert/key (`C2PA_SIGN_CERT_PEM` /
    `C2PA_SIGN_KEY_PEM`, AgDR-0105) when present; otherwise the built-in C2PA **test**
    certificate, flagged `signerTrust=development` (NOT anchored to a production trust list
    — prod C2PA certs are AgDR-0105-gated and not yet minted).
  - **Timestamping (egress).** `c2pa-node`'s local signer **requires** a reachable RFC 3161
    TSA, so this export makes a network call at sign time. `C2PA_TSA_URL` configures it
    (default: the C2PA library's built-in TSA). If the TSA is unreachable the C2PA endpoint
    returns an error — the JSON and PDF exports are unaffected.

> **C2PA caveat.** An embedded Content Credential can strip on re-encode; it is a fragile,
> _complementary_ interchange layer, NOT a tamper-proof-in-transit guarantee and NOT a
> certification. OLS's durable provenance stays the server-side AgDR-0136 log + the
> (still-deferred) externally-signed Merkle root, re-verifiable offline — marketing must
> not claim the embedded credential is tamper-proof in transit, nor that the manifest
> confers EU AI Act conformity.

### Export scope limit (still deferred)

The JSON bundle is **hash-chain-verifiable** (an inspector can recompute each `rowHash`
from its `prevHash` + the canonical row, and confirm the live chain status), but it is
**NOT yet a cryptographically SIGNED export**. Still deferred — they need the paved kernel
(AgDR-0236) plus a signing key (AgDR-0105):

- a server-side **signed Merkle root** as the durable root of trust;
- a **standalone verifier** that checks a bundle offline.

## GDPR / crypto-shred

The export is org-scoped and crypto-shred-aware: an actor's erased PII appears
tombstoned/illegible, never re-exposed (AgDR-0133 / AgDR-0136).

## See also

- [AgDR-LOCAL-0040](../agdr/local/AgDR-LOCAL-0040-inspection-evidence-layer-audit-review-sealed-export-readiness-score.md) — the decision.
- [reference/modules.md § Inspection & evidence](../reference/modules.md#inspection--evidence-cross-cutting) — the surface overview.
