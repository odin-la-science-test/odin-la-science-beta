---
id: AgDR-0124
timestamp: 2026-05-06T01:05:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: AGPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface:
  - tool: grafana
    locator: "Grafana — Alerting (firing rules) plus service dashboards (single pane over Prometheus metrics and Tempo traces)"
    inspect: "firing alerts; golden signals (latency, traffic, errors, saturation) out of band"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/grafana/provisioning/datasources/datasources.yml
    sha256: 74b777de9de11e0a27260b27a86f33a9023d3b6f42c4d865b35f0ccfe3d7c25d
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'grafana/grafana' }
---

# Grafana as the dashboarding and alerting UI

> In the context of a Prometheus-based observability stack needing dashboards and alerting UI, where Grafana is de-facto observability frontend with Prometheus + Loki + Tempo data sources, I decided Grafana as the dashboarding and alerting UI, to achieve unified OSS observability frontend, accepting Grafana's resource footprint and learning curve.

## Context

- Prometheus is the metrics collector ([AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) — a visualization layer is required to make the time-series queryable as dashboards and to route alerts when thresholds are breached.
- **Two distinct alert categories** must be considered, and they are NOT redundant:
 - **Repo / CI alerts** (CI workflow failed, Renovate security PRs, Semgrep CE findings, PR reviews) — already covered by **Forgejo Notifications** natively (email + web), no additional tooling needed.
 - **Infrastructure runtime alerts** (CPU > 90%, RAM saturation, Postgres pool exhausted, error rate spike, 5xx > 1%, healthcheck failed, disk usage > 85%, container restart loops) — **NOT** covered by GitHub; requires an alerting backend that consumes Prometheus metrics and routes notifications.
- **OLS in production**: Grafana `12.4.2` self-hosted with provisioned dashboards, signups disabled, paired with Alertmanager `prom/alertmanager:v0.28.1` for alert routing. SonarQube and Lighthouse CI also surface in Grafana indirectly via their own UIs / CI workflows. lines 176-179.
- **Grafana Alerting** (built into Grafana since v8 in 2021, mature in v12 in 2026) provides a unified alerting model across **all data sources** (Prometheus + Loki + Tempo + InfluxDB + others), with routing to Slack / email / PagerDuty / Opsgenie / generic webhooks. It functionally replaces a separate Alertmanager service for B2B SaaS deployments and removes one stateful component from the topology.
- 2026 alternatives:
 - **Perses** (CNCF Sandbox) is a direct open-source dashboard alternative for Prometheus visualization, but is a young project — not yet a credible Grafana replacement at production scale.
 - **SigNoz** is an all-in-one observability platform (metrics + logs + traces UI) backed by ClickHouse — different scope, larger architectural blast radius, would replace much more than just Grafana.
 - **Apache Superset** is a BI tool, not a monitoring dashboarding tool — wrong category.
 - **Datadog / New Relic / Grafana Cloud** are SaaS — eliminated by self-hosted posture.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Grafana** (with Grafana Alerting) | De-facto standard for time-series visualization; multi-source (Prometheus + Loki + Tempo + InfluxDB + more); native alerting since v8 = no separate Alertmanager needed for B2B SaaS; OLS continuity; massive plugin and dashboard library; biggest AI-agent training data | AGPL-3.0 since 2022 (OSI-approved, compatible with internal use; not a concern for self-hosting an internal monitoring tool); some advanced features (enterprise reports, RBAC) require Grafana Enterprise |
| Grafana + separate Alertmanager (OLS pattern) | Mature dedicated alerting service (Alertmanager); same routing capabilities | One additional stateful Compose service to operate; routing config in two places (Prometheus rules + Alertmanager) instead of one (Grafana UI) — heavier for B2B SaaS |
| Perses (CNCF Sandbox) | OSS, designed as a Grafana alternative, focused on Prometheus | Young project, small community, ecosystem gap, no real dashboard library yet |
| SigNoz | All-in-one observability platform (metrics + logs + traces) | Replaces the entire stack including Prometheus and Grafana — different scope, would require revisiting [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) |
| Apache Superset | BI tool, OSS | Not a monitoring tool — wrong category for runtime infrastructure alerts |
| Datadog / New Relic / Grafana Cloud | Managed, batteries-included | SaaS / vendor lock-in / payant — clash with self-hosted posture |

## Decision

Chosen: **Grafana with native Grafana Alerting**, because (1) **Grafana is the de-facto standard for time-series visualization** and has no credible self-hosted alternative at production maturity in 2026 (Perses too young, SigNoz different scope); (2) **OLS continuity** validates the platform with provisioned dashboards and signups-disabled hardening; (3) **Grafana Alerting natively replaces a separate Alertmanager service** — one less stateful Compose component to operate, alert routing UI in the same place as dashboards (less context switching for B2B SaaS), multi-source alerting (when we eventually add Loki for logs or Tempo for traces, the same alerting engine works); (4) **AI-agent training data is the largest of any dashboarding tool** — accelerates iteration on dashboard creation and alert rule writing; (5) **AGPL-3.0 license is fine for our use case** — internal monitoring tool, no redistribution as a competing service, no copyleft concerns; (6) **the Forgejo Notifications + Grafana Alerting combo covers the two distinct alert categories** without overlap or gap (repo/CI events → Forgejo, infra runtime → Grafana Alerting → Slack/email).

This AgDR fixes the **dashboarding and alerting UI**. Detailed configuration (datasource provisioning, dashboard provisioning, signups disabled, contact points / notification channels, alert rule files, role-based access if needed, plugin selection) follows the **official Grafana documentation** at implementation time.

## Consequences

- All paved-road projects use **Grafana** (current stable major) as the dashboarding UI, with **datasource = Prometheus** ([AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) by default.
- **Grafana Alerting is enabled** as the alerting backend; **no separate Alertmanager service** is deployed by default. (OLS pattern of running Alertmanager is valid but not the paved-road default; future OLS migration possible if desired.)
- **Repo / CI alerts** continue to use **Forgejo Notifications** (workflow failed, Renovate security PRs, Semgrep CE findings) — no overlap with Grafana Alerting which handles infrastructure runtime alerts only.
- **Hardening defaults** (mirror OLS):
 - `signups disabled` (`GF_USERS_ALLOW_SIGN_UP=false`)
 - Admin password via Ansible Vault / OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))
 - Reverse-proxied behind Caddy edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) on a dedicated subdomain (e.g. `grafana.<domain>`)
