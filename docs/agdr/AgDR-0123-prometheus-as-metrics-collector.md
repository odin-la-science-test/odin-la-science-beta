---
id: AgDR-0123
timestamp: 2026-05-06T01:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/prometheus/prometheus.yml
    sha256: a6a6a97af175b644a098eb869c4edb64aa65461aa32963378d6abfdf4b7d31ba
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'prom/prometheus' }
---

# Prometheus as the metrics collector and time-series store

> In the context of a self-hosted observability stack on OVH VPS, I decided Prometheus as the metrics collector and time-series store, to achieve OSS de-facto observability standard + native Grafana integration, accepting Prometheus's pull-based model.

## Context

- The infrastructure stack is self-hosted ([AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md), [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) — a metrics tool is needed to surface CPU, RAM, disk, network, container, database, and application-level signals for SLA management, RGPD operational evidence, and SOC2 trajectory.
- **OLS in production**: Prometheus `prom/prometheus:v3.3.1`, scrape interval 30s, retention 30d / 20GB, jobs scraping node-exporter, cadvisor, postgres-exporter, redis-exporter, MinIO Prometheus endpoint, NestJS backend `/metrics` (Basic auth), Caddy native metrics. Alerts in `monitoring/alerts/{backup,infra}.yml`. lines 174-178.
- 2026 ecosystem signals (cross-checked):
 - **Prometheus** = CNCF Graduated project, the de-facto standard for cloud-native metrics, every exporter / sidecar / SDK in the cloud-native landscape speaks the Prometheus exposition format.
 - **VictoriaMetrics** is a credible drop-in replacement: 70-80% less RAM / disk, single binary, supports Prometheus / InfluxDB / Graphite ingest protocols, MetricsQL extends PromQL. **Best-in-class for "10-50 engineers wanting lowest operational burden"** per independent reviews.
 - **Grafana Mimir** = horizontally scalable, multi-tenant, but **multi-component complex architecture** described as "immense operational burden" for self-hosted teams without dedicated SRE — overkill for B2B SaaS / single VPS.
 - **InfluxDB** = purpose-built time-series, but ecosystem is separate (uses Chronograf/Telegraf instead of Prometheus exporters) — would force re-deciding the entire monitoring chain.
- Datadog, New Relic, Honeycomb, Grafana Cloud are SaaS-only (or self-host requires enterprise tier) — eliminated by the self-hosted posture.
- Alerting is **out of scope** for this AgDR — see [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana with native Grafana Alerting replaces a separate Alertmanager).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Prometheus** | CNCF Graduated, de-facto standard for cloud-native metrics; massive exporter ecosystem (node, cadvisor, postgres, redis, etc.); single binary; OLS continuity; biggest AI-agent training data; PromQL is the lingua franca of cloud monitoring | Higher RAM/disk than VictoriaMetrics (~3-5× on equivalent workload); no built-in long-term storage past ~30 days without Thanos/Mimir/VictoriaMetrics |
| **VictoriaMetrics** | Drop-in replacement (PromQL-compatible via MetricsQL extension); 70-80% less RAM and disk; single binary; supports Prometheus / InfluxDB / Graphite ingest; better for small VPS resource constraints | Smaller community than Prometheus; MetricsQL extensions may create some lock-in; less AI-agent training data; not what OLS uses (continuity break) |
| Grafana Mimir | Horizontal scale, multi-tenant, long-term retention via object storage | Multi-component complex architecture; "immense operational burden" for self-hosted teams without dedicated SRE; overkill for B2B SaaS / single VPS |
| InfluxDB | Purpose-built time-series, efficient | Separate ecosystem (Chronograf, Telegraf) — would require re-deciding the entire monitoring chain; lower 2026 momentum vs Prometheus |
| SigNoz | All-in-one observability platform (metrics + logs + traces) | Replaces the entire stack including Grafana — different debate, larger blast radius |
| Datadog / New Relic / Honeycomb / Grafana Cloud | Managed, batteries-included | SaaS / vendor lock-in / payant — clash with self-hosted posture per [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) and following |
| Custom (push gateway, raw script + sqlite, etc.) | Full control | Reinvents 10 years of Prometheus ecosystem — net loss |

## Decision

Chosen: **Prometheus**, because (1) **OLS continuity is direct** — the same `prom/prometheus` image, exporter set, scrape config, and retention policy are validated in production with the full monitoring chain (node-exporter + cadvisor + postgres-exporter + redis-exporter + MinIO + Caddy + backend `/metrics`); (2) **CNCF Graduated + de-facto standard for cloud-native metrics** = every relevant tool exposes Prometheus-format metrics natively, the exporter ecosystem covers everything we need without writing custom collectors; (3) **PromQL is the lingua franca** of cloud monitoring — knowledge transfers across teams, jobs, and tools, and AI-agent training data is the largest of any metrics platform; (4) **single binary self-hosted** fits our Docker Compose posture without operational complexity; (5) **VictoriaMetrics is a credible alternative** but its 70-80% RAM advantage matters only when we are actually constrained — until then, Prometheus's ecosystem and continuity advantages dominate; documented as the supersede target if a paved-road project hits real Prometheus resource issues on small VPS; (6) **Mimir / InfluxDB / SigNoz / SaaS options are eliminated** by our self-hosted B2B SaaS profile (Mimir = too complex, InfluxDB = ecosystem split, SigNoz = different scope, SaaS = vendor lock-in).

This AgDR fixes the **metrics collector and time-series store**. Detailed configuration (scrape intervals, retention size/time, exporter selection per service, Prometheus federation if needed, alerting rule files, recording rules, basic auth on `/metrics` endpoints) follows the **official Prometheus documentation** at implementation time and the OLS conventions as starting point.

## Consequences

- All paved-road projects use **Prometheus** as the canonical metrics collector and time-series store (`prom/prometheus` Docker image, current stable major version).
- **Default exporter set** (mirror of OLS pattern, opt-in per project depending on what's deployed):
 - **node-exporter** — host-level metrics (CPU, RAM, disk, network)
 - **cadvisor** — container-level metrics
 - **postgres-exporter** — PostgreSQL metrics ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md))
 - **redis-exporter** — Valkey metrics (Redis-protocol-compatible, per [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md); when Valkey is deployed)
 - **S3-compatible object storage Prometheus endpoint** — if the paved-road object storage layer ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) is deployed (most projects ship it for backups + uploads)
 - **Backend `/metrics`** — NestJS exposes Prometheus metrics via `prom-client` or NestJS-Prometheus module, behind Basic auth in prod ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md))
 - **Caddy native metrics** — exposed by Caddy edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md))
