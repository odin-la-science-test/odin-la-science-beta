---
id: AgDR-0127
timestamp: 2026-05-06T15:00:00Z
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
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/tempo/tempo.yml
    sha256: cb372afa060ea93efd8d392b996fcf5d529ce37e7333693ba3fed9e2b461164c
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'grafana/tempo' }
---

# Grafana Tempo as the distributed tracing backend

> In the context of a Grafana + Prometheus + Loki observability stack also needing distributed tracing, where Grafana Tempo is the Grafana-native tracing backend with OTLP ingest and Grafana frontend integration, I decided Tempo as the tracing backend, to achieve unified Grafana observability across metrics/logs/traces, accepting Tempo's storage volume vs alternatives like Jaeger.

## Context

- **Distributed tracing complements existing observability stack**: when a request crosses NestJS → Prisma → PostgreSQL → external API (Stripe etc.), tracing reconstructs the per-request causal chain with timing per hop. Logs ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) say *which* services emitted lines, metrics ([AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)) say *aggregate* latency/error rates, traces say *the specific request's hop-by-hop chain*.
- **Glyph 2024 boundary-token reasoning rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [Glyph 2024](https://blog.glyph.im/2024/07/against-innovation-tokens.html)):
 - We have already committed to the **Grafana stack ecosystem boundary** by picking Grafana ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)) + Loki + Alloy ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md))
 - **Within that boundary**, Tempo is the boring/incumbent tracing pick — same vendor, same operational model, same Alloy collector, same Grafana datasource patterns
 - Picking Jaeger v2 would add a second observability ecosystem (CNCF/Jaeger-community) on top of the Grafana ecosystem — that's spending a second token, not staying within the boundary already committed to
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **Tempo (within our Grafana ecosystem) = boring**: Tempo released 2020, ~6 years stable, used in production by Grafana Cloud (multi-tenant SaaS at scale), part of LGTM stack (Loki/Grafana/Tempo/Mimir), within-ecosystem incumbent for us
 - **Jaeger v2 = effectively modern challenger** for our context: v2 released Nov 2024 (~18 months old) is a substantial OpenTelemetry Collector rewrite, v1 reaches deprecation January 2026; Red Hat OpenShift's managed observability product **migrated away from Jaeger to Tempo end of 2025** (the largest enterprise Jaeger user moving off the codebase is a strong negative signal)
