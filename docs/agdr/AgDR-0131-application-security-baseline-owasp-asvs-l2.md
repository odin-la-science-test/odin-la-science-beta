---
id: AgDR-0131
timestamp: 2026-05-08T10:30:00Z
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
    config: templates/monorepo-base/SECURITY.md
    sha256: d27b3fa074a7ce75d1abc56724178ca5d772175edd22eba191a33ba02f87b91e
---

# Application Security baseline — OWASP ASVS Level 2 as the canonical verification standard (umbrella)

> In the context of a B2B SaaS paved-road needing an Application Security baseline, where OWASP ASVS Level 2 is verification standard recognized by SOC2 auditors, I decided OWASP ASVS L2 as the application security baseline, to achieve audit-ready security posture, accepting ASVS L2 verification overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **OWASP ASVS L2 + Top 10 + API Top 10 + SSDF** | Industry-standard B2B SaaS; SOC 2 procurement-aligned; 190 verifiable controls; 0 tokens | Documentation work to map AgDRs to controls |
| OWASP ASVS L1 | Minimum baseline | Insufficient for B2B SaaS storing customer data |
| OWASP ASVS L3 | Highest assurance | ~250 controls; formal threat modeling per feature; overkill for general B2B SaaS |
| NIST SP 800-53 as primary | US federal canonical | Overkill (1000+ controls); only relevant if US gov contracts |
| ISO 27001 as primary | International | Org-level (ISMS), not product-level |
| CIS Critical Security Controls | High-level enterprise | Too high-level for app verification |
| Bespoke checklist | Custom fit | Re-invents what ASVS already publishes; not SOC2-procurement-aligned |

## Decision

Adopt **OWASP ASVS L2** as the canonical application security verification standard, supplemented by **OWASP Top 10 2021** + **OWASP API Security Top 10 2023** as threat catalogs and **NIST SSDF SP 800-218** as Secure SDLC umbrella, **because** SOC 2 Type II procurement questionnaires (which every B2B SaaS customer eventually requests) map directly to ASVS controls; ASVS L2 is the explicit target for "applications storing sensitive data" matching our profile; the alternatives are either too low (L1, no crypto/session depth), too high (L3, formal threat modeling per feature), org-level only (ISO 27001, not product), or US-fed-only (NIST 800-53). 0 tokens.

### 1. ASVS L2 control-to-AgDR mapping table

| ASVS Chapter | AgDRs covering |
|---|---|
| V1 Architecture | This umbrella + STRIDE-Lite threat modeling cadence |
| V2 Authentication | AgDR-0066 Passport + MFA roadmap |
| V3 Session Management | AgDR-0066 + AgDR-0078 idempotency |
| V4 Access Control | AgDR-0135 CASL + Postgres RLS |
| V5 Validation/Sanitization/Encoding | AgDR-0065 Zod + AgDR-0074 sanitize-html |
| V6 Stored Cryptography | AgDR-0105 OVH Secret Manager + AgDR-0136 audit log crypto-shred |
| V7 Error Handling/Logging | AgDR-0128 Pino + AgDR-0136 audit + AgDR-0126 GlitchTip |
| V8 Data Protection | AgDR-0105 OVH Secret Manager + GDPR umbrella (U6) + AgDR-0136 |
| V9 Communication | AgDR-0103 Caddy TLS termination |
| V10 Malicious Code | AgDR-0140 Trivy + AgDR-0138 Semgrep + AgDR-0139 TruffleHog |
| V11 Business Logic | AgDR-0120 DAST + AgDR-0078 idempotency |
| V12 Files/Resources | AgDR-0090 SeaweedFS + AgDR-0074 MIME allowlist |
| V13 API/Web Service | AgDR-0075 OpenAPI + AgDR-0095 throttler |
| V14 Configuration | AgDR-0069 + AgDR-0105 + AgDR-0099 Docker + AgDR-0103 Caddy |

### 2. `SECURITY.md` at repo root

```markdown
# Security policy

Verification target: OWASP ASVS Level 2 (v4.0.3) — see [AgDR-0131].

## Reporting vulnerabilities

security@<domain>. Coordinated disclosure: 90 days.

## ASVS L2 control coverage

| Chapter | Status | Reference |
|---|---|---|
| V1 Architecture | ✓ | AgDR-0131 + threat-models/ |
| V2 Authentication | ✓ | AgDR-0066 |
|... (per mapping table) |
```

### 3. Pentest cadence

- **Annual external pentest** by CREST/OSCP-certified vendor
- **Ad-hoc** before major architectural change OR every 18 months whichever first
- **Remediation SLA**: critical ≤30 days, high ≤90 days, medium ≤180 days

