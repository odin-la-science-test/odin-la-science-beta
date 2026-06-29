---
id: AgDR-0125
timestamp: 2026-05-06T01:30:00Z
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
  - tool: loki
    locator: "LogQL via Grafana Explore — error-level log streams"
    inspect: "error-level log spikes or new recurring patterns"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/loki/loki.yml
    sha256: ca99cffb930ee8d680df4ddf08ae0d957b1b5f6aefbdbc1b786d48f984dbbb8a
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'grafana/loki' }
---

# Loki as the centralized logs aggregator and store

> In the context of a Grafana-stack observability paved-road needing logs aggregation, where Loki is the Grafana-native log store with low-cost label-based indexing, I decided Loki as the centralized logs aggregator, to achieve unified Grafana observability frontend and cost-effective storage, accepting Loki's label-cardinality trade-offs vs Elasticsearch.

## Context

- The infrastructure stack is self-hosted ([AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) and Grafana is already the canonical visualization + alerting layer ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
- **Application-level logging** is already covered: NestJS backend uses `nestjs-pino` + `pino-http` for structured JSON logging with redaction of sensitive headers (`authorization`, `cookie`, `password`) — OLS line 86. This AgDR is about **centralized aggregation, retention, and querying** of those logs (and host / container / edge / database logs), not about the logging library itself.
- **Sources to aggregate** in a paved-road project:
 - NestJS backend `stdout` (pino JSON lines) ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md))
 - Caddy edge access + error logs ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md))
 - Nginx static container logs ([AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md))
 - PostgreSQL logs ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md))
 - Docker container stdout / stderr (all services)
 - Host system journal (systemd) — auth, ssh, kernel
 - Forgejo Actions self-hosted runner logs ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)) — for CI audit trail when runners execute on the same host
- **OLS in production** does not centralize logs (no Loki / ELK / OpenSearch deployed) — currently relies on `docker logs <service>` per-container ad-hoc. This AgDR introduces centralized aggregation as a paved-road default; OLS can adopt later if desired, no breaking continuity since the app-level pino logging is already JSON-structured and compatible with any aggregator.
- 2026 ecosystem signals (cross-checked):
 - **Grafana Loki** = mature, CNCF Sandbox graduated to incubating in 2024, single binary in monolithic mode, label-based indexing (no full-text), LogQL syntax mirrors PromQL, native Grafana datasource and alerting integration, AGPL-3.0 since 2024.
 - **Grafana Alloy** (released 2024, GA in 2025) = unified collector for metrics + logs + traces, replaces Promtail (Loki collector) + Grafana Agent + parts of OpenTelemetry Collector. Promtail is in maintenance mode → Alloy is the recommended 2026 collector.
 - **Elastic Stack (ELK)** = mature full-text search, but Elastic License v2 / SSPL since 2021 (not OSI-approved), heavy operational footprint (Elasticsearch JVM tuning, Logstash, Filebeat, Kibana — 8-15 GB RAM realistic for the stack), separate Kibana UI breaks Grafana single-pane-of-glass.
 - **OpenSearch** (AWS fork of pre-license-change Elasticsearch, Apache 2.0) = same architectural footprint as ES, fixes the license but not the operational complexity.
 - **VictoriaLogs** = drop-in low-resource alternative to Loki, same author as VictoriaMetrics, ~5-10× less RAM/disk than Loki itself, growing community in 2026 — credible supersede target if Loki becomes a bottleneck.
 - **Quickwit** = Rust-based, S3-native, designed for cloud-scale log analytics — overkill for B2B SaaS single-VPS.
 - **SigNoz / OpenObserve / ClickStack** = ClickHouse-based all-in-one observability platforms — different scope, would replace Prometheus + Grafana + logs together; out of scope for an isolated logs decision.
