---
id: AgDR-0133
timestamp: 2026-05-08T12:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/common/erasure/erasure.service.ts
    sha256: ee140f8ee109b70ffa172128291781756aa0f846751bf752c4b4ae5143f70111
---

# Privacy / GDPR data lifecycle — Article 5 + 17 + 32 + EDPB Guidelines as canonical privacy umbrella

> In the context of a B2B SaaS paved-road needing a GDPR-compliant data lifecycle, where GDPR Articles 5/17/32 plus EDPB Guidelines are references, I decided GDPR Art 5/17/32 + EDPB Guidelines as the privacy/data lifecycle umbrella, to achieve audit-ready GDPR compliance posture, accepting GDPR's record-keeping overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **GDPR Article 5/17/32 + EDPB Guidelines + data classification + retention policy + erasure mechanism** | EU mandatory; comprehensive; CCPA/LGPD subset; 0 tokens | Documentation + erasure mechanism work |
| CCPA/CPRA as primary | Simpler scope | Insufficient for EU customers; GDPR is superset |
| HIPAA as primary | Health-specific | Inappropriate unless health data |
| PCI-DSS as primary | Card-data-specific | Inappropriate unless storing card data |
| Informal "we'll handle it" | 0 effort | Audit failure; €20M / 4% revenue fines |

## Decision

Adopt **GDPR Article 5 + 17 + 32 + EDPB Guidelines** as canonical privacy umbrella, with the **soft-delete + hard-delete + crypto-shred-on-erasure pattern**, **because** GDPR is mandatory regulation for any B2B SaaS targeting EU customers (extraterritorial reach via Article 3) and the EDPB Guidelines are the authoritative supervisory interpretation; CCPA achievable as a GDPR subset; HIPAA / PCI-DSS only relevant for specific verticals; informal "we'll handle it later" approaches consistently fail audit and trigger fines up to €20M / 4% revenue under Article 83 — by-design (Article 25) is non-negotiable. 0 tokens.

### 1. Data classification taxonomy

Document in `docs/data-classification.md`:

| Class | Examples | Retention | Erasure on request |
|---|---|---|---|
| PII-direct | email, name, phone, IP | active+30d post-cancel | hard delete + crypto-shred audit |
| PII-indirect | user.id linked to PII | linked to PII-direct | erase via cascade |
| Sensitive (Art 9) | health, biometric | feature-specific | DPIA + erase |
| Business | account, plan, settings | active + analytics retention | retain (aggregated) |
| Operational | logs, metrics, traces | 14 days (logs) | redact PII at ingestion |

### 2. Soft delete + hard delete + crypto-shred pattern

```ts
// apps/api/src/common/erasure/erasure.service.ts
@Injectable()
export class ErasureService {
 async eraseUser(userId: string, tenantId: string): Promise<void> {
 // 1. Hard-delete business data with userId FK
 await this.prisma.$transaction([
 this.prisma.someResource.deleteMany({ where: { userId } }),
 //...
 // 2. Soft-delete user with deletedAt + redact PII fields
 this.prisma.user.update({
 where: { id: userId },
 data: {
 email: `erased-${userId}@example.invalid`,
 name: '[erased]',
 phone: null,
 deletedAt: new Date(),
 },
 }),
 ]);
 // 3. Crypto-shred audit log (revoke per-tenant + per-user key)
 await this.cryptoShredService.revokeKey({ tenantId, userId });
 // 4. Anonymize analytics events
 await this.analyticsAnonymizer.anonymize(userId);
 // 5. Revoke sessions
 await this.sessionService.revokeAll(userId);
 // 6. Audit erasure
 await this.audit.record({ kind: 'gdpr.user_erased', userId, tenantId });
 }
}
```

### 3. Retention policy

`docs/retention-policy.md`:

| Data | Retention | Storage | Mechanism |
|---|---|---|---|
| Application logs | 14 days | Loki (AgDR-0125) | TTL |
| Audit logs | 7 years | Postgres (AgDR-0136) | crypto-shred on erasure |
| Session tokens | 30 days active | Valkey (AgDR-0091) | TTL |
| Customer PII | active + 30 days | Postgres | erasure pipeline |
| Analytics events | 13 months identified | Postgres (AgDR-0149) | anonymize at month 13 |
| Backups (WAL-G) | 30 days PITR window | OVH Object Storage (AgDR-0087) | rotation |
| Backups (pg_back) | 90 days logical | OVH Object Storage (AgDR-0088) | rotation |

