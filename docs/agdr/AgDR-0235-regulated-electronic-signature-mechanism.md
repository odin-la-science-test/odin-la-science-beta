---
id: AgDR-0235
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

# Regulated electronic-signature mechanism — identity-bound signature + re-auth at signing + immutable hash-linked manifest

> In the context of SaaS holding regulated records, I decided a generic e-signature mechanism — bind the signature to the authenticated identity, re-authenticate at signing, stamp an immutable hash-linked manifest (name, UTC time, meaning) journaled in the tamper-evident audit log — to achieve 21 CFR Part 11 / eIDAS Art. 26 compliance, accepting AdES-class (not QES) as the paved default.

## Context

A regulated record (a signed notebook/lab entry, an approved SOP/procedure, a quality validation, a contract, a healthcare attestation) must be **legally meaningful** — bound to a proven identity, time-stamped, carrying an explicit *meaning*, and tamper-evidently linked to exactly what was signed. An honor-system display-name signature (a string field set on a record) does not clear that bar. This kernel defines the domain-neutral mechanism that does.

The mechanism rests on three already-paved substrates and must not contradict them:

- **Immutable tamper-evident audit log** (the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) pattern): the signing event + manifest are written as a dotted action (e.g. `record.signed`); the per-row hash chain provides the *"permanently linked … any subsequent change is detectable"* property (Annex 11 §14(b), eIDAS Art. 26(d)).
- **Strong-second-factor MFA** (the [AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) pattern, TOTP + recovery codes): supplies the re-authentication-at-signing challenge — the §11.200(a)(1) "two distinct identification components", with password re-entry as the fallback when MFA is off.
- **Authorization stack** (the [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) CASL + RLS pattern) answers *"may this user sign?"* (authorization); this kernel answers *"is the signer identity-proven at the instant of signing?"* (the signing act). The two axes are orthogonal — no conflict.

**Generalizable (Gate B = PAVED).** Identity-bound signature + re-auth at signing + a manifest of {printed name, UTC timestamp, meaning} permanently hash-linked to the signed content and audit-journaled is exactly what 21 CFR Part 11, eIDAS, and GMP Annex 11 demand of **any** SaaS handling regulated records. That makes it a paved kernel; because consumer `docs/agdr/` mirrors are immutable ([AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md)), it is authored here in spr and re-vendored downstream. Reached by forced retrieval over the corpus per [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md); the LOCAL/PAVED split follows [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md).

