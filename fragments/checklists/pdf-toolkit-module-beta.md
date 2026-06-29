# Checklist — in-app PDF toolkit module (beta) — AgDR-LOCAL-0047

Manual verification that the implementation matches the decision.

**Verified 2026-06-18** against `main` (commit `64752c90`, merged via #677 — passed the full CI gate). Issue #673.

- [x] Module registered via the module registry (AgDR-LOCAL-0004) declaring `kind: product` (AgDR-0224). — `apps/web/src/lib/module-registry/index.ts:37,101`; `features/pdf-toolkit/definition.ts`.
- [x] Placed on **Hugin lab** (AgDR-LOCAL-0003), primary navigation; listed in the access-tier catalogue (AgDR-LOCAL-0007). — `definition.ts` `platform:'lab'`, route `lab/pdf`.
- [x] Owns an **`ols-pdf`** bucket behind `FileStorageSPI` (AgDR-LOCAL-0018) on SeaweedFS (AgDR-0090); upload validation (size + MIME) enforced. — `common/storage/bucket.ts` `Pdf:'ols-pdf'`; `file-policies.ts` `PDF_DOCUMENT_POLICY` (50 MB, `application/pdf`, magic-byte sniff).
- [x] Engine = **`pdf-lib`** (dependency added to the consumer-owned `package.json`); **pdfkit untouched** (generation engine for #478). — `apps/api/package.json` `pdf-lib ^1.17.1`.
- [x] v1 operations are **merge** + **split/extract pages** only — no OCR / convert / compress (Stirling-PDF trip-wire). — `POST /pdf-documents/merge`, `POST /pdf-documents/:id/split`.
- [x] A **dual SHARED-SERVICE capability** is exposed so other modules can invoke ops (notebook→PDF, merge the inspection-evidence bundle #478). — `pdf-toolkit.module.ts` exports `PdfToolkitService`.
- [x] **Sign deferred to v2** and, when added, **reuses** the e-signature mechanism (AgDR-0235 / AgDR-LOCAL-0039) — no new signer. — not implemented in v1 (intentional).