- **Dashboards provisioned in code** (`provisioning/dashboards/*.json`), not created by hand in the UI — versioned in Git, reproducible across environments.
- **Datasources provisioned in code** (`provisioning/datasources/*.yaml`), Prometheus URL injected via env var.
- **Alert routing** to Slack / email / Pushover / generic webhook (per project), declared in code via Grafana provisioning files when possible. Common alert rules (CPU > 90% sustained, disk > 85%, healthcheck failed > 3 consecutive, error rate > 1% over 5 min) live in the paved-road template repo and are imported per project.
- **Detailed configuration** follows the **official Grafana documentation** at implementation time.
- **Re-evaluation triggers** for adding back Alertmanager or moving to another dashboarding tool:
 - A paved-road project needs multi-tenant alert routing or advanced silence/inhibit semantics that Grafana Alerting does not provide
 - Perses or another OSS Grafana alternative reaches credible production maturity with named adopters comparable to Grafana
 - A scaling requirement (HA dashboards, sharded data sources) emerges that Grafana cannot serve
- **Migration path** if superseded: dashboards exported as JSON are portable to most tools; alert rules are more vendor-specific but the underlying Prometheus alerting rules can be lifted directly to a new alerting backend.

### AgDR fitness coverage dashboard

Per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) Architectural Fitness Functions umbrella, Grafana hosts the **AgDR fitness coverage dashboard** — visibility into how many AgDR-documented decisions are mechanically verified vs unverified vs failing in CI.

**Provisioning**: `deploy/grafana/dashboards/agdr-fitness-coverage.json` (committed to repo, provisioned via Grafana file provider).

**Panels**:

| Panel | Metric | Source |
|---|---|---|
| **Total AgDRs by tier** | count grouped by `tier` (1/2/3/4 + unclassified) | `pnpm fitness:report` JSON output → Prometheus pushgateway OR static text panel |
| **Tier-1+2 verifier coverage %** | `(AgDRs tier 1+2 with verification: field) / (total AgDRs tier 1+2)` | Conformance hook R20 report aggregated nightly |
| **Tier-1+2 fitness function pass rate** | `passing verifiers / total verifiers run` last 24h | CI run results pushed to Prometheus per-job counter |
| **Tier-1+2 verifiers failing in main** | list of AgDR IDs with currently-red fitness function on `main` branch | CI failure events |
| **Recent fitness regressions** | timeline of verifiers that flipped pass→fail in last 7d | CI run history |
| **AgDRs without `tier:` classification** | count + list of AgDR IDs (helps incremental migration) | Conformance hook R20 nightly scan |