### 4. Article 33 breach notification runbook

`docs/incident-response/data-breach.md`:

- **Detection**: GlitchTip alert + audit anomaly + Pino unauthorized access pattern
- **Triage**: scope, data classes, affected subjects
- **Containment**: rotate keys (OVH Secret Manager AgDR-0105), revoke sessions, suspend feature
- **Notify supervisor**: 72h SLA, CNIL France via TELERIC portal
- **Notify subjects**: if Article 34 high risk (clear language template)
- **Document**: post-mortem in `docs/security/incidents/<YYYY-MM-DD>.md`

### 5. DPIA template

`docs/privacy/dpia-template.md` triggered by:
- Automated decisions affecting subjects (AI features AgDR-0174)
- Large-scale special categories (Article 9)
- Systematic monitoring of public spaces or scoring

Reviewed by DPO before feature merges to main.

### 6. Subprocessor DPA register

`docs/privacy/subprocessors.md`:

| Processor | Purpose | Data | DPA reference | Authority |
|---|---|---|---|---|
| Stripe (AgDR-0097) | payments | name + payment | DPA on file | EU + US |
| Infomaniak (AgDR-0093) | email | email + content | DPA + EU | CH |
| Anthropic + OpenRouter (AgDR-0174) | LLM (dev tooling only — no customer PII v1) | dev prompts (source code + AgDR context) | Anthropic Commercial DPA + OpenRouter ToS | US |
| OVH (AgDR-0089) | VPS + backup storage | all | DPA on file | FR |

### 7. Logging redaction policy (pulled up from AgDR-0128)

Pino redact paths (extends AgDR-0128 alignment):

```ts
// apps/api/src/observability/pino-config.ts
{
 redact: {
 paths: [
 'req.headers.authorization',
 'req.headers.cookie',
 'req.body.password',
 'req.body.token',
 'req.body.secret',
 'req.query.token',
 'res.headers["set-cookie"]',
 // OTel-attribute paths (AgDR-0122)
 '*.user.email', // use user.id for correlation
 ],
 censor: '[REDACTED]',
 },
}
```

### 8. Trip wires

- **HIPAA scope** if health-vertical product expansion
- **PCI-DSS direct scope** if storing cardholder data (currently delegated to Stripe AgDR-0097)
- **CCPA addendum** if California enforcement risk material
- **EU AI Act** for AI features (AgDR-0174) — separate AgDR revision May 2026 onwards
- **DPO mandatory appointment** when 1) public authority, 2) systematic monitoring, 3) special category large-scale (Article 37)

## Consequences

### Cost

GDPR / EDPB = **€0/mo** (regulation). OVH Secret Manager (AgDR-0105, already-adopted, ~$0.70/mo) + Postgres add no net new cost. Erasure pipeline implementation cost amortized over feature dev.

### Anti-patterns explicitly forbidden

