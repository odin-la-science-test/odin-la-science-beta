---
id: AgDR-0099
timestamp: 2026-05-05T23:00:00Z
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
    config: templates/deploy/dockerfiles/api.Dockerfile
    sha256: b4e8f032186df233d8e08d526d9bd1aa2751e2480891ca2a945dd009632d0b25
---

# Docker as the container runtime

> In the context of a self-hosted paved-road on OVH VPS deploying via containers, I decided Docker as container runtime, to achieve ecosystem ubiquity and tooling compatibility, accepting Docker daemon footprint vs lighter alternatives like podman.

## Context

- Docker is **already implicit** across the paved road: every container in OLS (frontend `nginx:alpine`, backend NestJS, monitoring stack GlitchTip / Grafana / Prometheus, postgres, redis, MinIO) runs on Docker Engine. This AgDR makes that assumption explicit and binding.
- Docker Engine is the de-facto container runtime for self-hosted Docker Compose stacks; Docker Hub is the canonical OCI registry; the `docker` CLI is the universal interface every devops example assumes.
- 2026 alternatives: **Podman** (Red Hat, daemonless, rootless-friendly, mostly Docker-CLI-compatible) is the only credible drop-in alternative; **containerd** is the lower-level runtime under both Docker and Kubernetes (not a direct user-facing runtime); LXC/LXD target full system containers, not OCI workloads.
- This AgDR scopes only the **container runtime engine** (the daemon that runs containers and the CLI that talks to it). The **orchestration tool** (Docker Compose vs alternatives) is a separate decision in [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Docker (Docker Engine)** | OLS continuity validated in prod; dominant ecosystem and AI-agent training data; canonical Docker Hub registry; every devops tutorial / Dockerfile / Docker Compose example assumes Docker; mature, battle-tested 12+ years | Daemonless and rootless are improving but historically less polished than Podman; requires Docker Desktop license for commercial Mac/Windows dev (irrelevant for our Linux server target) |
| Podman (Red Hat) | Daemonless architecture; rootless by default; mostly drop-in CLI-compatible (`alias docker=podman`); systemd integration via Quadlet; no daemon = smaller blast radius | Docker Compose support is via `podman-compose` (community) which lags behind `docker compose` v2; smaller community for self-hosted SaaS patterns; would diverge from OLS pattern |
| containerd | Lower-level OCI runtime; what Docker uses under the hood | Not a user-facing runtime — needs nerdctl/k8s/Docker on top; using it directly is anti-ergonomic for our use case |
| LXC / LXD | System containers (full OS), great for VPS sandboxing | Not OCI; doesn't fit Docker Hub / Compose ecosystem; orthogonal to our use case |
| Native processes (no containers) | Zero container overhead | Loses every dividend of containerization (reproducibility, isolation, portable deployment); not viable for a multi-service stack |

## Decision

Chosen: **Docker (Docker Engine)**, because (1) **OLS continuity is direct**: every container in OLS runs on Docker, including the `nginx:alpine` static container ([AgDR-0104](AgDR-0104-nginx-alpine-as-static-container-server.md)) and the rest of the monitoring stack; switching to Podman would be a per-component re-validation for no measurable benefit; (2) **ecosystem dominance is decisive**: every Dockerfile, every Docker Compose file, every devops blog post in 2025-2026 assumes Docker — for an AI-led paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) this maximizes AI-agent fluency on the runtime layer; (3) public OCI registries supply the base images used by every tool in the paved road (`nginx:alpine`, `postgres:17`, `valkey/valkey`, `caddy`, etc.) — the canonical registry for the paved road's own images is the Forgejo Container Registry ([AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md)); (4) **the runtime is meant to be invisible**: as long as `docker compose up` works, the choice of runtime is not a daily decision surface — picking the boring default with the largest ecosystem is the right call; (5) **Podman remains a credible supersede target** if a specific paved-road project surfaces a concrete reason (rootless requirements, daemon footprint, systemd integration depth) — this AgDR does not lock that out, just sets the default.

## Consequences

- All paved-road containers run on **Docker Engine** as the runtime.
- Public OCI registries (Docker Hub, ghcr.io, quay.io) supply third-party base images. The **Forgejo Container Registry** is the canonical registry for the paved road's own built images per [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md) (Docker Hub forbidden for production pulls of paved-road images).
- **Docker Compose** as the orchestration tool is decided separately in [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md).
- **Detailed configuration** (Docker daemon settings, log driver, storage driver, network policies, BuildKit flags, multi-arch builds, registry auth) follows the **official Docker documentation** at implementation time — not hardcoded here.
- **Image build conventions** (multi-stage builds, base image pinning policy, scanning with `docker scout`, etc.) are per-project conventions following Docker's official guidance.
- **Re-evaluation triggers** for moving to Podman or another runtime:
 - A specific project requires rootless containers as a hard policy and Docker rootless mode is insufficient
 - Daemon footprint becomes a measurable resource bottleneck on small VPS
 - The Docker license model changes in a way that affects our self-hosted commercial use
 - The Docker-Inc-vs-OCI-ecosystem dynamics tilt enough that the community migrates en masse (no signal of this in 2026)
- **Migration path** if superseded: most Dockerfiles and Compose files are runtime-portable; switching to Podman is `alias docker=podman` + per-edge-case fixes, not a rewrite.

## Baseline & Deviations

**Baseline:** [Docker Engine official documentation](https://docs.docker.com/engine/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512212133/https://docs.docker.com/engine/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Runtime** = Docker Engine (current stable), the canonical OCI runtime as documented at docs.docker.com/engine.
- **Image source** = Docker Hub (`hub.docker.com`) as the default OCI registry, the vendor-recommended default for public images.
- **CLI surface** = the standard `docker` CLI (`docker build`, `docker run`, `docker compose`, `docker ps`, `docker logs`) following the vendor command reference; no aliased / wrapped commands.
- **Image build conventions** = multi-stage builds, base-image pinning, and BuildKit (default in modern Docker) per the vendor Dockerfile best-practices guide.
- **Linux server target** = Docker Engine on Linux (no Docker Desktop dependency for production or CI), aligned with the vendor's open-source Engine distribution path.

## Artifacts

- This AgDR
- Docker official site: <https://www.docker.com>
- Docker Engine docs: <https://docs.docker.com/engine/>
- Docker Hub: <https://hub.docker.com>
- Podman (alternative considered): <https://podman.io>
- OLS reference: OLS (Docker Compose + multiple Docker images across the stack)
- Companion decision: [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (orchestration)