- Datadog Logs / Loggly / Better Stack / Papertrail are SaaS — eliminated by self-hosted posture.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Grafana Loki** (with Alloy collector) | Native Grafana stack continuity (datasource, alerting, dashboards in one UI); LogQL ≈ PromQL fluency; label-based indexing → 5-10× less disk than ELK; single binary monolithic mode; AGPL-3.0 already accepted ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)); cross-source alerting on metrics + logs in same engine; Alloy is the unified 2026 collector for metrics + logs + traces (future-proofs trace ingestion if Tempo added later) | No native full-text search — filter by labels then pattern-match (`|=`, `|~`) on log content; insufficient for advanced SIEM / threat hunting; smaller community than ELK |
| **Elastic Stack (ELK)** | Mature full-text search; powerful Lucene query DSL; Kibana battle-tested; rich SIEM features in commercial tier | Elastic License v2 / SSPL since 2021 = **not OSI** (managed-service restriction); heavy resource footprint (8-15 GB RAM for the stack at modest scale); JVM tuning / shard sizing / ILM = real SRE workload for B2B SaaS; Kibana = separate UI breaks single-pane-of-glass; disk footprint 5-10× Loki at equivalent volume |
| **OpenSearch** | Apache 2.0 (fixes the ELK license drama); fork of pre-2021 Elasticsearch; AWS-backed | Same architectural footprint and operational complexity as ELK; same separate-UI context-switching problem; community more fragmented than ES; same disk footprint problem |
| **VictoriaLogs** | Drop-in low-resource alternative to Loki (~5-10× less RAM/disk than Loki); single binary; LogsQL inspired by LogQL; same author as VictoriaMetrics | Younger project (2023 launch, GA 2024); smaller community than Loki; less Grafana-native (no first-class alerting integration as of 2026); less AI-agent training data |
| Quickwit | Rust-based, S3-native, designed for cloud-scale | Overkill for B2B SaaS / single VPS; requires object storage (S3 or compatible) which adds infra; smaller community |
| SigNoz / OpenObserve / ClickStack | All-in-one observability (metrics + logs + traces, ClickHouse-backed) | Replaces the entire stack including Prometheus + Grafana — different scope, larger blast radius, would force re-deciding [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) and [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) |
| Datadog Logs / Better Stack / Loggly | Managed, batteries-included | SaaS / vendor lock-in / payant — clash with self-hosted posture |
| `docker logs` ad-hoc only (status quo OLS) | Zero infra | No retention beyond container restart; no cross-service correlation; no querying; not RGPD / SOC2 audit-grade |

## Decision

Chosen: **Grafana Loki with Grafana Alloy as the collector**, because (1) **native Grafana stack continuity** — Loki is a first-class Grafana datasource, dashboards and alerting unify metrics ([AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) and logs in a single UI with cross-source alerting in the same engine ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)), eliminating context switching; (2) **LogQL syntax mirrors PromQL** — fluency already acquired via Prometheus, knowledge transfers, AI-agent training data is the largest of any logs aggregator that fits a Grafana stack; (3) **label-based indexing yields 5-10× lower disk footprint** than ELK / OpenSearch full-text inverted indexes — matters for 30-90 day retention budgets on a single VPS even with 46 GB RAM available, since disk is the binding constraint over time; (4) **single binary monolithic mode** fits the Docker Compose posture without operational complexity (no Elasticsearch JVM tuning, no shard sizing, no ILM); (5) **Grafana Alloy is the unified 2026 collector** — replaces Promtail (now in maintenance mode), unifies metrics + logs + traces ingestion, future-proofs the stack if Tempo is added later for traces; (6) **AGPL-3.0 license is already accepted** in [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md), no incremental license review needed; (7) **ELK / OpenSearch eliminated** by license non-OSI (ELK), separate Kibana UI breaking single-pane-of-glass, disk footprint, and operational complexity disproportionate to B2B SaaS / single-VPS reality — re-evaluation possible if SIEM / threat-hunting becomes a requirement; (8) **VictoriaLogs documented as supersede target** if Loki itself becomes a resource bottleneck, mirroring the Prometheus → VictoriaMetrics pattern in [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md); (9) **trade-off accepted**: no native full-text search — sufficient for debug / audit / compliance evidence (RGPD operational logs, SOC2 audit trail), insufficient for SIEM threat hunting, which is out of scope for the paved-road default.

This AgDR fixes the **centralized logs aggregator and store** and the **collector** (Grafana Alloy). Detailed configuration (scrape jobs, label schema, retention policy, chunk size, ingester / querier / compactor tuning, alerting rules, Grafana datasource provisioning, Alloy `config.alloy` river config, log shipping from Caddy / Nginx / Postgres / Docker / journald) follows the **official Grafana Loki and Grafana Alloy documentation** at implementation time.

## Consequences

- All paved-road projects use **Grafana Loki** (current stable major) as the canonical centralized logs aggregator and store, and **Grafana Alloy** (current stable major) as the canonical collector.
- **Loki deployment**: single-binary monolithic mode by default (Docker image `grafana/loki`), filesystem storage on a dedicated volume, no S3 backend by default (supersede candidate if scaling out: object-storage backend + microservices mode).
- **Default sources to ship** (mirror of the typical paved-road Compose project, opt-in per project depending on what's deployed):
 - NestJS backend `stdout` (pino JSON lines) ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md)) — Alloy `loki.source.docker` parses JSON, extracts level / requestId / userId labels
 - Caddy edge access + error logs ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) — JSON output mode in Caddy config
 - Nginx static container logs ([AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md))
 - PostgreSQL logs ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md)) — `log_statement`, `log_min_duration_statement` per project
 - All other Docker container stdout / stderr via `loki.source.docker`
 - Host journald via `loki.source.journal` (auth, ssh, kernel, systemd units)
 - Grafana itself, Prometheus itself (self-monitoring of the observability stack)
