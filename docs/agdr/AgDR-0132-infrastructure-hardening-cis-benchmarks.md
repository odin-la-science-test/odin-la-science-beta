---
id: AgDR-0132
timestamp: 2026-05-08T13:30:00Z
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
    config: templates/ci/.forgejo/workflows/security-nightly.yml
    sha256: 07aa375e256f4714fffaefce56d05b41739ae1b2d3609179461a31db0139a73f
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-infrastructure-hardening-cis-benchmarks.sh
---

# Infrastructure hardening — CIS Benchmarks as canonical configuration baseline (umbrella)

> In the context of a self-hosted OVH paved-road needing infrastructure hardening baseline, where CIS Benchmarks are the auditor-recognized configuration-hardening standard, I decided CIS Benchmarks as infrastructure hardening baseline, to achieve audit-ready hardening posture, accepting partial coverage on Ubuntu CIS profiles vs RHEL.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **CIS Benchmarks + DevSec Ansible + Docker Bench** | Industry-standard; SOC2-recognized; programmatic; 0 tokens | Documentation + per-component coverage matrix |
| NIST SP 800-53 hardening | US fed comprehensive | Already covered by ASVS L2 mapping (AgDR-0131) |
| STIGs (DoD) | Most prescriptive | US DoD-specific; commercial-unfriendly |
| Vendor-specific guides only | Component-tailored | Fragmented; no cross-component baseline |
| Bespoke hardening | Custom fit | Re-invents CIS; no SOC2 reference value |

## Decision

Adopt **CIS Benchmarks** (Linux + Docker + PostgreSQL + GitHub) + **DevSec Ansible hardening collection** + **Docker Bench for Security in CI** as canonical infrastructure hardening umbrella, **because** CIS Benchmarks are the most-recognized industry-standard configuration baselines (referenced in SOC 2 questionnaires, ASVS, ISO 27001), DevSec automates CIS Linux + service hardening via our adopted Ansible (AgDR-0102), Docker Bench is the canonical CIS Docker verifier maintained by Aqua, and the combination eliminates ad-hoc per-deployer hardening drift. 0 tokens.

### 1. CIS coverage per component

`deploy/hardening/cis-coverage.md`:

| Component | Benchmark | Mechanism | Status |
|---|---|---|---|
| OS (Debian 12 / Ubuntu 24.04) | CIS Debian/Ubuntu | DevSec `os_hardening` + `ssh_hardening` Ansible | tracked |
| Docker | CIS Docker v1.6+ | Docker Bench for Security (CI) | tracked |
| PostgreSQL 16 | CIS PostgreSQL 16 | postgresql.conf.cis.tmpl + pg_hba allowlist | tracked |
| Nginx (static container) | CIS Nginx | DevSec `nginx_hardening` | tracked |
| Caddy (edge) | Vendor production checklist | manual + Ansible | tracked |
| GitHub org | CIS GitHub Benchmark | Branch protection + permissions | tracked |

### 2. DevSec Ansible install

```yaml
# deploy/ansible/requirements.yml
collections:
 - name: devsec.hardening
 version: '>=10.0.0'
```

```yaml
# deploy/ansible/playbooks/harden-vps.yml
- hosts: all
 roles:
 - devsec.hardening.os_hardening
 - devsec.hardening.ssh_hardening
```

### 3. Docker Bench for Security in CI

```yaml
#.forgejo/workflows/security-nightly.yml
name: Security nightly
on: { schedule: [{ cron: '0 2 * * *' }] }
jobs:
 docker-bench:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - run: docker run --rm --net host --pid host --userns host --cap-add audit_control \
 -v /var/lib:/var/lib -v /var/run/docker.sock:/var/run/docker.sock \
 docker/docker-bench-security
 # Compare findings to baseline; fail on regressions
```

### 4. Postgres CIS template

```ini
# deploy/postgres/postgresql.conf.cis.tmpl (Ansible Jinja2)
password_encryption = scram-sha-256
ssl = on
ssl_min_protocol_version = 'TLSv1.3'
log_connections = on
log_disconnections = on
log_failed_connections = on
log_min_duration_statement = 1000
row_security = on
shared_preload_libraries = 'pg_stat_statements'
```

### 5. Lynis weekly host audit

```yaml
# Ansible cron
- name: Lynis weekly audit
 cron:
 name: lynis-weekly
 weekday: '0'
 hour: '3'
 job: '/usr/sbin/lynis audit system --quiet --report-file /var/log/lynis/$(date +\%Y-\%m-\%d).log'
```

Push results to Loki (per AgDR-0125) for trend dashboards.

### 6. Forgejo Actions runner hardening

- Self-hosted runners ephemeral (one-job-per-runner)
- `permissions: {}` default per workflow, opt-in granular
- Branch protection (PR review + status checks required)
- CIS GitHub Benchmark applied to org settings
- Secrets scoped to environment, not repo-wide

