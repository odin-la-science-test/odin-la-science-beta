---
id: AgDR-LOCAL-0039
timestamp: 2026-06-12T12:00:00Z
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
user_validated_date: 2026-06-12
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
governs:
  - apps/api/prisma/schema.prisma
---

# Regulated electronic signatures on OLS lab records (applies AgDR-0235)

> In the context of OLS's regulated-lab beta, facing how a signature on a lab record becomes legally meaningful, I decided to apply AgDR-0235 (identity-bound signature, re-authentication at signing, an immutable hash-linked audit-journaled manifest), to achieve 21 CFR Part 11, eIDAS Art. 26 and GMP Annex 11 §14 conformance, accepting an AdES-class (not QES) signature for the beta.

## Context

- OLS's beta targets regulated / sovereign EU labs whose load-bearing promise is "pass your inspection". An inspection-grade signature on a notebook entry, an approved SOP, or a quality validation must be **legally meaningful** — bound to a proven identity, time-stamped, carrying an explicit *meaning*, and tamper-evidently linked to exactly what was signed. The honor-system display-name signature shipped today does not clear that bar.
- **Gate A (forced retrieval, AgDR-0182).** This executes a mechanism that, until now, existed in the corpus only as deferred trip-wires and an attribution column — it contradicts no executed decision:
  - **[AgDR-LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)** (parent) owns the `DRAFT → IN_REVIEW → SIGNED` lifecycle with `signedBy/At` + `counterSignedBy/At` and post-SIGN immutability. Its **trip-wire (b)** asks for exactly this: *"bind the signature to (i) MFA challenge at sign time, (ii) reason-for-signature string, (iii) cryptographic hash of the entry content … add `signatureManifestation: JSON`"*. This decision **activates** that trip-wire.
  - **[AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md)** (sibling) owns `StandardProcedure` (SOP `DRAFT/ACTIVE/ARCHIVED`, `approvedBy/At`) and `QualityValidation` (`PENDING → APPROVED|REJECTED`, `validatedBy/At`). Its **trip-wire (b)** — *"the validator's identity must be cryptographically bound to their session at decision time (MFA + JWT bind)"* — is the same mechanism on the SOP-approval / validation surface.
  - **[AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md)** (parent) makes lab records `organizationId`-owned with `createdById` as the **attribution / e-signature axis**, citing Part 11 §11.50 *"each electronic signature shall be unique to one individual"*. The manifest's signer **is** that signing user; this decision layers identity-binding + re-auth + manifest on top — fully consistent, no rewrite.
  - **[AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)** (paved parent) supplies the immutable, hash-chained, tamper-evident journal: the signing event + manifest are written as a dotted action (e.g. `record.signed`), and the hash chain provides the *"permanently linked … any subsequent change is detectable"* property (Annex 11 §14(b), eIDAS Art. 26(d)).
  - **[AgDR-0185](../AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md)** (paved parent) supplies the **re-authentication-at-signing** challenge (TOTP, or password re-entry) — the §11.200(a)(1) "two distinct identification components" and the non-continuous-session "each signing executed using all of the electronic signature components".
  - **[AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md)** (sibling) answers *"may this user sign?"* (authorization); this decision answers *"is the signer identity-proven at the instant of signing?"* (the signing act). Orthogonal, no conflict.
  - Checked and unrelated: **[AgDR-0017](../AgDR-0017-ssh-commit-signing-as-canonical.md)** (git commit signing, not record e-signatures); overlapping-but-handled: **[AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md)** / **[AgDR-0198](../AgDR-0198-legal-and-consent-documentation-stack.md)** (signer personal data in the manifest vs erasure — mitigated by LOCAL-0038 `onDelete: SetNull` + AgDR-0136 crypto-shred).
