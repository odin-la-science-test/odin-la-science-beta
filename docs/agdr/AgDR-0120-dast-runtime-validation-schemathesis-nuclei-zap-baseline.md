---
id: AgDR-0120
timestamp: 2026-05-07T03:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/security-nightly.yml
    sha256: 07aa375e256f4714fffaefce56d05b41739ae1b2d3609179461a31db0139a73f
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-dast-runtime-validation-schemathesis-nuclei-zap-baseline.sh
---

# DAST runtime validation — Schemathesis stateful + Nuclei misconfig sweep + OWASP ZAP baseline weekly

> In the context of a paved-road needing DAST runtime validation in CI, where Schemathesis stateful + Nuclei misconfig sweep + OWASP ZAP baseline scan is OSS DAST trio, I decided that DAST stack as runtime validation, to achieve OpenAPI-driven fuzz + config misconfig + auth-aware baseline coverage, accepting three-tool orchestration.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Schemathesis + Nuclei + ZAP baseline + multi-tenant tests (AgDR-0111) + pentest (AgDR-0131)** | Layered; OSS; right-tool-for-right-threat; 0 tokens | 3-tool surface to maintain |
| ZAP full active scan only | OSS DAST incumbent | High FP; misses BOLA; CI blocking |
| Defer DAST entirely | Zero overhead | Fails procurement questionnaire |
| Paid commercial DAST (Burp, StackHawk, Snyk) | Polished | Clash AgDR-0003 free-self-host |
| StackHawk SaaS | Easy CI | Built on ZAP; paid |

## Decision