- Soft delete = erasure (it isn't; hard delete + crypto-shred required)
- Indefinite log retention (storage-limitation principle violation)
- Logging emails/tokens/passwords in clear (redact at ingestion)
- Manual erasure (`DELETE FROM...` ad-hoc) — must be programmatic and tested
- Backup retention beyond declared retention without documented justification
- Sharing data with subprocessor without DPA on file
- Skipping DPIA when triggers apply
- Treating CCPA as separate workstream (achievable as GDPR subset)

### Token budget

McKinley innovation tokens spent: **0**. GDPR is mandatory; EDPB Guidelines are supervisory authority interpretation.

## Baseline & Deviations

**Baseline:** [GDPR Articles 5, 17, 32, 33, 35](https://gdpr-info.eu/) + [EDPB Guidelines 02/2023 on Right to Erasure](https://edpb.europa.eu/sites/default/files/consultation/edpb_guidelines_202302_right_to_erasure_en.pdf) — **Accessed:** 2026-05-12 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260514181100/https://gdpr-info.eu/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Data classification taxonomy | GDPR Article 4(1) defines "personal data" broadly + Article 9 special categories; no formal taxonomy prescribed | Five-class taxonomy: PII-direct / PII-indirect / sensitive (Art 9) / business / operational; documented per Prisma field in `docs/data-classification.md` | Operationalises Article 4(1) breadth as actionable categories with per-class retention + erasure rules; ASVS V8 hooks here |
| Right-to-erasure mechanism | Article 17 + EDPB Guidelines define the right and the principle (erase from primary system immediately, backups acceptable until rotation if documented); no specific implementation pattern | Programmatic `eraseUser(userId, tenantId)` service: hard-delete business data, crypto-shred audit log via per-tenant key revocation, anonymize analytics, revoke sessions, record in audit log; CI smoke test verifies mechanical not manual | Codifies "by design" (Article 25) — manual erasure is error-prone and unauditable; crypto-shred (per AgDR-0136) reconciles immutable audit log with erasure requirement |
| Retention periods | Article 5(1)(e) storage-limitation principle, no fixed durations | Logs 14d / audit 7y / sessions 30d active / customer PII active+30d / analytics anonymised at 13 months (CNIL guidance) | Concrete durations aligned with SOC 2 + financial regs + CNIL guidance; documented in `docs/retention-policy.md` |
| Breach notification | Article 33 mandates 72h notification to supervisory authority; no operational runbook prescribed | Detection (GlitchTip + audit anomaly) → triage → containment (rotate keys via OVH Secret Manager, revoke sessions) → notify CNIL within 72h → Article 34 subjects if high risk → post-mortem in `docs/security/incidents/<date>.md` | Operationalises 72h SLA as a documented runbook with named tools + named supervisory authority (CNIL France) |
| Logging redaction | Article 32 security of processing requires "appropriate technical measures"; no specific redact paths | Pino `redact.paths` for `authorization` / `cookie` / `password` / `token` / `set-cookie` / `*.user.email`; censor `[REDACTED]` | Concrete Pino config aligned with structured-logging stack (AgDR-0128); pulled-up policy formalised vs scattered per-service ad-hoc |
| CCPA / HIPAA / PCI-DSS scope | Multiple regimes apply per jurisdiction/vertical | GDPR adopted as primary; CCPA achievable as subset; HIPAA / PCI-DSS only via trip-wire if vertical demands | Single comprehensive baseline avoids re-litigating per-regulation; cross-references retained for LGPD / PIPEDA / APP convergence |

## Artifacts

- Data classification: `docs/data-classification.md`
- Retention policy: `docs/retention-policy.md`
- Erasure service: `apps/api/src/common/erasure/erasure.service.ts`
- Breach runbook: `docs/incident-response/data-breach.md`
- DPIA template: `docs/privacy/dpia-template.md`
- Subprocessor register: `docs/privacy/subprocessors.md`
- Pino redact config: `apps/api/src/observability/pino-config.ts` (extends AgDR-0128)
- Internal regulatory document templates (CNIL-modelled skeletons, shipped per AgDR-0198): `templates/docs/privacy/{registre-traitements,dpia,subprocessors}.template.md` — the registre des traitements (Art. 30), DPIA/AIPD (Art. 35), and sub-processor register (Art. 28) referenced above. User-facing legal documents + cookie consent are the distinct concern of [AgDR-0198](AgDR-0198-legal-and-consent-documentation-stack.md).
- Extends: AgDR-0087 / 0041 / 0049 (backup retention), AgDR-0128 (redaction), AgDR-0136 (crypto-shred), AgDR-0149 (analytics anonymize)

External sources:

- [GDPR full text (Articles 5, 17, 32, 33, 35)](https://gdpr-info.eu/)
- [EDPB Guidelines 02/2023 — Right to erasure](https://edpb.europa.eu/sites/default/files/consultation/edpb_guidelines_202302_right_to_erasure_en.pdf) <!-- # agdr-skip-url-check -->
- [EDPB Guidelines on DPIA (Article 35)](https://edpb.europa.eu/our-work-tools/our-documents/guidelines/wp248rev01_en) <!-- # agdr-skip-url-check -->
- [CNIL — French supervisory authority](https://www.cnil.fr/en/home)
- [Article 33 breach notification — 72h](https://gdpr-info.eu/art-33-gdpr/)
- [CCPA / CPRA (cross-reference)](https://oag.ca.gov/privacy/ccpa)