- **Gate B (AgDR-0006 generalizability).** The decision **splits**. The *mechanism* — identity-bound signature + re-auth at signing + a manifest of {printed name, UTC timestamp, meaning} permanently hash-linked to the signed content and audit-journaled — is domain-neutral: it is exactly what 21 CFR Part 11, eIDAS, and GMP Annex 11 demand of **any** SaaS handling regulated records (e-QMS, contract e-signing, healthcare attestations, fintech approvals). That is a **paved kernel** (AgDR-0235) and, because OLS `docs/agdr/` is an **immutable vendored mirror** ([AgDR-0223](../AgDR-0223-paved-road-file-delivery-model.md)), it **cannot** be written here — it goes upstream to `sensa-paved-road`. What *is* OLS-specific — applying AgDR-0235 to `NotebookEntry`, `StandardProcedure`, `QualityValidation`; the `meaning` vocabulary (`authored` / `reviewed` / `approved`); reuse of `createdById` + the SIGNED-immutability lifecycle — is the **LOCAL mapping** recorded here, whose H1 cites *"(applies AgDR-0235)"*.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **B — Apply AgDR-0235 (the spr e-signature kernel): identity-bound signature + re-auth at signing (AgDR-0185) + immutable `SignatureManifest` (signerUserId, printedName, signedAtUtc, meaning, recordContentHash, recordType, recordId) hash-linked to the record and journaled in AgDR-0136 (chosen)** | Satisfies Part 11 §11.50/§11.100/§11.200, eIDAS Art. 26 (advanced e-signature), Annex 11 §14 verbatim; activates LOCAL-0011(b) + LOCAL-0010(b) without re-architecting them; reuses MFA + audit log + createdById already in the corpus; manifest is portable across every regulated record type | One Prisma migration (cheap now — zero prod users, `prisma migrate reset` per CLAUDE.local.md); a re-auth step at signing is added friction (intended) |
| A — Keep the honor-system display-name `signedBy` string | Zero work | Fails every source: not unique-to-individual, no re-auth, no manifest, no tamper-evident link; the beta cannot claim inspection-readiness; the explicit deferred trip-wires never close |
| C — Qualified Electronic Signature (QES): per-signer qualified certificate via a Qualified Trust Service Provider | Highest eIDAS tier; handwritten-equivalent across the EU (Art. 25(2)) | QTSP onboarding + certificate lifecycle + cost per signer; over-engineered for the beta audience; Part 11 + Annex 11 do not require PKI certificates — an identity-bound + re-auth + manifest scheme is sufficient. Keep as a trip-wire for a customer that contractually demands QES |
| D — Outsource to a commercial e-signature provider (DocuSign / qualified eIDAS QES SaaS) | Vendor-managed compliance | Cloud-only egress of regulated record content; breaks the self-hosted sovereignty pitch; per-envelope pricing; defeats the unified-platform positioning |

## Decision

