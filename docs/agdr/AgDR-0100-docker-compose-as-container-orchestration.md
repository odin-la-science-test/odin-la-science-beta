---
id: AgDR-0100
timestamp: 2026-05-05T23:05:00Z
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
    config: templates/deploy/compose/docker-compose.yml
    sha256: 0601915f9c8ca7ebd6c1ce2828e7f06d2daa0700d8d27100819d4d6d36f601c7
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-compose-config.sh
---

# Docker Compose as the container orchestration tool

> In the context of a ~4 OVH VPS paved-road too small for Kubernetes, I decided Docker Compose as the container orchestration tool, to achieve simple YAML topology and Docker-native tooling, accepting single-host scope.

## Context

- Docker is fixed by [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) as the container runtime.
- OLS uses **Docker Compose** to orchestrate its multi-service stack (backend NestJS + frontend nginx-alpine + Postgres 17 + Redis 7 + MinIO + monitoring stack including GlitchTip + Grafana + Prometheus + node-exporter + cAdvisor + postgres-exporter + redis-exporter, plus Caddy edge).
- Docker Compose v2 is now `docker compose` (CLI plugin merged into Docker, replacing standalone `docker-compose` Python tool); v2 is the only version actively maintained in 2026.
- The deployment topology is **single-host or small fleet of independent hosts** (one VPS per environment / per SaaS), not a distributed cluster. Compose is exactly designed for this shape.
- 2026 alternatives: **Docker Swarm** (Docker's own clustering, niche in 2026), **k3s** (lightweight Kubernetes, real option for B2B SaaS clusters), **Nomad** (HashiCorp scheduler, simpler than K8s), **Podman Quadlet** (systemd-native, ties to Podman), full **Kubernetes** (overkill for solo).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Docker Compose v2** | OLS continuity validated in prod; declarative `docker-compose.yml`; trivially Git-versionable; integrated `docker compose up/down/logs/ps`; same vendor as Docker; `docker compose --profile` and override files for multi-env; zero learning curve beyond Docker itself; canonical for self-hosted single-host stacks | No multi-host scheduling; no autoscaling; restart-on-failure is basic (`restart: always` works but no rolling deploy semantics); secrets handling is minimal |
| Docker Swarm | Built into Docker; multi-host without K8s complexity; Compose-compatible service definitions | Docker has de-prioritized Swarm; declining community; uncertain long-term maintenance |
| k3s (lightweight Kubernetes) | Real K8s features (autoscaling, rolling deploy, ingress, secrets) in a single binary; sane for 1-3 nodes; native Helm ecosystem | K8s mental model overhead is huge for a Docker Compose-shape app; YAML verbosity multiplied; debugging is significantly harder |
| Nomad (HashiCorp) | Simpler than K8s; multi-workload (containers + binaries + Java); pairs with Consul/Vault | Smaller community; another HashiCorp tool with BSL/proprietary tilt; unjustified complexity for our shape |
| Full Kubernetes | Industry standard at scale | Massive overkill for B2B SaaS / single-host; would force re-deciding many earlier AgDRs |
| Podman Quadlet (systemd units) | Systemd-native; no orchestrator daemon | Ties to Podman runtime ([AgDR-0099](AgDR-0099-docker-as-container-runtime.md) chose Docker); per-service systemd unit instead of declarative compose file |

## Decision

Chosen: **Docker Compose v2**, because (1) **OLS continuity is direct**: the entire OLS stack (10+ services across app + DB + cache + monitoring) is orchestrated by Docker Compose with documented patterns (multi-stage builds, named volumes, internal networks, healthchecks, restart policies); (2) **the topology fits Compose exactly**: self-hosted single-host (or small fleet of independent single-hosts, one per VPS) — Compose is the canonical orchestration tool for this shape; (3) **zero additional learning curve**: anyone fluent in Docker is fluent in Compose, and the YAML maps 1:1 onto Docker concepts; (4) **declarative + Git-versioned** gives us reproducibility without the operational overhead of K8s; (5) **multi-environment via override files** (`docker-compose.staging.yml`, `docker-compose.prod.yml`) covers the two-env case cleanly; (6) **k3s remains a credible supersede target** if a specific paved-road project genuinely needs autoscaling, rolling deploys, ingress controllers, or secrets management at K8s scale — this AgDR does not lock that out, just sets the default.

## Consequences

- All paved-road services orchestrated via **Docker Compose v2** (`docker compose` CLI).
- Service definitions in `docker-compose.yml` (the canonical name); environment-specific overrides via `docker-compose.{staging,prod}.yml` + `--file` chain or `compose.override.yml`.
- **Detailed configuration** (network topology, named volumes, healthchecks, restart policies, profiles, secrets via env files or Docker secrets, build args, image tagging policy) follows the **official Docker Compose documentation** at implementation time — not hardcoded here.
- Compose is invoked via the standard `docker compose up -d / down / logs / ps / pull / restart` patterns.
- **Multi-host orchestration is out of scope by default**: each VPS runs its own independent Compose stack (one VPS per env, or one VPS per SaaS) as managed by [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) (OpenTofu provisioning).
- **Re-evaluation triggers** for moving to k3s / Nomad / full K8s:
 - A specific project requires multi-host scheduling, autoscaling, or rolling deploys
 - Operational maturity of a project warrants production-grade ingress controllers, secrets management, and service mesh
 - The team grows beyond solo to a size where K8s investment pays off in standardized ops
- **Migration path** if superseded: a Compose file → k3s manifests is a per-service translation (`kompose convert` exists but produces noise); the harder part is rebuilding networking and storage primitives. Migration is a real cost, only worth paying when the destination is genuinely needed.

## Baseline & Deviations

**Baseline:** [Docker Compose official documentation](https://docs.docker.com/compose/) + [Compose Specification](https://compose-spec.io) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514175811/https://docs.docker.com/compose/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Compose version** = v2 (`docker compose` CLI plugin), the only actively maintained version per vendor; standalone Python `docker-compose` v1 is deprecated upstream.
- **File format** = `docker-compose.yml` following the canonical Compose Specification (compose-spec.io), the vendor-canonical filename.
- **Multi-environment** = override file pattern (`docker-compose.{staging,prod}.yml` chained via `--file`), exactly as documented in the Compose multiple-files extension section.
- **Service primitives** = vendor-canonical `services` / `networks` / `volumes` / `healthcheck` / `restart` directives per spec; no extensions outside the spec.
- **Single-host topology** = Compose's documented design target ("Compose is for development and single-host deployments"), matching our self-hosted Docker per-VPS topology.

## Artifacts

- This AgDR
- Docker Compose docs: <https://docs.docker.com/compose/>
- Compose specification: <https://compose-spec.io>
- OLS reference: OLS (Docker Compose orchestrating the multi-service stack)
- Companion decisions: [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) (provisioning), [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) (runtime)
- Future supersede landing target (if needed): <https://k3s.io>