### 7. Trip wires

- **STIG-level hardening** if entering US DoD or regulated banking (separate ADR)
- **CIS L2 (more restrictive level)**: default is L1; L2 trip wire if compliance audit demands
- **Confidential computing** (SGX, AMD SEV) trip wire for highly sensitive tenants
- **Reopen if CIS Docker Benchmark v2.x** (major rev): mechanical migration

## Consequences

### Cost

CIS Benchmarks (free with registration) + DevSec (Apache-2.0) + Docker Bench (Apache-2.0) + Lynis (GPL-3.0) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Per-deployer ad-hoc hardening (drift inevitable)
- Docker default daemon settings (privileged false, no user-ns, defaults insecure)
- Postgres `trust` auth in `pg_hba.conf` outside local Unix socket
- `password_encryption = md5` (deprecated; CIS requires `scram-sha-256`)
- Forgejo Actions `permissions: write-all` default
- Skipping Lynis weekly audit (drift goes unnoticed)
- Re-inventing CIS as "internal hardening guide"

### Token budget

McKinley innovation tokens spent: **0**. CIS is industry standard.

## Baseline & Deviations

**Baseline:** [CIS Benchmarks (Linux + Docker + PostgreSQL + GitHub)](https://www.cisecurity.org/cis-benchmarks) + [DevSec Hardening Framework](https://github.com/dev-sec/ansible-collection-hardening) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260504131338/https://www.cisecurity.org/cis-benchmarks
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Benchmark profile | CIS Benchmarks ship L1 (general use) and L2 (more restrictive) profiles | L1 as paved-road default; L2 trip-wire if compliance audit demands | L1 is the boring industry baseline; L2 carries operational friction not justified for paved road v1 |
| CIS coverage tracking | CIS provides per-control assessment guidance; no specific repo artefact prescribed | `deploy/hardening/cis-coverage.md` matrix with each control mapped to "implemented / accepted gap / N/A" + risk justification | Makes drift visible at repo level; auditor-friendly evidence; explicit accepted-gaps prevent silent erosion |
| Docker CIS verification | CIS Docker Benchmark = control list; Docker Bench (Aqua) is the canonical verifier | Docker Bench for Security nightly in CI; baseline + acknowledged exceptions in `deploy/hardening/docker-bench-baseline.md`; fail CI on new INFO/WARN/ERROR regressions vs baseline | Mechanical CI gate beyond manual checklist; complements Trivy CVE scan (AgDR-0140) — non-overlapping scope |
| Postgres CIS configuration | CIS PostgreSQL 16 Benchmark lists ~150 controls | Hard-mandated subset: `password_encryption = scram-sha-256`, `ssl = on`, `log_connections/disconnections/failed_connections = on`, `log_min_duration_statement = 1000`, `row_security = on`, `shared_preload_libraries = 'pg_stat_statements'`, restricted `pg_hba.conf` | Pulled-up to AgDR-level the controls with highest security impact and cross-AgDR dependencies (RLS per AgDR-0135); remaining controls tracked in coverage matrix |
| Forgejo Actions runner hardening | CIS GitHub Benchmark covers org settings; runner hardening is OS+config layered | Self-hosted runners ephemeral (one-job-per-runner) + `permissions: {}` default + branch protection (PR review + status checks) + secrets scoped to environment | Stricter than vanilla CIS GitHub; ephemeral pattern prevents persistent-secret theft; explicit `permissions: {}` default enforced via zizmor (per AgDR-0028) |
| Continuous compliance | CIS recommends periodic re-assessment | Lynis weekly host audit + Docker Bench nightly + custom Postgres CIS check; results pushed to Loki/Grafana for trend | Continuous beats periodic; surfaces drift between formal audits |

## Artifacts

- Coverage matrix: `deploy/hardening/cis-coverage.md`
- Ansible requirements: `deploy/ansible/requirements.yml`
- Ansible playbook: `deploy/ansible/playbooks/harden-vps.yml`
- Docker Bench CI: `.forgejo/workflows/security-nightly.yml`
- Postgres template: `deploy/postgres/postgresql.conf.cis.tmpl`
- Extends: AgDR-0083, 0026, 0027, 0029, 0030, 0031, 0032, 0069

External sources:

- [CIS Benchmarks (Center for Internet Security)](https://www.cisecurity.org/cis-benchmarks)
- [CIS Docker Benchmark](https://www.cisecurity.org/benchmark/docker)
- [CIS PostgreSQL Benchmark](https://www.cisecurity.org/benchmark/postgresql)
- [DevSec Hardening Framework](https://github.com/dev-sec/ansible-collection-hardening)
- [Docker Bench for Security (Aqua)](https://github.com/aquasecurity/docker-bench-security)
- [Lynis (CISOfy)](https://cisofy.com/lynis/)
- [STIGs (rejected as primary)](https://public.cyber.mil/stigs/)