**Metrics emission**: a CI step (per AgDR-0107 Forgejo Actions) runs `pnpm fitness:check` (defined per AgDR-0156 §4), parses results, and pushes to Prometheus `pushgateway`:

```
agdr_fitness_total{tier="1"} 12
agdr_fitness_total{tier="2"} 28
agdr_fitness_total{tier="3"} 45
agdr_fitness_total{tier="4"} 8
agdr_fitness_unclassified 44
agdr_fitness_passing{tier="1"} 11
agdr_fitness_passing{tier="2"} 26
agdr_fitness_failing{agdr="0019",verifier="check-tsconfig-strict"} 1
```

**Alerts** (per Grafana Alerting):
- **P3 alert** (per AgDR-0122 alerting tier): if any Tier-1+2 fitness function is failing on `main` for >24h
- **P3 alert**: if "AgDRs without tier classification" count rises (regression — new AgDRs missing the field)

**Why this matters**:

- **Evolutionary architecture health metric** — visible at corpus level whether decisions hold or drift
- **SOC 2 / ISO 27001 audit evidence** — auditor asks "show me you verify your architecture decisions" → here is the dashboard with timestamped pass-rates
- **DORA Change Failure Rate complement** (per AgDR-0130) — fitness function failures are an early signal before deploys reach prod

`tier: 2` fitness function for self (the dashboard reads from CI-emitted metrics that ARE the verifiers).

Cross-references: AgDR-0123 (Prometheus), AgDR-0122 (alerting tiers), AgDR-0130 (DORA metrics complement), AgDR-0156 (fitness functions umbrella).

## Baseline & Deviations

**Baseline:** [Grafana documentation](https://grafana.com/docs/grafana/latest/) + [Grafana provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/) + [Grafana Alerting](https://grafana.com/docs/grafana/latest/alerting/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515100054/https://grafana.com/docs/grafana/latest/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| User signups | Vendor default `GF_USERS_ALLOW_SIGN_UP=true` (open self-service signups) | `GF_USERS_ALLOW_SIGN_UP=false` (signups disabled) | Internal monitoring tool — never accept anonymous user creation; eliminates account-stuffing attack surface |
| Admin password | Vendor default `admin` / `admin` first-boot password | Admin password sourced from Ansible Vault / OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) at provisioning | Default credentials forbidden on a SOC2 trajectory |
| Dashboard authoring | Vendor docs allow both UI-authored and provisioned (file-provider) dashboards | Dashboards provisioned in code (`provisioning/dashboards/*.json`); UI authoring discouraged | Reproducibility + versioning + drift-free across environments |
| Alerting backend | Vendor docs treat external Alertmanager and built-in Grafana Alerting as equal options | Grafana Alerting (no separate Alertmanager) | Single multi-source alerting engine across Prometheus + Loki + Tempo; one less stateful Compose service |
| Edge exposure | Vendor docs note `[server] root_url` / reverse proxy as optional | Reverse-proxied behind Caddy on dedicated subdomain ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)); never directly exposed | Centralizes TLS termination and edge auth across paved-road services |

## Artifacts

- This AgDR
- Grafana official site: <https://grafana.com>
- Grafana Alerting docs: <https://grafana.com/docs/grafana/latest/alerting/>
- Grafana provisioning docs: <https://grafana.com/docs/grafana/latest/administration/provisioning/>
- Perses (alternative considered): <https://perses.dev>
- OLS reference: OLS (lines 176-179 — Grafana 12.4.2, Alertmanager 0.28.1, signups disabled, provisioned dashboards)
- Companion decision: [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (metrics collector)
- 2026 comparative sources:
 - <https://signoz.io/blog/grafana-alternatives/>
 - <https://www.dash0.com/comparisons/best-grafana-alternatives-2025>
 - <https://openobserve.ai/blog/top-10-grafana-alternatives/>
