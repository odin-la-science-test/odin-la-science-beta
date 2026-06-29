---
id: AgDR-0181
timestamp: 2026-05-14T19:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-3.0-or-later
license_osi: true
cost_model: free-self-host
boring_choice: not-applicable
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-15
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/config-drift/ansible-drift.cron
    sha256: e0d2b922148a27ead419c4b5dc20bc4767449b7ee336a521bb9e46709087b4fd
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-ansible-drift.sh
---

# Config drift detection — Ansible `--check --diff` nightly against live OVH VPS (forced synthesis)

> In the context of detecting `repo ↔ live VPS` config drift on ~4 Ubuntu OVH VPS without RHEL licensing, I decided Ansible `--check --diff` nightly cron as forced-synthesis with brittleness mitigation and Loki integration, to achieve drift detection without inventing tooling, accepting no named-B2B-SaaS adopter precedent.

## Context

- **The specific failure mode this AgDR covers**: operator (human or compromised agent) edits `/etc/<service>/<config>` directly on the live VPS, restarts the service, and the change persists silently until the next paved-road `ansible-playbook deploy` overwrites it — which may be weeks. None of [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) R30 (repo-file SHA pin) / [AgDR-0179](AgDR-0179-host-cve-management-unattended-upgrades-needrestart-debsecan-vuls.md) / [AgDR-0180](AgDR-0180-os-baseline-audit-lynis-aide.md) detect this.
- **Honest finding from May 2026 research pass**: the cron+`--check --diff` pattern is **widely recommended but not widely case-studied**. Specifically:
 - [Red Hat 2023-11-15 blog](https://www.redhat.com/en/blog/agentless-configuration-drift-detection-and-remediation) endorses agentless drift detection but the worked examples are RHEL/Windows; pushes Event-Driven Ansible (paid AAP) as the production path.
 - [Spacelift blog](https://spacelift.io/blog/ansible-configuration-drift-management) recommends `--check --diff` cron — Spacelift sells a competing IaC orchestration platform (vendor bias acknowledged).
 - [systemli/ansible-drift](https://github.com/systemli/ansible-drift) v2.5.0 early 2026 — 19 stars, single small-org adopter (systemli.org, German tech NGO hosting mail/services).
 - [jwkenney 2024 post](https://jwkenney.github.io/auditing-configuration-drift/) — **explicitly rejects** `--check --diff` as "too brittle to be useful", citing `register` and Jinja template brittleness. Proposes fetch-and-local-diff alternative.
 - Targeted search for engineering blogs of named B2B SaaS adopters (GitLab, Sentry, Buffer, Basecamp, Discourse) documenting cron+`--check --diff` in production returned **zero results**.
- **Brittleness reality**: when a playbook task uses `register: result` and the next task uses `when: result.changed`, `--check` may skip the register because the task did not actually run — downstream `when:` evaluates against undefined or stale state. Documented Ansible behaviour. Workarounds: `check_mode: false` on the register-only task forces real execution under check mode; `ignore_errors: true` accepts the brittleness. Each weakens the drift signal slightly but is navigable when the paved-road controls its own playbooks (we avoid `register`-conditional flows by design).
- **Excluded from scope**: cloud-API drift (no cloud APIs in OVH VPS paved road — no AWS / GCP / Azure config to drift); container config (handled by image immutability + [AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md) scanning); database schema (handled by [AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md) Prisma migrate).

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesise:

- **Red Hat Insights Drift + Event-Driven Ansible** (<https://www.redhat.com/en/blog/agentless-configuration-drift-detection-and-remediation>) — RHEL-licensed; does not run on plain Ubuntu OVH VPS; rejected by stack constraint.
- **HashiCorp Sentinel / Spacelift Drift / Terraform drift** (<https://developer.hashicorp.com/sentinel>, <https://spacelift.io/blog/ansible-configuration-drift-management>) — Terraform-scoped or vendor-marketing; do not cover Ansible-managed `/etc/*` files on VPS.
- **CloudQuery drift detection** (<https://www.cloudquery.io>) — operates on cloud-API state; wrong scope for `/etc/<service>/<config>` files.
- **systemli/ansible-drift** (<https://github.com/systemli/ansible-drift>) — single small-org adopter (19 stars); pattern not case-studied at named B2B SaaS scale.
- **jwkenney 2024 — fetch-and-local-diff** (<https://jwkenney.github.io/auditing-configuration-drift/>) — rejected `--check --diff` as too brittle; proposed alternative reinvents what Ansible already does in 80% of cases.

Verdict: no transverse standard exists for "detect drift between Ansible playbook and live Ubuntu VPS state without RHEL licensing". Synthesis is forced; the cron + `--check --diff` pattern is folklore (Spacelift/Red Hat marketing blogs) but mechanically navigable when the paved-road controls its own playbooks.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Ansible `--check --diff` cron with brittleness mitigation (chosen — forced-synthesis)** | Free + boring-Ansible-since-2013; covers the exact failure mode (operator edits live config); single Ansible binary; diff output integrates with Loki | jwkenney explicitly rejects; brittleness on `register`/templates real; **no named B2B SaaS production case study found**; forced-synthesis honestly labelled |
| Red Hat Insights Drift / Event-Driven Ansible | Managed, RHEL-blessed, SOC2-friendly | RHEL-licensed; does not run on plain Ubuntu OVH; stack-constraint rejection |
| HashiCorp Sentinel / Spacelift / Terraform drift | Mature IaC drift detection | Terraform-scoped; does not cover Ansible config files on VPS |
| CloudQuery drift detection | Active OSS; SQL-queryable state | Operates on cloud-API state; not on `/etc/` files on VPS |
| Driftctl (Snyk) | Was the canonical OSS drift tool | Maintenance mode since 2025; Snyk deprecated it; not boring going forward |
| Fetch-and-local-diff (jwkenney's alternative) | Avoids `--check` brittleness; explicit | Reinvents what `--check --diff` does in 80% of cases; no published-named-org adopter either |
| Tripwire / AIDE on `/etc/` only | File-integrity baseline | AIDE is already adopted ([AgDR-0180](AgDR-0180-os-baseline-audit-lynis-aide.md)) but alerts on *bytes changed*, not on *playbook-expected vs reality*; legitimate playbook deploys produce noise without re-baseline; complementary not substitutive |
| osquery + scheduled queries | Powerful endpoint visibility | Heavy at 4 VPS; SOC2 ROI emerges at 100+ endpoints |
| Build paved-road config-as-code conformance tests against vendor reference | Most rigorous | Out of scope; would be a separate substantial initiative |
| Accept the gap, rely on PR review + AIDE | Zero new tooling | Operator edits live config → no detection until next deploy; the exact failure this AgDR addresses |

## Decision

Chosen: **Ansible `--check --diff` nightly cron, explicitly labelled forced-synthesis**, because (1) **no boring named-org standard exists** at the granularity of "Ansible playbook ↔ live Ubuntu VPS config drift, without RHEL licensing" — extensive search returned zero named B2B SaaS case study; the pattern is folklore from vendor-biased marketing blogs (Spacelift, Red Hat AAP) and one small NGO adopter (systemli, 19 stars); the alternatives are either RHEL-licensed (Insights/EDA, stack-constraint rejected) or wrong-scope (Terraform/CloudQuery cloud-API only); (2) **the failure mode is real and not covered by other paved-road controls** — operator edits live config is detected by neither R30 (repo-only) nor AIDE (alerts on bytes, not on intent-vs-reality alignment); (3) **brittleness is real but navigable** when the paved-road controls its own playbooks — `register`-conditional patterns can be avoided by design, `check_mode: false` annotations on register-only tasks are documented Ansible primitives; (4) **honesty about forced-synthesis** — `boring_choice: not-applicable` is the honest classification: this is a meta/policy paved-road decision that synthesises a pattern from primitives (Ansible `--check --diff` exists, the cron-based drift-detector pattern is folklore not boring-adopted), following the same "no transverse standard exists at this granularity → vocabulary borrowed from named standards, format invented at minimum" posture as [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) and [AgDR-0176](AgDR-0176-citation-source-quality-extension.md); `forced-move` was rejected because the AgDR-0004 enum defines that value for "incumbent decaying → successor with credible governance" (e.g. Driftctl → its successor), and `ansible --check --diff` is not a successor to Driftctl, it's a different category of tool (intent-vs-reality on Linux hosts vs cloud-API state); (5) **trade-offs accepted**: pattern is not named-org-validated, brittleness exists, jwkenney rejects it. Re-evaluation triggered if a boring named-org standard emerges or if brittleness empirically dominates.

Classification rationale: `not-applicable` is used in the AgDR-0005 / AgDR-0176 / AgDR-0173 lineage for "meta/policy paved-road decisions where no transverse boring standard exists at the right granularity and vocabulary is borrowed from named primitives". This AgDR follows the same posture honestly — the Ansible `--check --diff` primitive itself is boring (Ansible since 2013), but the *cron-based drift-detector pattern* combining it with promtail + Loki + Grafana alerting is folklore-synthesised and lacks a named B2B SaaS production case study.

## Consequences

- **Provisioning**: paved-road Ansible role `roles/config-drift-monitor` configures a nightly cron at 04:00 local on the control host (the bastion / smallest VPS) that runs `ansible-playbook --check --diff` against the production inventory for the paved-road playbooks (Grafana, Postgres, Caddy, Loki, Tempo, Prometheus). Output is captured to `/var/log/ansible-drift/<host>-<service>-<date>.log` and shipped to Loki via promtail.
- **Brittleness mitigation by design**:
 - Paved-road playbooks avoid `register`-then-conditional-`when:` flows where possible.
 - Where unavoidable, the register-only task carries `check_mode: false` so it executes under `--check` and provides real state for downstream `when:` evaluation.
 - The role README explicitly documents this constraint for future playbook authors.
- **Loki ingestion + Grafana alerting**:
 - Promtail labels: `host`, `service`, `playbook`.
 - Grafana log panel `config-drift-events.json` displays diffs in last 24h.
 - **P2 alert**: any non-empty diff on the Grafana playbook (auth-sensitive: signups, admin password)
 - **P3 alert**: any non-empty diff on other services
 - **P3 alert**: cron job has not succeeded in > 36h (the drift detector itself is down)
- **SOC2 evidence**: monthly Loki query export of all drift events archived to a SeaweedFS WORM bucket. Auditor request "show evidence you detect unauthorised config changes" → Loki + dashboard + ticket trail.
- **Re-evaluation triggers**:
 - A named B2B SaaS production engineering blog publishes a case study of cron+`--check --diff` working at scale → AgDR can be reclassified from forced-synthesis to boring-community-mature
 - Open-source mature competitor to Red Hat Insights Drift emerges on Ubuntu → re-evaluate adoption
 - Brittleness empirically dominates (false-positive rate > 10% over a quarter) → switch to fetch-and-local-diff (jwkenney's alternative) or accept gap
 - `--check --diff` fails on multiple paved-road playbooks despite mitigation → reconsider whether the pattern is salvageable
- **Migration path** if superseded: the cron job is one Ansible role; the Loki ingestion is promtail config; both removable in one playbook revert. Replacement candidates: fetch-and-local-diff, Wazuh FIM on `/etc/`, osquery scheduled queries.

## Baseline & Deviations

**Baseline:** [Ansible documentation — Check mode (`--check`) + diff mode (`--diff`)](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html) — **Accessed:** 2026-05-14
**Archived:** https://web.archive.org/web/20260514181941/https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Use case | Vendor docs frame `--check --diff` as a *development* / pre-deploy validation tool | Production *drift detection* via nightly cron | jwkenney 2024 explicitly calls this out as a use-case stretch; we accept it as forced-synthesis given absence of a boring named-org alternative |
| `register` interaction with `--check` | Vendor docs note `--check` may not execute registering tasks | `check_mode: false` annotation on register-only tasks; paved-road playbooks designed to avoid `register`-conditional flows | The known brittleness; navigated by design choice |
| Output handling | Vendor docs describe terminal `--diff` output for humans | Captured to Loki + Grafana alerts | Continuous evidence requires durable storage + alerting, not terminal scrollback |
| Cadence | Vendor docs do not prescribe one | Nightly | Balance between freshness and cron noise |
| Vendor's blessed production drift detection path | Red Hat AAP / Event-Driven Ansible / Insights | Rejected — RHEL-licensed, stack-constraint | Plain Ubuntu OVH, no Red Hat subscription, self-hosted posture |

## Artifacts

- This AgDR
- [scripts/fitness/check-ansible-drift.sh](../../scripts/fitness/check-ansible-drift.sh) — tier:2 fitness function script (to be created at execution time)
- [templates/observability/config-drift/](../../templates/observability/config-drift/) — Ansible role + cron + Loki promtail config (to be created at execution time)
- Companion AgDRs: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) R30 (repo-file SHA pin — different drift layer), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (Loki for ingestion), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana alerting), [AgDR-0179](AgDR-0179-host-cve-management-unattended-upgrades-needrestart-debsecan-vuls.md) (CVE management — orthogonal), [AgDR-0180](AgDR-0180-os-baseline-audit-lynis-aide.md) (AIDE FIM — overlapping but byte-level vs intent-level)
- [Ansible — Check mode + diff mode](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html)
- [jwkenney — Auditing configuration drift (2024)](https://jwkenney.github.io/auditing-configuration-drift/) — counter-example, explicitly rejects `--check --diff`
- [GitHub — systemli/ansible-drift](https://github.com/systemli/ansible-drift) — single small-org adopter, NGO scale, 19 stars
- [Red Hat — Agentless configuration drift detection and remediation (2023-11-15)](https://www.redhat.com/en/blog/agentless-configuration-drift-detection-and-remediation) — RHEL-blessed alternative, stack-constraint rejected
- [Spacelift — Ansible configuration drift management](https://spacelift.io/blog/ansible-configuration-drift-management) — vendor-biased reference (Spacelift sells competing platform)