- **Default scrape interval** = 30s (OLS convention, balances granularity and storage cost).
- **Default retention** = 30 days / 20 GB (OLS convention; tune per project depending on disk budget). Long-term retention beyond 30 days is **out of scope by default** — supersede toward VictoriaMetrics or remote-write to a managed long-term store if a project needs it.
- **`/metrics` endpoints are gated** — Basic auth or network ACL, never publicly scrapable (OLS pattern).
- **Detailed configuration** (scrape config, alerting rules, recording rules, federation, remote-write) follows the **official Prometheus documentation** at implementation time.
- **Alerting** is handled by **Grafana Alerting**, decided in [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) — no separate Alertmanager service deployed by default (mention OLS uses Alertmanager but the paved road consolidates on Grafana Alerting for B2B SaaS simplicity).
- **Re-evaluation triggers** for moving to VictoriaMetrics (or another time-series store):
 - Prometheus RAM / disk usage on a paved-road VPS becomes a measurable resource bottleneck
 - A project needs long-term retention (>30-90 days) without operating a separate Thanos / Mimir cluster
 - VictoriaMetrics community matures further and the AI-agent training data gap closes
- **Migration path** if superseded: VictoriaMetrics is drop-in replacement (same scrape config, same exporters, MetricsQL extends PromQL) — bounded migration, days not weeks.

## Baseline & Deviations

**Baseline:** [Prometheus documentation](https://prometheus.io/docs/introduction/overview/) + [Prometheus configuration reference](https://prometheus.io/docs/prometheus/latest/configuration/configuration/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260507065225/https://prometheus.io/docs/introduction/overview/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Scrape interval | Vendor default `scrape_interval: 1m` (Configuration §global) | 30s | OLS-validated balance between cardinality cost and incident-detection latency; tighter than upstream default |
| Storage retention | Vendor default `--storage.tsdb.retention.time=15d` | 30 days / 20 GB | Aligns with paved-road log retention; vendor `15d` too short for weekly-cadence postmortems |
| `/metrics` exposure | Prometheus docs treat `/metrics` as scrape-only with no explicit auth recommendation | Basic auth or network ACL on all `/metrics` endpoints | Vendor leaves it operator-defined; SOC2 trajectory requires authenticated access on telemetry surfaces |
| Alerting stack | Prometheus docs canonical alerting path = Alertmanager | Grafana Alerting natively replaces Alertmanager ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)) | Single stateful component for alerting across metrics+logs+traces; vendor pattern keeps Alertmanager separate |
| Long-term storage | Vendor docs suggest Thanos/Mimir/remote-write for >retention horizon | Out of scope by default; documented supersede toward VictoriaMetrics | Paved-road simplification — most projects do not need >30d retention |

## Artifacts

- This AgDR
- Prometheus official site: <https://prometheus.io>
- Prometheus exporters list: <https://prometheus.io/docs/instrumenting/exporters/>
- VictoriaMetrics (supersede target): <https://victoriametrics.com>
- OLS reference: OLS (lines 174-178 — Prometheus 3.3.1, scrape config, exporter set)
- Companion decision: [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (visualization + alerting)
- 2026 comparative sources:
 - <https://www.pkgpulse.com/blog/prometheus-vs-victoriametrics-vs-grafana-mimir-metrics-2026>
 - <https://signoz.io/comparisons/prometheus-alternatives/>
 - <https://clickhouse.com/resources/engineering/top-infrastructure-monitoring-tools-comparison>