Chosen: **Option B — apply AgDR-0235 (the spr e-signature kernel) to OLS records**, because it is the only option that clears all three regulatory sources while reusing mechanisms the corpus already ships, without the QES over-engineering of Option C or the sovereignty-breaking egress of Option D. At signing, the user is **re-authenticated** (TOTP per AgDR-0185, or password re-entry when MFA is off) — never a silent click — satisfying Part 11 §11.200(a)(1) ("at least two distinct identification components such as an identification code and password") and the non-continuous-session rule ("each signing shall be executed using all of the electronic signature components"). On success the service writes an **immutable `SignatureManifest`** capturing, per §11.50(a): the **printed name of the signer**, the **UTC date and time the signature was executed**, and the **meaning** of the signature drawn from a closed OLS vocabulary `{ authored, reviewed, approved }` (mapping the existing `signedBy` → `authored`, `counterSignedBy` → `reviewed`, SOP/validation `approvedBy`/`validatedBy` → `approved`). The manifest stores `recordContentHash = SHA-256(canonical(record at sign time))` and is **permanently linked** to the record (`recordType`, `recordId`) and **journaled** in the AgDR-0136 immutable, hash-chained audit log — together delivering Annex 11 §14 ((a) same impact as hand-written within the company, (b) permanently linked to the record, (c) includes time and date) and eIDAS Art. 26 ((a) uniquely linked to the signatory, (b) identifies the signatory, (c) created under the signatory's sole control via the re-auth challenge, (d) any subsequent change detectable via the content hash + audit chain). This is an **advanced electronic signature (AdES)** under eIDAS Art. 25(1): *"An electronic signature shall not be denied legal effect … solely on the grounds that it is in an electronic form"* — sufficient legal effect for the beta; QES (Option C) and provider outsourcing (Option D) are rejected as over-engineering / sovereignty-breaking, kept as trip-wires.

The signer (`signerUserId`) is the `createdById`/approver from LOCAL-0038 — the signature **proves** the attribution that LOCAL-0038 records, it does not replace org ownership. The signed record stays `SIGNED`-immutable per LOCAL-0011; the manifest is append-only (UPDATE/DELETE forbidden, same posture as AgDR-0136).

Concrete schema delta (matching the `BigInt` / `onDelete` conventions of LOCAL-0038):

```prisma
enum SignatureMeaning { AUTHORED REVIEWED APPROVED }

model SignatureManifest {
  id               BigInt           @id @default(autoincrement())
  organizationId   BigInt           // org-owned (LOCAL-0038), survives signer departure
  signerUserId     BigInt?          // ATTRIBUTION — Part 11 §11.100 unique-to-one-individual; SetNull on erasure
  printedName      String           // §11.50(a)(1) printed name captured AT sign time (tombstone-safe)
  signedAtUtc      DateTime         @db.Timestamptz() // §11.50(a)(2) date+time executed (UTC)
  meaning          SignatureMeaning // §11.50(a)(3) review/approval/responsibility/authorship
  recordType       String           // 'NotebookEntry' | 'StandardProcedure' | 'QualityValidation'
  recordId         BigInt           // the signed record (no FK — polymorphic, opaque ref per LOCAL-0008/0010)
  recordContentHash Bytes           // SHA-256(canonical(record)) — Annex 11 §14(b) / eIDAS Art 26(d)
  reauthMethod     String           // 'totp' | 'password' — proof a re-auth challenge passed
  createdAt        DateTime         @default(now()) @db.Timestamptz()

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  signer       User?        @relation(fields: [signerUserId], references: [id], onDelete: SetNull)

  @@index([organizationId])
  @@index([recordType, recordId])
}
```

**Reversibility (build-phase, zero prod users):** the manifest table is additive; the re-auth gate is a clean two-way door at the service layer. Landing it now (per `CLAUDE.local.md` reset override) avoids a future backfill that would have to *guess* the signer/time/meaning of historical signatures — provenance that ALCOA+ *Original* forbids reconstructing.

## Consequences

- **Schema migration** (zero-users reset) adds `SignatureManifest` + `SignatureMeaning`; `NotebookEntry.signedBy/counterSignedBy` and SOP/validation `approvedBy/validatedBy` become *derived views* over the manifest (the string fields may stay as denormalised display cache, but the manifest is the system of record).
- **Sign flow**: `POST …/sign` → re-auth challenge (AgDR-0185) → on success, service computes `recordContentHash`, writes the manifest, flips the record to `SIGNED`/`ACTIVE`/`APPROVED`, and emits `record.signed` to the AgDR-0136 audit log. A failed/absent re-auth aborts with no state change.
- **Human-readable rendering** (Part 11 §11.50(b)): every printout / PDF export of a signed record renders the manifest inline — printed name, UTC timestamp, meaning — so the signature travels with the record (Annex 11 §14(b)).
- **Counter-signature** (LOCAL-0011) becomes a second `SignatureManifest` with `meaning = REVIEWED`; SOP approval / quality validation are `meaning = APPROVED`. The closed enum keeps the meaning audit-exhaustive.
- **Trip-wire — QES escalation**: if a customer contractually requires eIDAS **Qualified** signatures (handwritten-equivalent, Art. 25(2)), integrate a QTSP-issued qualified certificate per signer (Option C). Until then AdES is the documented posture.
- **Trip-wire — GDPR erasure of the signer**: `printedName` is captured into the manifest at sign time (tombstone-safe) while `signerUserId` is `SetNull`-on-erasure — the legal signature record survives an Art. 17 request under the legal-obligation basis (Art. 17(3)(b)) for regulated tenants, consistent with LOCAL-0038.
- **Trip-wire — SOP version pinning at signing**: capture the SOP/record version alongside `recordContentHash` so the hash unambiguously identifies the signed revision (closes LOCAL-0011 trip-wire (g)).
- **Docs updated same commit** (AgDR-0147): `architecture/backend.md` (the signing act + manifest), `conformite/` (the Part 11 / eIDAS / Annex 11 mapping table), `reference/modules.md` (signature surface on notebook/SOP/validation).
- **Upstream**: the generic kernel ships to `sensa-paved-road` as the paved AgDR-0235 + template; this LOCAL's H1 carries "(applies AgDR-0235)" now that the kernel id is minted.

## Baseline & Deviations

**Baseline:** [FDA 21 CFR Part 11 — Electronic Records; Electronic Signatures (govinfo official CFR XML)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) + [eIDAS Regulation (EU) 910/2014, Art. 25/26](https://eur-lex.europa.eu/eli/reg/2014/910/oj/eng) + [EU GMP Annex 11 §14](https://health.ec.europa.eu/system/files/2016-11/annex11_01-2011_en_0.pdf) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml
**SourceTier:** standards-body
**Alignment:** Full (on the mechanism)

**Verified aspects:**

- **Signature manifest fields** — §11.50(a): *"the printed name of the signer"*, *"the date and time when the signature was executed"*, *"the meaning (such as review, approval, responsibility, or authorship) associated with the signature"* → OLS `printedName` + `signedAtUtc` + `meaning` enum. §11.50(b): manifest *"included as part of any human readable form"* → inline render on every export.
- **Uniqueness / attribution** — §11.100(a): *"Each electronic signature shall be unique to one individual and shall not be reused by, or reassigned to, anyone else"* → `signerUserId` (one user) + `printedName` snapshot; aligns with LOCAL-0038.
- **Re-authentication at signing** — §11.200(a)(1): non-biometric signatures *"employ at least two distinct identification components such as an identification code and password"*, and when not in a continuous session each signing requires all components → OLS re-auth challenge (TOTP per AgDR-0185, or password re-entry) recorded as `reauthMethod`.
- **Permanent linkage + tamper-evidence** — Annex 11 §14(b) *"be permanently linked to their respective record"*, §14(c) *"include the time and date that they were applied"*, §14(a) *"same impact as hand-written signatures within the boundaries of the company"*; eIDAS Art. 26(d) *"any subsequent change in the data is detectable"* → `recordContentHash` + the AgDR-0136 hash-chained audit journal.
- **Legal effect** — eIDAS Art. 25(1): an electronic signature *"shall not be denied legal effect … solely on the grounds that it is in an electronic form"* → AdES posture is sufficient for the beta.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| ------ | ----------------------- | ---------- | --------- |
| Signature assurance tier | eIDAS Art. 25(2): a **Qualified** electronic signature has the equivalent legal effect of a handwritten signature EU-wide | OLS ships an **Advanced** electronic signature (Art. 26), not QES | Part 11 + Annex 11 require identity-binding + manifest + linkage, **not** a qualified certificate; AdES clears the beta bar. QES is trip-wire (C) on contractual demand |
| Second factor | §11.200(a)(1) names "identification code and password" as the example pair | OLS uses TOTP (AgDR-0185) as the strong factor, with password re-entry fallback when MFA is off | TOTP ≥ password as a distinct component; still two-component, identity-proven at sign time |

## Artifacts

- This AgDR
- [FDA — 21 CFR Part 11 (govinfo official CFR XML, Title 21 Vol.1 Part 11)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) — standards-body — §11.50 manifest, §11.100 uniqueness, §11.200 components/re-auth, §11.10(e) audit trail
- [Regulation (EU) 910/2014 (eIDAS), consolidated text](https://eur-lex.europa.eu/eli/reg/2014/910/oj/eng) — standards-body — Art. 3 definitions, Art. 25 legal effects, Art. 26 advanced-signature requirements
- [EudraLex Vol. 4 — EU GMP Annex 11: Computerised Systems](https://health.ec.europa.eu/system/files/2016-11/annex11_01-2011_en_0.pdf) — standards-body — §14 Electronic Signature (a/b/c), §9 Audit Trails, §12.4
- Related AgDRs: [AgDR-LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) (activates trip-wire b), [AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) (activates trip-wire b), [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (createdById attribution), [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (manifest journal + hash chain), [AgDR-0185](../AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) (re-auth at signing), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (authorization, orthogonal), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (LOCAL/PAVED split), [AgDR-0223](../AgDR-0223-paved-road-file-delivery-model.md) (immutable mirror → kernel upstream)