- **Tempo architecture in 2026**:
 - **Single-binary mode** (`-target=all`) deploys all components in one container — operationally as simple as Jaeger v2's all-in-one
 - **OTLP-native ingestion** (OTLP gRPC + HTTP) via Alloy ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) — Alloy already deployed for Loki, ships first-class `otelcol.exporter.otlp` block targeting Tempo
 - **S3-compatible object storage backend** — natively writes to S3/MinIO/SeaweedFS bucket (we already run SeaweedFS per [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)); much cheaper at scale than Cassandra/Elasticsearch (Jaeger's typical backends)
 - **TraceQL** = trace query language, integrates with Loki's LogQL via shared structural metadata (`trace_id`, `span_id`) — single Grafana UI for metrics → logs → traces drill-down
 - **No separate UI** — fully consumed via Grafana datasource (vs Jaeger which has both Grafana datasource and a separate Jaeger UI)
- **AI tooling alignment**: Claude/v0/ChatGPT now output Tempo configs at parity with Jaeger for self-hosted Grafana stacks; AI agents developing the paved road already know our Loki+Alloy configs so Tempo configs share patterns (Brethorst 2025).
- 2026 ecosystem signals (cross-checked):
 - **Tempo** is stable, part of LGTM stack, used by Grafana Cloud at multi-tenant SaaS scale
 - **Alloy** ships first-class Tempo exporter (already deployed for Loki — zero new collector to operate)
 - **Red Hat OpenShift Distributed Tracing Platform 3.x** moved from Jaeger to Tempo as primary backend (end 2025)
 - **SeaweedFS** as Tempo backend is documented and works (S3 API parity)
- **OLS reference**: OLS does not yet have distributed tracing deployed (relies on Prometheus latency histograms only) — paved road introduces Tempo as canonical pattern.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Grafana Tempo** | Within-Grafana-ecosystem boring (Glyph boundary token correctly applied — same vendor as Loki/Grafana/Alloy); single-binary mode; OTLP-native via already-deployed Alloy; S3-compatible storage on already-deployed SeaweedFS; TraceQL ↔ LogQL deep integration (single Grafana UI for metrics+logs+traces drill-down); no separate UI; Red Hat OpenShift adopted Tempo end 2025 (strong production validation); AGPL-3.0 OSI matching Loki/Grafana | Smaller raw GitHub stars than Jaeger; not CNCF Graduated (Grafana Labs governance); fewer raw StackOverflow answers than Jaeger historically (closing fast in 2025-2026) |
| Jaeger v2 | CNCF Graduated since Oct 2019 (decade+ stamp on the project name); larger raw GitHub stars; more StackOverflow answers historically | **Out-of-Grafana-ecosystem token spend** (would add 2nd observability ecosystem on top of Grafana stack — Glyph boundary violation); **Jaeger v2 (Nov 2024) is itself a substantial rewrite** on OpenTelemetry Collector → ~18 months old as recommended path = not boring in McKinley sense for v2 specifically; v1 deprecates Jan 2026; Red Hat OpenShift **migrated AWAY from Jaeger to Tempo end of 2025**; storage backends (Cassandra/Elasticsearch) are heavyweight new infra vs reusing SeaweedFS; separate Jaeger UI alongside Grafana datasource = UX redundancy |
| Zipkin | Mature, OTel-supported | OpenTelemetry deprecated Zipkin exporters in Dec 2025, security-only fixes through Dec 2026 → strategic EOL for new deployments |
| SigNoz / Uptrace / HyperDX | All-in-one observability platforms | Replace Prometheus + Grafana + Loki together, not slot into existing stack — different scope, would discard our entire Grafana-stack investment |
| Apache SkyWalking | Apache-2.0, OTLP receiver | APM-shaped (Java-first historically), separate UI, redundant alongside Grafana for our Node.js stack |

## Decision

Chosen: **Grafana Tempo** (AGPL-3.0) as the canonical paved-road distributed tracing backend, because (1) **Glyph 2024 boundary-token reasoning correctly applied** — we have already committed to the Grafana stack boundary by picking Grafana + Loki + Alloy; the within-boundary tracing incumbent is Tempo (same vendor, same operational model, same collector). Picking Jaeger v2 instead would add a second observability ecosystem on top of the Grafana stack, spending a 2nd token rather than staying within the boundary already committed to; (2) **Choose Boring Technology framework rigorously applied within our ecosystem context** — Tempo (2020, ~6 years stable, Grafana Cloud production validation, LGTM stack member) is the within-Grafana-stack boring incumbent for us, while Jaeger v2 (Nov 2024, ~18 months) is itself a freshly-rewritten codebase on OpenTelemetry Collector that does not meet the McKinley boring criterion as a v2-specific recommendation; (3) **Strong negative signal for Jaeger v2** — Red Hat OpenShift's managed observability product **migrated away from Jaeger to Tempo end of 2025** per [Red Hat developers blog April 2025](https://developers.redhat.com/articles/2025/04/09/best-practices-migration-jaeger-tempo); the largest enterprise Jaeger user explicitly moving off is a structural signal of the codebase's trajectory; (4) **Operational reuse**: Tempo writes to S3-compatible object storage = our already-deployed SeaweedFS ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) bucket; Tempo ingests via OTLP through our already-deployed Alloy ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) collector — zero new infrastructure to operate. Jaeger v2's typical Cassandra/Elasticsearch backends would be heavyweight new infra; (5) **TraceQL ↔ LogQL deep integration** preserves the single-Grafana-UI metrics → logs → traces drill-down workflow (click latency spike in Prometheus dashboard → drill to slow request trace in Tempo → click span → jump to that exact request's logs in Loki — all within one Grafana session, no Jaeger UI hop); (6) **AI tooling parity** — Claude/v0/ChatGPT now output Tempo configs at parity with Jaeger for self-hosted Grafana stacks (2025-2026); (7) **AGPL-3.0 OSI license** matches Loki/Grafana ecosystem licensing (uniform stack); (8) **Zero McKinley innovation token spent** — strict within-ecosystem boring choice; (9) **Jaeger v2 eliminated** by being a freshly-rewritten codebase + Red Hat migrating off + breaking the Grafana boundary commitment; **Zipkin eliminated** by OTel deprecation Dec 2025; **SigNoz/Uptrace/HyperDX eliminated** by replacing the entire stack vs slotting in; **SkyWalking eliminated** by APM/Java focus + redundant UI; (10) **trade-offs accepted**: Tempo has fewer raw GitHub stars and is not CNCF Graduated, but in our specific Grafana-stack ecosystem context that "global incumbency" advantage inverts — Tempo is the local incumbent for our boundary.

## Consequences