**What is OUT of this kernel** (pushed to each consumer's LOCAL mapping): the concrete record types it applies to, the closed `meaning` vocabulary a domain uses, reuse of a domain's attribution column and immutability lifecycle, and any record-specific version-pinning.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **B — Identity-bound signature + re-auth at signing + immutable `SignatureManifest` (signerUserId, printedName, signedAtUtc, meaning, recordContentHash, recordType, recordId, reauthMethod) hash-linked to the record and journaled in the immutable audit log (chosen)** | Satisfies Part 11 §11.50/§11.100/§11.200, eIDAS Art. 26 (advanced e-signature), Annex 11 §14 verbatim; reuses MFA + audit log + an attribution column already on the paved road; the manifest is portable across every regulated record type; one migration | A re-auth step at signing is added friction (intended); consumers must wire the manifest to their record types |
| A — Keep an honor-system display-name signature string | Zero work | Fails every source: not unique-to-individual, no re-auth, no manifest, no tamper-evident link; no inspection-readiness claim is defensible |
| C — Qualified Electronic Signature (QES): per-signer qualified certificate via a Qualified Trust Service Provider | Highest eIDAS tier; handwritten-equivalent across the EU (Art. 25(2)) | QTSP onboarding + certificate lifecycle + cost per signer; over-engineered for most consumers; Part 11 + Annex 11 do not require PKI certificates — an identity-bound + re-auth + manifest scheme is sufficient. Keep as a trip-wire for a consumer/customer that contractually demands QES |
| D — Outsource to a commercial e-signature provider (DocuSign / qualified eIDAS QES SaaS) | Vendor-managed compliance | Cloud-only egress of regulated record content; breaks a self-hosted sovereignty posture; per-envelope pricing; defeats unified-platform positioning |

## Decision

Chosen: **Option B — the e-signature mechanism kernel** — because only a re-authenticated, manifest-backed signature satisfies Part 11/eIDAS without outsourcing the regulated record flow. At signing, the user is **re-authenticated** (strong factor such as TOTP per the [AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) pattern, or password re-entry when MFA is off) — never a silent click — satisfying Part 11 §11.200(a)(1) ("at least two distinct identification components such as an identification code and password") and the non-continuous-session rule ("each signing shall be executed using all of the electronic signature components"). On success the service writes an **immutable signature manifest** capturing, per §11.50(a): the **printed name of the signer**, the **UTC date and time the signature was executed**, and the **meaning** of the signature drawn from a closed, consumer-defined vocabulary (e.g. `{authored, reviewed, approved}`). The manifest stores `recordContentHash = SHA-256(canonical(record at sign time))` and is **permanently linked** to the record (`recordType`, `recordId`) and **journaled** in the immutable, hash-chained audit log — together delivering Annex 11 §14 ((a) same impact as hand-written within the company, (b) permanently linked to the record, (c) includes time and date) and eIDAS Art. 26 ((a) uniquely linked to the signatory, (b) identifies the signatory, (c) created under the signatory's sole control via the re-auth challenge, (d) any subsequent change detectable via the content hash + audit chain).

This is an **advanced electronic signature (AdES)** under eIDAS Art. 25(1): *"An electronic signature shall not be denied legal effect … solely on the grounds that it is in an electronic form"* — sufficient legal effect as the paved default. QES (Option C) and provider outsourcing (Option D) are rejected as over-engineering / sovereignty-breaking, kept as trip-wires.

The signer (`signerUserId`) is the consumer's attribution/approver reference — the signature **proves** the attribution the consumer's records record, it does not replace record/org ownership. The signed record stays immutable per the consumer's record lifecycle; the manifest is append-only (UPDATE/DELETE forbidden, same posture as the immutable audit log).

Generic schema shape the kernel pins (consumer maps `recordType` values and the `meaning` enum to its domain):

```prisma
enum SignatureMeaning { /* consumer-defined closed set, e.g. */ AUTHORED REVIEWED APPROVED }

model SignatureManifest {
  id                BigInt           @id @default(autoincrement())
  organizationId    BigInt           // tenant/org-owned, survives signer departure
  signerUserId      BigInt?          // ATTRIBUTION — Part 11 §11.100 unique-to-one-individual; SetNull on erasure
  printedName       String           // §11.50(a)(1) printed name captured AT sign time (tombstone-safe)
  signedAtUtc       DateTime         @db.Timestamptz() // §11.50(a)(2) date+time executed (UTC)
  meaning           SignatureMeaning // §11.50(a)(3) review/approval/responsibility/authorship
  recordType        String           // consumer record-type discriminator (polymorphic, opaque ref)
  recordId          BigInt           // the signed record (no FK — polymorphic)
  recordContentHash Bytes            // SHA-256(canonical(record)) — Annex 11 §14(b) / eIDAS Art 26(d)
  reauthMethod      String           // 'totp' | 'password' — proof a re-auth challenge passed
  createdAt         DateTime         @default(now()) @db.Timestamptz()

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  signer       User?        @relation(fields: [signerUserId], references: [id], onDelete: SetNull)

  @@index([organizationId])
  @@index([recordType, recordId])
}
```

**Reversibility:** the manifest table is additive; the re-auth gate is a clean two-way door at the service layer. Landing it before real signatures exist avoids a future backfill that would have to *guess* the signer/time/meaning of historical signatures — provenance that ALCOA+ *Original* forbids reconstructing.

## Consequences

- **Schema:** adds a `SignatureManifest` table + a consumer-defined `SignatureMeaning` enum; legacy `signedBy` / `approvedBy` / `validatedBy` string fields become *derived display cache* over the manifest (the manifest is the system of record).
- **Sign flow:** `POST …/sign` → re-auth challenge → on success, the service computes `recordContentHash`, writes the manifest, flips the record to its signed/approved state, and emits `record.signed` to the immutable audit log. A failed/absent re-auth aborts with no state change.
- **Human-readable rendering** (Part 11 §11.50(b)): every printout / PDF export of a signed record renders the manifest inline — printed name, UTC timestamp, meaning — so the signature travels with the record (Annex 11 §14(b)).
- **Multi-signature:** a counter-signature / second approval is a second `SignatureManifest` with a different `meaning`. The closed enum keeps the meaning audit-exhaustive.
- **Trip-wire — QES escalation:** if a consumer/customer contractually requires eIDAS **Qualified** signatures (handwritten-equivalent, Art. 25(2)), integrate a QTSP-issued qualified certificate per signer (Option C). Until then AdES is the documented posture.
- **Trip-wire — GDPR erasure of the signer:** `printedName` is captured at sign time (tombstone-safe) while `signerUserId` is `SetNull`-on-erasure — the legal signature record survives an Art. 17 request under the legal-obligation basis (Art. 17(3)(b)) for regulated tenants.
- **Trip-wire — record version pinning at signing:** consumers capture the record version alongside `recordContentHash` so the hash unambiguously identifies the signed revision.
- **Consumers:** each downstream LOCAL maps `recordType`, the `meaning` enum, and the attribution/immutability reuse to its domain; the LOCAL H1 cites "(applies AgDR-0235)".

## Baseline & Deviations

**Baseline:** [FDA 21 CFR Part 11 — Electronic Records; Electronic Signatures (govinfo official CFR XML)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) + [eIDAS Regulation (EU) 910/2014, Art. 25/26](https://eur-lex.europa.eu/eli/reg/2014/910/oj/eng) + [EU GMP Annex 11 §14](https://health.ec.europa.eu/system/files/2016-11/annex11_01-2011_en_0.pdf) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml
**SourceTier:** standards-body
**Alignment:** Full (on the mechanism)

**Verified aspects:**

- **Signature manifest fields** — §11.50(a): *"the printed name of the signer"*, *"the date and time when the signature was executed"*, *"the meaning (such as review, approval, responsibility, or authorship) associated with the signature"* → `printedName` + `signedAtUtc` + `meaning` enum. §11.50(b): manifest *"included as part of any human readable form"* → inline render on every export.
- **Uniqueness / attribution** — §11.100(a): *"Each electronic signature shall be unique to one individual and shall not be reused by, or reassigned to, anyone else"* → `signerUserId` (one user) + `printedName` snapshot.
- **Re-authentication at signing** — §11.200(a)(1): non-biometric signatures *"employ at least two distinct identification components such as an identification code and password"*, and when not in a continuous session each signing requires all components → re-auth challenge (TOTP, or password re-entry) recorded as `reauthMethod`.
- **Permanent linkage + tamper-evidence** — Annex 11 §14(b) *"be permanently linked to their respective record"*, §14(c) *"include the time and date that they were applied"*, §14(a) *"same impact as hand-written signatures within the boundaries of the company"*; eIDAS Art. 26(d) *"any subsequent change in the data is detectable"* → `recordContentHash` + the hash-chained audit journal.
- **Legal effect** — eIDAS Art. 25(1): an electronic signature *"shall not be denied legal effect … solely on the grounds that it is in an electronic form"* → AdES posture is sufficient.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| ------ | ----------------------- | ---------- | --------- |
| Signature assurance tier | eIDAS Art. 25(2): a **Qualified** electronic signature has the equivalent legal effect of a handwritten signature EU-wide | Ship an **Advanced** electronic signature (Art. 26), not QES | Part 11 + Annex 11 require identity-binding + manifest + linkage, **not** a qualified certificate; AdES clears the bar. QES is trip-wire (C) on contractual demand |
| Second factor | §11.200(a)(1) names "identification code and password" as the example pair | TOTP ([AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md) pattern) as the strong factor, with password re-entry fallback when MFA is off | TOTP ≥ password as a distinct component; still two-component, identity-proven at sign time |

## Artifacts

- This AgDR (paved kernel)
- [FDA — 21 CFR Part 11 (govinfo official CFR XML, Title 21 Vol.1 Part 11)](https://www.govinfo.gov/content/pkg/CFR-2023-title21-vol1/xml/CFR-2023-title21-vol1-part11.xml) — standards-body — §11.50 manifest, §11.100 uniqueness, §11.200 components/re-auth, §11.10(e) audit trail
- [Regulation (EU) 910/2014 (eIDAS), consolidated text](https://eur-lex.europa.eu/eli/reg/2014/910/oj/eng) — standards-body — Art. 3 definitions, Art. 25 legal effects, Art. 26 advanced-signature requirements
- [EudraLex Vol. 4 — EU GMP Annex 11: Computerised Systems](https://health.ec.europa.eu/system/files/2016-11/annex11_01-2011_en_0.pdf) — standards-body — §14 Electronic Signature (a/b/c), §9 Audit Trails, §12.4
- Substrate AgDRs (paved): the immutable tamper-evident audit log ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) pattern) for the manifest journal + hash chain; the TOTP MFA pattern ([AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md)) for re-auth at signing; the authorization stack ([AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md)) for the orthogonal "may this user sign?" axis.
- Mechanism-extraction governance: [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) (LOCAL/PAVED split), [AgDR-0223](AgDR-0223-paved-road-file-delivery-model.md) (immutable vendored mirror → paved kernel authored upstream), [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (forced-retrieval grounding).
- Consumer LOCAL mapping: each downstream consumer applies this kernel to its concrete record types (e.g. notebook entries / standard procedures / quality validations), its closed `meaning` vocabulary, and its attribution-column + immutability-lifecycle reuse.
</content>