Adopt **Schemathesis stateful + Nuclei nightly + OWASP ZAP baseline weekly** as the DAST runtime validation stack (with multi-tenant integration tests delegated to AgDR-0111 Testing umbrella + annual pentest delegated to AgDR-0131 ASVS umbrella), **because** layered tools targeting different threat classes outperform a single full DAST scan: Schemathesis automates BOLA detection from OpenAPI spec (the OWASP API Top 10 #1 threat), Nuclei automates misconfig + CVE template scanning, ZAP baseline satisfies the B2B procurement questionnaire Y/N "do you run DAST in CI" without the 70% FP overhead of full active scan; alternatives are either redundant with Semgrep (ZAP active alone), procurement-failing (defer DAST), or paid (Burp/StackHawk/Snyk). 0 tokens.

### 1. Schemathesis stateful (per release)

```yaml
#.forgejo/workflows/release.yml
- name: Schemathesis stateful API fuzz
 run: |
 schemathesis run \
 --checks all \
 --hypothesis-deadline 60000 \
 --base-url https://staging.example.com \ <!-- # agdr-skip-url-check -->
 --header "Authorization: Bearer ${{ secrets.STAGING_USER_A_TOKEN }}" \
 https://staging.example.com/openapi.json <!-- # agdr-skip-url-check -->
```

### 2. Nuclei nightly

```yaml
#.forgejo/workflows/security-nightly.yml
- name: Nuclei misconfig sweep
 run: |
 nuclei -u https://staging.example.com \ <!-- # agdr-skip-url-check -->
 -t /nuclei-templates/exposures \
 -t /nuclei-templates/misconfiguration \
 -t /nuclei-templates/cves \
 -severity critical,high \
 -json -o nuclei-report.json
- name: Push to Loki
 run:./scripts/push-to-loki.sh nuclei-report.json
```

### 3. ZAP baseline weekly cron

```yaml
#.forgejo/workflows/zap-baseline-weekly.yml
on: { schedule: [{ cron: '0 2 * * 0' }] } # Sunday 02:00 UTC
jobs:
 zap:
 runs-on: [self-hosted, linux, docker, ovh-eu] # per AgDR-0107 runner labels
 steps:
 - uses: zaproxy/action-baseline@v0.14.0
 with:
 target: 'https://staging.example.com' <!-- # agdr-skip-url-check -->
 allow_issue_writing: false
```

### 4. Suppression files

`.zap/baseline.conf` + `.nuclei/suppressions.yaml` track acknowledged findings with risk justification.

### 5. Cross-references (extracted decisions)

- **Multi-tenant integration test pattern** → see AgDR-0111 Testing Strategy umbrella
- **Annual third-party pentest cadence** → see AgDR-0131 ASVS umbrella

### 6. Trip wires

- **ZAP full active scan**: trip wire when SOC 2 audit explicitly demands it OR enterprise SLA mandates
- **StackHawk / Probely SaaS**: trip wire when ZAP CI complexity becomes maintenance burden
- **Burp Pro Autorize plugin**: manual pen-test BOLA verification — paid but per-engagement budget

## Consequences

### Cost

Schemathesis MIT + Nuclei MIT + ZAP Apache-2.0 = **€0/mo**. Zero new vendor. Annual pentest budget per AgDR-0131 (separate operational line).

### Anti-patterns explicitly forbidden

- ZAP full active scan in CI (high FP + blocking)
- DAST as sole security control (must layer with SAST + tests + pentest)
- Paid commercial DAST without AgDR revision justifying spend
- Skipping Schemathesis (BOLA detection lost)
- Skipping Nuclei (misconfig surface uncovered)
- Defining multi-tenant test pattern here (lives in AgDR-0111)
- Defining pentest cadence here (lives in AgDR-0131)

### Token budget

McKinley innovation tokens spent: **0**.

## Baseline & Deviations

**Baseline:** [Schemathesis docs (`ignored_auth` stateful check)](https://schemathesis.readthedocs.io/) + [Nuclei (ProjectDiscovery) docs](https://docs.projectdiscovery.io/tools/nuclei/overview) + [OWASP ZAP baseline scan](https://www.zaproxy.org/docs/docker/baseline-scan/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515100028/https://schemathesis.readthedocs.io/en/stable/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| ZAP scan mode | OWASP ZAP documents both `baseline` (passive, ~2 min) and `full-scan` (active, hours) as supported CI modes | `baseline` only (weekly Sunday 02:00 UTC cron, passive) | Full active scan produces 70%+ FP on modern SPAs, blocks CI runners for hours, duplicates Semgrep on injection class; baseline satisfies B2B procurement questionnaire Y/N without the FP overhead |
| Schemathesis check set | Schemathesis defaults to a subset of checks unless `--checks all` is specified | `--checks all` mandatory + `ignored_auth` stateful check per release on staging with two user contexts | `ignored_auth` is the closest OSS-automated BOLA detection (OWASP API #1); without `--checks all` the most valuable spec-compliance checks are skipped |
| Nuclei template selection | Nuclei ships 4000+ public templates across many categories | Three categories only: `exposures`, `misconfiguration`, `cves`; severity filter `critical,high` | Targeted runtime-misconfig and CVE-template sweep; remaining template categories overlap with Semgrep/Trivy or have high FP at our surface |
| Reporting / alerting | Nuclei/Schemathesis/ZAP each support multiple output formats; vendor docs do not prescribe a routing pattern | Nuclei JSON → Loki (AgDR-0125) + Telegram P1/P2 paging (AgDR-0122 alerting tiers); ZAP report archived in CI; Schemathesis fail = release block | Production-grade routing: surface findings into the existing observability stack rather than treating scanner reports as standalone artifacts |
| Suppression files | Each tool supports its own suppression mechanism; ZAP `baseline.conf` and Nuclei suppressions are documented features | Mandatory `.zap/baseline.conf` and `.nuclei/suppressions.yaml` with explicit risk justification per entry | Vendor-supported mechanism made mandatory and documented; justification text is paved-road convention (vendor docs do not require it) |

## Artifacts

- Schemathesis workflow: `.forgejo/workflows/release.yml` step
- Nuclei nightly workflow: `.forgejo/workflows/security-nightly.yml`
- ZAP baseline weekly: `.forgejo/workflows/zap-baseline-weekly.yml`
- Suppressions: `.zap/baseline.conf`, `.nuclei/suppressions.yaml`
- Cross-references: AgDR-0131 (pentest), AgDR-0111 (multi-tenant test pattern), AgDR-0138 (Semgrep SAST complement)

External sources:

- [Schemathesis (`ignored_auth` stateful check)](https://schemathesis.readthedocs.io/)
- [Nuclei (ProjectDiscovery)](https://github.com/projectdiscovery/nuclei)
- [OWASP ZAP](https://www.zaproxy.org/)
- [OWASP ZAP baseline scan](https://www.zaproxy.org/docs/docker/baseline-scan/)
- [OWASP API Security Top 10 2023 — BOLA #1](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)
- [zaproxy/action-baseline (GitHub Action)](https://github.com/marketplace/actions/zap-baseline-scan)