- All paved-road projects deploy **Tempo** (current stable) as the canonical distributed tracing backend, deployed in **single-binary mode** by default (Docker image `grafana/tempo`, `-target=all`).
- **Storage backend** = SeaweedFS bucket via S3 API ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)) — zero new storage infrastructure; same backup posture as object storage at large.
- **Ingestion** = OTLP gRPC + HTTP via Grafana Alloy ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) — Alloy already deployed for Loki; add `otelcol.exporter.otlp` block targeting Tempo (`tempo:4317`). Single collector serves logs (Loki) and traces (Tempo).
- **App instrumentation**: standard OpenTelemetry SDKs (`@opentelemetry/sdk-node` + `@opentelemetry/auto-instrumentations-node` + `@opentelemetry/instrumentation-nestjs-core`) — no Tempo-specific code (OTLP-native protocol).
- **Grafana datasource**: configure Tempo as Grafana datasource (built-in support). Trace-to-logs jump via Loki derived fields with `trace_id`; trace-to-metrics via Prometheus exemplars on `trace_id`.
- **TraceQL** for trace querying inside Grafana — same query pane workflow as LogQL (Loki) and PromQL (Prometheus).
- **Default retention** = 7-14 days on SeaweedFS (Tempo's compactor controls retention via config); cheap to extend given object-storage cost model.
- **Hardening**: Tempo HTTP API gated — never publicly exposed; reverse-proxied behind Caddy edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)); OTLP ingest endpoints (`:4317`/`:4318`) bound to internal Docker network only.
- **Re-evaluation triggers** for moving from Tempo:
 - Grafana Labs changes Tempo licensing in a way that breaks our self-hosted posture
 - Tempo ecosystem stalls or LGTM stack stops being maintained
 - Jaeger v2 ecosystem matures (~3+ years stable, Red Hat or major vendor returns to Jaeger) AND a paved-road project requires features Tempo doesn't cover
- **Migration path** if superseded: app code is OTel-native (zero Tempo-specific code), wire format is OTLP → migration to Jaeger/SigNoz/HyperDX = swap Alloy `otlp.exporter` block target, no application code change. Bounded migration, hours.

## Baseline & Deviations

**Baseline:** [Grafana Tempo documentation](https://grafana.com/docs/tempo/latest/) + [Tempo configuration reference](https://grafana.com/docs/tempo/latest/configuration/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260506131608/https://grafana.com/docs/tempo/latest/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Deployment mode | Tempo docs present monolithic (`-target=all`), scalable monolithic, and microservices modes as equal | Single-binary monolithic mode (`-target=all`) by default | Fits Docker Compose paved-road posture; microservices reserved for HA cluster supersede |
| Storage backend | Tempo docs list S3, GCS, Azure, and local backends as supported | SeaweedFS via S3 API ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)); no local-disk option | Reuses paved-road object-storage layer; vendor accepts local FS but it lacks the durability and lifecycle properties we need |
| Ingestion path | Tempo docs allow OTLP, Jaeger, Zipkin, OpenCensus ingest formats | OTLP gRPC + HTTP only, via already-deployed Alloy collector | Single collector across logs+traces; legacy formats not exercised on the paved road |
| Retention | Tempo docs default `compactor.retention=336h` (14 days) | 7-14 days on SeaweedFS, tunable per project | Aligns with Loki retention baseline; vendor default is acceptable but we pin per-project explicitly |
| Ingest endpoint exposure | Tempo docs do not mandate auth on OTLP receivers | OTLP ingest bound to internal Docker network only; HTTP API behind Caddy | SOC2 trajectory requires authenticated telemetry surfaces; vendor leaves this to operator |

## Artifacts

- This AgDR
- Grafana Tempo official site: <https://grafana.com/oss/tempo/>
- Grafana Tempo GitHub (AGPL-3.0): <https://github.com/grafana/tempo>
- Tempo documentation: <https://grafana.com/docs/tempo/latest/>
- TraceQL documentation: <https://grafana.com/docs/tempo/latest/traceql/>
- Red Hat — Best practices for migration from Jaeger to Tempo (April 2025): <https://developers.redhat.com/articles/2025/04/09/best-practices-migration-jaeger-tempo>
- Last9 — Grafana Tempo vs Jaeger 2026 comparison: <https://last9.io/blog/grafana-tempo-vs-jaeger/>
- OpenTelemetry deprecates Zipkin exporters (Dec 2025): <https://opentelemetry.io/blog/2025/deprecating-zipkin-exporters/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens (boundary tokens, within-ecosystem reasoning): <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related decisions: [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (Docker Compose), [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (Prometheus), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana datasource), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (Loki + Alloy collector — same Alloy ingests Tempo), [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS = Tempo storage backend), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice + boundary-token framework)
- OLS reference: OLS (no tracing today; Prometheus latency histograms only — paved road introduces Tempo as canonical tracing tool)