- **Default retention** = 30 days (paved-road baseline; tune per project depending on legal requirements — RGPD typically 6-12 months for security audit logs, SOC2 typically 12 months minimum). Long-term retention >90 days is candidate for the paved-road S3-compatible object storage backend ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) instead of local filesystem.
- **Label schema discipline** is mandatory: keep cardinality low (service, environment, container, level) — never use `userId` / `requestId` / `email` as labels (high cardinality kills Loki performance). High-cardinality fields go in the log line content, queried via `|=` / `|~`.
- **Sensitive data redaction** is enforced **at the producer** (pino redaction config in NestJS, line 86 pattern), never relied upon at ingestion — Loki ingests raw lines.
- **Loki HTTP API gated** — never publicly exposed; reverse-proxied behind Caddy edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)) with auth, or bound to internal Docker network only and accessed exclusively via Grafana datasource.
- **Alerting on logs** uses Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)) with Loki as datasource — common rules (error log rate spike, "FATAL" / "panic" pattern detection, auth failure burst) live in the paved-road template repo and import per project.
- **Detailed configuration** follows the **official Grafana Loki + Grafana Alloy documentation** at implementation time.
- **Re-evaluation triggers** for moving to VictoriaLogs (or another aggregator):
 - Loki RAM or disk usage on a paved-road VPS becomes a measurable bottleneck after label-cardinality optimization
 - VictoriaLogs adds first-class Grafana alerting integration parity with Loki
 - A paved-road project requires native full-text SIEM-grade search (then ELK / OpenSearch / Quickwit re-evaluated, possibly side-by-side rather than replacing)
- **Migration path** if superseded: Loki chunks export to plain text or JSON via `logcli`; pino JSON producers are aggregator-agnostic (any backend ingests JSON lines), so the producer layer is portable with zero changes.

## Baseline & Deviations

**Baseline:** [Grafana Loki documentation](https://grafana.com/docs/loki/latest/) + [Grafana Alloy documentation](https://grafana.com/docs/alloy/latest/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260428043053/https://grafana.com/docs/loki/latest/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Deployment mode | Loki docs present monolithic, simple-scalable, and microservices modes as equal | Single-binary monolithic mode by default | Fits Docker Compose paved-road posture; microservices mode reserved for future supersede via S3 + horizontal scale |
| Collector | Loki docs still cover Promtail as canonical collector | Grafana Alloy (Promtail in maintenance per Grafana 2024 announcement) | Unifies metrics + logs + traces ingestion; future-proofs Tempo addition |
| Storage backend | Loki docs cover filesystem, object storage (S3/GCS/Azure), and BoltDB-shipper as options | Filesystem on dedicated volume by default; SeaweedFS S3 only for retention >90d | Local FS simpler at our scale; SeaweedFS migration is gated on per-version validation against issue #7630 (chunk-404 class) |
| Retention | Loki docs default retention disabled (infinite, compactor opt-in) | 30 days baseline; tune up to 12 months for SOC2 security-audit logs | Vendor leaves retention to operator; we pin a paved-road default aligned with compliance trajectory |
| Label cardinality | Loki best-practices warn against high-cardinality labels but enforce only via documentation | Explicit ban on `userId` / `requestId` / `email` as labels; query via `\|=` / `\|~` | Hard rule rather than soft guidance — high-cardinality labels are the #1 Loki failure mode |
| Endpoint exposure | Loki docs note auth is "out of scope" for Loki itself (relies on reverse proxy) | Reverse-proxied behind Caddy with auth, or bound to internal Docker network only | SOC2 trajectory requires authenticated access; vendor explicitly defers to reverse proxy |

## Artifacts

- This AgDR
- Grafana Loki official site: <https://grafana.com/oss/loki/>
- Grafana Loki docs: <https://grafana.com/docs/loki/latest/>
- Grafana Alloy docs: <https://grafana.com/docs/alloy/latest/>
- VictoriaLogs (supersede target): <https://docs.victoriametrics.com/victorialogs/>
- OLS reference: OLS line 86 (nestjs-pino structured JSON logging — the producer side already in place; this AgDR adds aggregation on top)
- Companion decisions: [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (metrics), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (visualization + alerting)
- 2026 comparative sources:
 - <https://grafana.com/blog/2024/04/09/grafana-alloy-opentelemetry-collector-with-prometheus-pipelines/>
 - <https://signoz.io/blog/>
 - <https://betterstack.com/community/>
 - <https://docs.victoriametrics.com/victorialogs/faq/#how-does-victorialogs-compare-to-grafana-loki>