### 4. STRIDE-Lite threat modeling

Per PR introducing feature in scope (auth / authz / sensitive data / payment / external integration):
- Spoofing, Tampering, Repudiation, Info Disclosure, Denial of Service, Elevation of Privilege
- 30-min lightweight session
- Documented in `docs/threat-models/<feature-slug>.md`
- Reviewer signs off in PR

### 5. SOC 2 Type II Trust Services Criteria alignment

| TSC | ASVS Coverage |
|---|---|
| CC6 Logical Access | V2 + V3 + V4 |
| CC7 System Operations | V14 + observability umbrella (U5) |
| CC8 Change Management | CI/CD AgDRs (0032 + 0061-0065) |
| CC9 Risk Mitigation | V11 + DAST + SAST |

### 6. Trip wires

- **ASVS L3 upgrade** if entering banking / health / regulated industry — formal threat modeling becomes per-feature
- **SOC 2 Type II audit prep** when first customer demands report — 6-month preparation window typical
- **GDPR Art 32 specific controls** absorbed into U6 GDPR umbrella

## Consequences

### Cost

OWASP ASVS / Top 10 / API Top 10 / NIST SSDF = **€0/mo** (public standards). Pentest annual external ≈ €15-40k depending on scope (separate budget line, not paved road tooling cost).

### Anti-patterns explicitly forbidden

- Security tools picked without ASVS control mapping (each AgDR becomes archeology)
- Skipping `SECURITY.md` at repo root (GitHub best practice + SOC 2 expectation)
- Pentest skipped because "we have SAST" (different threat surface)
- New auth/authz/payment feature merged without STRIDE-Lite (V1 violation)
- Treating ASVS L3 as default (overkill — review only if regulated industry triggers it)

### Token budget

McKinley innovation tokens spent: **0**. ASVS L2 is the industry-standard B2B SaaS verification framework.

## Baseline & Deviations

**Baseline:** [OWASP ASVS v4.0.3 (Level 2)](https://owasp.org/www-project-application-security-verification-standard/) + [OWASP Top 10 2021](https://owasp.org/www-project-top-ten/) + [OWASP API Security Top 10 2023](https://owasp.org/www-project-api-security/) + [NIST SSDF SP 800-218](https://csrc.nist.gov/publications/detail/sp/800-218/final) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514141803/https://owasp.org/www-project-application-security-verification-standard/
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**
- **ASVS Level selection (§Application Verification Levels):** L2 adopted as canonical target matching "Most applications storing sensitive data" — exact B2B SaaS profile per ASVS guidance.
- **Chapter coverage (V1–V14):** explicit AgDR mapping table covering all 14 ASVS L2 chapters (Architecture, Authentication, Session, Access Control, Validation, Cryptography, Error Handling, Data Protection, Communication, Malicious Code, Business Logic, Files, API, Configuration).
- **OWASP Top 10 2021 + API Top 10 2023:** retained as supporting threat catalogs alongside ASVS, mapped to AgDR-0135 (BOLA/BFLA), AgDR-0065+0024 (BOPLA), AgDR-0095+0073 (Resource consumption), AgDR-0069+0029 (Misconfiguration), AgDR-0052+0111 (Unsafe consumption).
- **NIST SSDF SP 800-218:** adopted as complementary Secure SDLC framework (process counterpart to ASVS's product verification).
- **SOC 2 TSC alignment:** CC6 / CC7 / CC8 / CC9 mapped to ASVS chapter coverage so procurement questionnaires translate directly.
- **Pentest cadence:** annual external CREST/OSCP-certified pentest + ad-hoc pre-major-arch + 30/90/180-day remediation SLAs match ASVS V1 and SOC 2 evidence requirements.
- **Threat modeling cadence:** STRIDE-Lite per sensitive-feature PR documented in `docs/threat-models/<slug>.md` per ASVS V1 architecture requirement.

## Artifacts

- `SECURITY.md` at repo root
- `docs/threat-models/` directory + `_template.md`
- ASVS-to-AgDR mapping (this AgDR's section 1)
- Pentest schedule + results in `docs/security/pentests/<YYYY-MM>.md` (private repo or restricted access)

External sources:

- [OWASP ASVS v4.0.3 (Level 2 default for B2B SaaS)](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Top 10 2021](https://owasp.org/www-project-top-ten/)
- [OWASP API Security Top 10 2023](https://owasp.org/www-project-api-security/)
- [NIST SSDF SP 800-218](https://csrc.nist.gov/publications/detail/sp/800-218/final)
- [SOC 2 Trust Services Criteria (AICPA)](https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2)
- [STRIDE threat modeling (Microsoft)](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats)
- [GitHub SECURITY.md best practice](https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository)
