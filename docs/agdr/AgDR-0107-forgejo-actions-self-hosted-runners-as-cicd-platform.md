---
id: AgDR-0107
timestamp: 2026-05-09T21:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface:
  - tool: forgejo
    locator: "Forgejo Actions runs (web Actions tab; REST /repos/{owner}/{repo}/actions/tasks)"
    inspect: "failed workflow runs on the default branch"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/ci.yml
    sha256: d26ec36fd6fd54e6fbf041ab0183ef700f242814140b332854d5c18b2e177c04
---

# Forgejo Actions + self-hosted `forgejo-runner` on OVH as the CI/CD platform; GitHub Actions / Gitea Actions / GitLab CI / Jenkins / Drone / Woodpecker / CircleCI / Buildkite rejected

> In the context of a Forgejo-hosted paved-road needing CI/CD platform, where Forgejo Actions with self-hosted forgejo-runner on OVH is GitHub-Actions-YAML-compatible (~85-95%), I decided Forgejo Actions + self-hosted runners as the CI/CD platform, to achieve no-vendor-lockin CI plus GHA YAML reuse, accepting Forgejo Actions's smaller ecosystem.

## Options Considered

| Option                                                    | Pros                                                                                                                                                                                                                                                               | Cons                                                                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Forgejo Actions + self-hosted `forgejo-runner` on OVH** | First-party Forgejo subsystem (zero-config integration); ~85-95% GHA YAML compat (OLS workflow patterns port directly); self-hosted = no per-minute cap + internal-network access; cohesive with the self-hosted infra cluster AgDR-0099/0100/0101/0102; 0 tokens (transitive on AgDR-0012) | Smaller community than GitHub Actions Marketplace; runner-maintenance burden (mitigated by Ansible role)           |
| GitHub Actions + GitHub-hosted runners                    | Largest marketplace; zero ops on runners                                                                                                                                                                                                                           | **Clash AgDR-0012 (Forgejo VCS)** — webhook bridge + status-check plumbing + dual secret management                |
| GitHub Actions + self-hosted runners                      | Same marketplace + no per-minute                                                                                                                                                                                                                                   | **Same VCS clash** — incoherent to host code on Forgejo but run CI on GitHub-orchestrated workflows                |
| Gitea Actions                                             | Identical to Forgejo Actions (shared `act_runner` ecosystem)                                                                                                                                                                                                       | Requires Gitea as VCS — rejected in AgDR-0012 on governance grounds                                                |
| GitLab CI (GitLab CE self-hosted)                         | Best-in-class fully self-hosted DevOps platform; integrated registry + SAST/DAST                                                                                                                                                                                   | Requires GitLab as VCS — clash AgDR-0012; **GitLab CI YAML NOT compatible with GHA YAML** = total workflow rewrite |
| Jenkins                                                   | Self-hosted, free, infinitely flexible                                                                                                                                                                                                                             | Heavy operational burden; plugin ecosystem aging; not boring 2026 for B2B SaaS at our scale                        |
| Drone / Woodpecker                                        | OSS self-hostable; container-native                                                                                                                                                                                                                                | Smaller community than Forgejo Actions; VCS webhook plumbing required; less AI-agent training data                 |
| CircleCI                                                  | Top-tier raw pipeline performance                                                                                                                                                                                                                                  | ~7-8× more expensive per-minute; SaaS lock-in; no integrated VCS                                                   |
| Buildkite                                                 | Hybrid SaaS + self-hosted runners                                                                                                                                                                                                                                  | Vendor lock-in on SaaS coordinator; smaller ecosystem than GHA / Forgejo Actions                                   |
| Argo CD / Flux                                            | GitOps for K8s                                                                                                                                                                                                                                                     | Not applicable — AgDR-0100 Docker Compose, not K8s                                                                 |

## Decision

Adopt **Forgejo Actions + self-hosted `forgejo-runner` on OVH** as the canonical CI/CD platform, **because**:

1. Forgejo Actions is the **first-party CI/CD subsystem of the AgDR-0012-chosen Forgejo forge** — zero-config integration, native secret management, native status checks, native branch-protection integration. Any non-Forgejo CI would require webhook bridges and dual secret management.
2. The `forgejo-runner` daemon consumes the **same GitHub Actions YAML syntax** with ~85-95% compatibility. Documented OLS workflow patterns (deploy / lighthouse / security / contract / dast / flaky-detect) port directly with minimal adaptation.
3. Self-hosted runners on OVH cohere with the **paved road self-hosted posture** (AgDR-0099/0100/0101/0102) — zero per-minute cap, internal-network access for jobs that need it, full execution-environment control.
4. The runner-maintenance burden is the **same kind of problem already solved** for the rest of the in-VPS stack (managed by Ansible role per AgDR-0102).
5. Zero additional McKinley token — transitive on the AgDR-0012 Forgejo decision.

Operational configuration (matrix strategies, runner labels, secrets management, environment protections, container registry tagging policy, ephemeral runner pool sizing) belongs in `.forgejo/workflows/*.yml` + Ansible runner role + Forgejo repo settings and is **out of scope for this AgDR**. Workflow scoping primitives (path filters, concurrency groups, cache scoping, reusable workflows) are in scope and documented in §Consequences below.

## Consequences

### Workflow file location

All paved-road projects use Forgejo Actions for CI/CD with workflows in **`.forgejo/workflows/*.yml`** (Forgejo's equivalent of `.github/workflows/`). Forgejo also reads `.github/workflows/` as a fallback for repos migrating from GitHub — but the canonical location on the paved road is `.forgejo/workflows/`.

### Runner topology

- **Default execution environment** = self-hosted `forgejo-runner` instances provisioned by Ansible role per AgDR-0102 on OVH VPS per AgDR-0101.
- **Runner labels** = paved-road convention: `self-hosted, linux, docker, ovh-eu` plus per-environment labels (`staging`, `prod-readonly`, `untrusted-pr`).
- **Ephemeral runtime via `one-job` mode** = each runner _process_ accepts exactly one job then exits; the orchestrator (see §Autoscaler below) re-spawns fresh `forgejo-runner one-job` instances to replenish capacity. This is the upstream-preferred pattern per the [Forgejo Actions security docs](https://forgejo.org/docs/latest/admin/actions/security/) ("**should be used whenever possible**") and matches AgDR-0099 §Docker isolation at the strictest interpretation — no state survives between jobs, neither inside the container nor in the runner registration. The `forgejo-runner daemon` long-lived process with `capacity > 1` is explicitly **rejected as the paved-road default** : it's a pragmatic option but trades security and per-job isolation for setup simplicity, and Forgejo's security page assumes ephemeral for any non-trivial deployment.
- **Runner groups** scope runners to specific repos.

### Autoscaler — **KEDA on k3s** (paved-road mandate)

The `one-job` ephemeral pattern (above) MUST be paired with an orchestrator that spawns runners on demand. Forgejo intentionally [ships no built-in autoscaler](https://aahlenst.dev/blog/autoscaling-forgejo-runner/) and lists the building blocks (`one-job` subcommand, `workflow_job` webhook) leaving tool selection to the operator. After surveying the field, paved road mandates **[KEDA](https://keda.sh/docs/2.19/scalers/forgejo/) on k3s** as the canonical orchestrator :

- **Why KEDA** : CNCF graduated, the only autoscaler that has shipped an officially-maintained Forgejo scaler (KEDA ≥ v2.18 — the [Forgejo scaler](https://keda.sh/docs/latest/scalers/forgejo/) shipped in May 2025). The scaler needs Forgejo server ≥ v11 (April 2025 — first release exposing the `/api/v1/{scope}/actions/runners/jobs` queue-depth endpoints used by the scaler) and `forgejo-runner` peering the Forgejo server major (runner protocol breaks across server majors — runner:6 against server 9 worked at AgDR write time but the runner is now at v12 to match server v15+ ; pin the runner major to track the server). Polls the Forgejo queue and creates `ScaledJob` instances of `forgejo-runner one-job` on demand. Scale-to-zero when idle ; bursts to N on demand. Matches GitHub Actions Runner Scale Sets pattern.
- **Why k3s** (not full k8s) : k3s is the CNCF-graduated lightweight Kubernetes distribution, single-binary install, runs in ~512MB RAM, designed for single-node and edge deployments. A 48GB OVH VPS hosts k3s + KEDA + the existing Docker Compose stack side-by-side with ample resource headroom. Migration to multi-node k3s later (post-beta HA per AgDR-0153 §Trip wires) is a config change, not a tool change.
- **Rejected alternatives** : **garm** (Cloudbase/Mercedes-Benz Tech) is the upstream-cited candidate but its Forgejo support is pre-implementation as of Feb 2026 ([Discussion #303](https://github.com/cloudbase/garm/discussions/303)) — re-evaluate when shipped ; **Nomad** has no official Forgejo recipe ; **`devthefuture/forgejo-runner-autoscaler`** is abandoned ; **Docker Compose `replicas` pool** (without autoscaler) was an earlier paved-road draft but lacks scale-to-zero and burst capacity that KEDA provides natively at the same setup cost on a host already running k3s.

The deprecated `daemon` + `capacity > 1` pattern (single long-lived runner process, configurable concurrency) IS documented by the upstream config schema and works mechanically, but is **explicitly NOT the paved-road choice** : it leaks the daemon registration across jobs, increases attack surface, blocks scale-to-zero, and diverges from the GitHub Actions ephemeral convention. A Docker Compose pre-scaled pool of `one-job` replicas (intermediate refinement) is also rejected for the same scale-to-zero + burst capacity reasons. The paved-road template at `templates/deploy/forgejo/compose.yml` ships **no runner service** — runners live in k3s under KEDA, full stop.

Consumers migrating from a legacy daemon or Compose pool MUST document the transition in their `ALIGNMENT.local.md` (finding `[align-paved]`) and remove the legacy runner from their stack as part of the migration commit. The paved-road end-state is single-source : KEDA on k3s, no leftover transient runners.

### Runner resource governance (co-tenant single-host)

While the runner fleet is **co-resident with production on a single host** (the pre-HA posture — k3s + KEDA + the Compose prod/staging stack on one VPS, per AgDR-0153 §Trip wires), an unbounded CI job monopolises CPU and exhausts host swap, starving the prod/forge/staging services that share the box. Every runner that can pick up a heavy job (turbo build, ESLint, testcontainers) MUST declare a **per-job CPU + memory ceiling**, sized so the worst-case concurrent burst still leaves a prod reserve:

- **KEDA `ScaledJob` pods** : set `resources.limits.{cpu,memory}` (and `requests`) on the runner pod template and bound concurrency via `maxReplicaCount`. The pool's aggregate ceiling = `maxReplicaCount × per-pod limit`.
- **The `:host` `daemon` runner** (the docker-socket variant from §"Runner operational gotchas" item 5, kept for jobs that need host Docker) : Forgejo's runner config exposes **no dedicated resource field** — per the [configuration reference](https://forgejo.org/docs/latest/admin/actions/configuration/) (the `container.options` value comprises the "options to be used when the container is started"), the ceiling is set through `container.options`, which is passed verbatim to `docker create` : `container.options: "--cpus=<n> --memory=<m>g --memory-swap=<m>g"`. Per the [Docker resource-constraints docs](https://docs.docker.com/engine/containers/resource_constraints/), `--cpus` is a hard ceiling ("at most" that many CPUs) and `--memory` a hard bound (on breach the kernel OOM-kills the **container**, prioritised over the daemon — never the host); setting `--memory-swap` equal to `--memory` **disables container swap**, the lever that stops a runaway CI job from exhausting host swap and dragging the box into thrash.
- **Sizing rule** : `host-runner-cpu + (KEDA maxReplicas × per-pod-cpu) ≤ host-vCPU − prod-reserve` (and likewise for memory). On a co-tenant box CI elasticity yields to prod availability — the reserve is non-negotiable.

The concrete per-consumer ceilings (which depend on the host's core/RAM count and the co-resident service set) live in the consumer's runner runbook / `AGENTS.local.md`, not in this paved AgDR.

### Runner security hardening

Same posture as previously documented for GitHub Actions self-hosted runners:

- Runners are **isolated from production data and credentials**.
- Scoped to specific runner groups (no cross-repo bleed).
- Ephemeral (Docker-in-Docker or per-job container).
- Hardened via Ansible role (`fail2ban`, `auditd`, no SSH inbound to runner).
- Secret access is workflow-scoped (Forgejo's secret system).

Detailed hardening follows Forgejo Actions docs at implementation time.

### Container registry

Container registry decision is **a separate AgDR** (AgDR-0106 — executed: Forgejo Container Registry as canonical). This AgDR does NOT pre-commit to a specific registry; the workflow files reference `${REGISTRY}` from secrets.

### Secrets management

- **Forgejo Secrets** (per-repo and org-level), with environment-scoped secrets for staging/prod separation.
- **OVH Secret Manager** (per AgDR-0105) for runtime secrets — Forgejo Actions can fetch from OVH Secret Manager via a workflow step at job start.
- **Ansible Vault** (per AgDR-0102) for in-VPS secrets that travel with playbook code.

### Workflow patterns from OLS (paved-road starting points)

The previously-documented OLS workflow patterns port directly:

- `deploy.yml` — quality → test (Vitest matrix shards) → sonar → e2e (Playwright) → build (multi-stage Docker) → push to registry → SSH deploy → healthcheck + rollback
- `lighthouse.yml` — Lighthouse CI scheduled weekly on staging (per AgDR-0142)
- `security.yml` — Semgrep configs + audit, scheduled
- `dast.yml` — OWASP ZAP weekly (per AgDR-0120)
- `flaky-detect.yml` — N runs scheduled to detect flaky tests
- `renovate.yml` — Renovate CI mode (per AgDR-0110 — Renovate `platform: forgejo`)

### Workflow scoping in a pnpm-workspaces monorepo

In a monorepo running multiple workspaces (`apps/api`, `apps/web`, `packages/*`), naive workflow design — every workflow runs on every push — wastes runner minutes and produces noisy status checks. Paved-road consumers MUST scope their workflows using **four primitives**, regardless of whether the workflows live in many per-app files or a few unified files:

1. **Path filters** (`on.push.paths` / `on.pull_request.paths` / `paths-ignore`) — a workflow whose scope is workspace-specific MUST declare path filters that match only files within its workspace (plus the root `pnpm-lock.yaml` and shared config that genuinely impacts that workspace). Forgejo Actions accepts the same `paths` / `paths-ignore` syntax as GitHub Actions per the YAML compatibility matrix. Workflows whose scope is repo-wide (release, security scans, mirror) MUST NOT use path filters.

2. **Concurrency groups** (`concurrency: { group: '<workflow>-<workspace>-${{ github.ref }}', cancel-in-progress: true }`) — every workflow MUST declare a concurrency group keyed on workflow name + workspace identifier + git ref. A new push to the same branch cancels the prior run for the same workspace, without affecting other workspaces' concurrent runs. Repo-wide workflows use `<workflow>-${{ github.ref }}` without a workspace segment.

3. **Cache scoping** — three cache layers, three different keying strategies:
   - **pnpm store cache** (downloaded tarballs, shared across workspaces): use `setup-node`'s built-in `cache: pnpm`. Keyed on the root `pnpm-lock.yaml` hash. Correct out-of-the-box; no manual configuration.
   - **Turborepo / Nx task cache** (when used): use `actions/cache` on `.turbo` / `.nx/cache`. Key on `runner.os + github.sha` with restore keys falling back to `github.ref` then to `main`. Per-task correctness is handled by the task runner's internal hashing, so the cache key is repo-level, not workspace-level.
   - **Workspace-private build / test caches** (`apps/<workspace>/.vite`, `apps/<workspace>/node_modules/.vitest`, etc.): use `actions/cache` with keys that include BOTH the workspace path AND the root `pnpm-lock.yaml` hash. Avoids cross-workspace cache pollution and stale entries after dependency upgrades.

4. **Composite actions and reusable workflows** for shared logic — repeated setup steps (Node + pnpm + install) MUST be factored into a composite action at `.forgejo/actions/setup/action.yml` and called from every workflow job that needs them via `uses: ./.forgejo/actions/setup`. The composite action MUST NOT contain `actions/checkout@v4` — Forgejo runner cannot auto-resolve local composite actions (`uses: ./...`) without a prior checkout step (chicken-and-egg: the composite's `action.yml` lives in the repo, but the repo is not yet on disk when the runner tries to resolve the local action). Workflow callers MUST therefore declare `- uses: actions/checkout@v4` BEFORE `- uses: ./.forgejo/actions/setup`. The composite limits itself to setup-node + pnpm/action-setup + frozen-lockfile install. Multi-job sequences that workflows call as a unit MAY additionally use `workflow_call` reusable workflows. Inline duplication of setup steps across workflows is prohibited — drift between near-identical inline blocks is the most common source of CI inconsistency in monorepos.

The file organization (per-app workflows vs unified per-responsibility workflows) is **a consequence of these primitives, not a primary decision**. A consumer with a few unified workflow files using internal path filters per job and a consumer with many per-app workflow files using top-level path filters are both conformant if the four primitives above are respected. The paved-road skeleton emits 6 unified workflow files as a default starting point; consumers MAY refactor to per-app workflows when (a) workspace-specific workflows acquire substantially different concurrency or cache semantics, OR (b) a workspace's CI pipeline grows complex enough that bundling it in a unified file harms readability.

### Runner operational gotchas (Forgejo Actions self-hosted, v6.4.0)

These are non-obvious configuration requirements surfaced when bringing up a fresh self-hosted runner with `:docker://<image>` ephemeral isolation labels. Each is a hard requirement, not a recommendation.

1. **Runner registration `address` MUST be the external Forgejo URL when using ephemeral Docker isolation** (`labels: [self-hosted:docker://node:22-bookworm, ...]`). The `address` field in the runner's `.runner` registration file is what gets injected as `GITHUB_SERVER_URL` into job containers — `actions/checkout@v4` and friends use it to clone the repo. If a host-loopback URL like `http://localhost:3300` is registered while the runner spawns each job in a fresh container, the container's own `/etc/hosts` has `::1 localhost` pointing back to itself, not to the host's Forgejo. `actions/checkout@v4` then fails with `Failed to connect to localhost port 3300`. The `--add-host=localhost:host-gateway` Docker option does NOT help because the container's built-in `localhost` entry in `/etc/hosts` takes precedence over `extra_hosts`. Register the runner with the externally-routable Forgejo URL (`https://` plus the `{{DOMAIN}}` value emitted by `spr init`) so both runner-side polling AND in-container git fetches resolve symmetrically through Caddy.

2. **`pnpm/action-setup@v4` MUST NOT receive a `version` input when `package.json` declares `packageManager: "pnpm@X.Y.Z"`** — the action errors with `Multiple versions of pnpm specified: version 10 in the GitHub Action config + version pnpm@10.0.0 in package.json packageManager`. Per AgDR-0019, the `packageManager` field is the single source of truth. The paved-road composite action `.forgejo/actions/setup/action.yml` omits the `version:` input entirely.

3. **`pnpm --filter <workspace> <command>` is interpreted as "run script `<command>` in workspace"** when no script named `<command>` exists in the workspace's `package.json`, pnpm silently no-ops (no script found, exit 0). For non-script commands like `prisma generate` or `prisma migrate deploy`, callers MUST use `pnpm --filter <workspace> exec <command>`. Workflow steps invoking Prisma, ESLint, TSC, or other binary commands through a filter MUST include `exec`. Symptom of the bug: Prisma client never generated → downstream ESLint emits `no-unsafe-*` cascades because `@prisma/client.*` types resolve to `any`.

4. **`actions/upload-artifact@v4` and `actions/download-artifact@v4` ARE NOT SUPPORTED on Forgejo Actions** (v6.4.0 reports as GHES but does not implement the v2 artifact API used by `@actions/artifact >= 2.0.0`). The error message in job logs is the explicit `GHESNotSupportedError: @actions/artifact v2.0.0+, upload-artifact@v4+ and download-artifact@v4+ are not currently supported on GHES`. Workflows MUST pin `actions/upload-artifact@v3` and `actions/download-artifact@v3`. This is a Forgejo Actions ecosystem constraint, not a paved-road preference — there is no v4-compatible path on Forgejo today.

5. **Jobs needing host Docker access (testcontainers, `docker build`, `docker push`) require the host Docker socket mounted into the ephemeral job container.** Per [Forgejo's "Utilizing Docker within Actions" docs](https://forgejo.org/docs/latest/admin/actions/docker-access/) and [forgejo-runner PR #354](https://code.forgejo.org/forgejo/runner/pulls/354), the canonical mechanism is `container.docker_host: "automount"` in the runner's `config.yml`. This restores the v4.x default that was regressed in v5.0.0 and re-introduced as opt-in in v6.x — without it, `docker_host = ""` no longer mounts the socket, producing `Unable to locate executable file: docker` or `Cannot connect to the Docker daemon` symptoms. The runner must ALSO whitelist the socket path in `container.valid_volumes: ['/var/run/docker.sock']` for the mount to be accepted. testcontainers' [DinD patterns guide](https://java.testcontainers.org/supported_docker_environment/continuous_integration/dind_patterns/) explicitly recommends this socket-sibling pattern over true DinD ("Docker-in-Docker is generally considered an instrument of last resort"). Note: `docker_host: automount` alone provides socket access but not the `docker` CLI binary itself — that lives in the job's image. Options to make `docker` available inside the job: (a) extend the workflow with an apt step (`apt-get update && apt-get install -y docker.io`) before steps that shell out to docker, (b) author a custom image with both Node and docker-ce-cli baked in and reference it in `labels: [self-hosted:docker://<your-image>, ...]`, or (c) register the runner with a **second label set** `:host` for build/deploy jobs (`runs-on: [self-hosted, ...]` resolves to the `:host` variant when both are registered) — this is the AgDR-0107-recommended pattern for high-trust workloads on a single-tenant self-hosted runner. **Networking consequence of the socket-sibling (DooD) pattern (first-class, not a code comment):** because the spawned container (testcontainers Postgres/Valkey, etc.) runs on the _host_ Docker daemon, its **host-published ports are NOT reachable from a job container on a KEDA pod** — kube-router (the k3s CNI co-located on the runner host) enforces `FORWARD policy DROP` and drops bridge → host-published-port traffic, so testcontainers' default host-port wait strategy times out and DB connections hang. The fix is the **same container-to-container model the official `services:` keyword uses for jobs-in-a-container** ([GitHub service containers](https://docs.github.com/en/actions/use-cases-and-examples/using-containerized-services/about-service-containers) — a service labelled `redis` is reached at hostname `redis` over a user-defined bridge, no port mapping; [Forgejo Actions](https://forgejo.org/docs/latest/user/actions/) supports the same `services:` keyword): attach the spawned container to the **job's own per-workflow Docker bridge network** (forgejo names it `WORKFLOW-<hash>`) and address it by its **container DNS name on its internal port** (5432 / 6379), never the host-published port. The test helper receives the network name from a job step (`docker inspect "$(hostname)" → OLS_TEST_NETWORK`); **every job that runs testcontainers MUST include that detection step** — a missing step silently regresses to the host-port wait and produces an _intermittent_ hang (passes when the job lands on the host runner, hangs ~indefinitely on a KEDA pod), so jobs MUST also carry a `timeout-minutes` backstop. This is consistent with testcontainers' own [DinD-patterns guidance](https://java.testcontainers.org/supported_docker_environment/continuous_integration/dind_patterns/) (address containers by network, not host ports). A `services:` Postgres was considered as the cleaner-networking alternative (Forgejo supports it) but **rejected**: a single shared per-job DB regresses the per-suite isolation AgDR-0111 mandates (each `startTestPostgres()` gets a fresh DB) and forks the test setup between local (testcontainers) and CI — so testcontainers + this network-attach is kept.

6. **Pushing to the Forgejo container registry from CI requires a PAT scoped `write:package`, NOT the auto-generated `GITHUB_TOKEN`.** Per [Forgejo's Access Token Scope reference](https://forgejo.org/docs/latest/user/token-scope/) and the [Container Registry user docs](https://forgejo.org/docs/latest/user/packages/container/), `docker push` to the registry path `/<owner>/<image>` under `forgejo.example.com` is gated by the `write:package` scope (singular ; `write:package` implies `read:package`). The `GITHUB_TOKEN` that Forgejo Actions auto-injects into every job is repo-scoped and does NOT carry `write:package` even when the workflow declares `permissions: packages: write` — that workflow directive is a GitHub Actions concept Forgejo accepts but does not translate to a wider auto-token scope today. Symptom: `docker/login-action@v3` succeeds (login only verifies the credentials), then `buildx`/push fails with `unexpected status from HEAD request to /v2/<owner>/<image>/manifests/cache: 401 Unauthorized` or `... blobs/sha256:...: 401 Unauthorized`. The canonical fix is to mint a dedicated PAT scoped exclusively `write:package` (least privilege — do NOT bundle with `write:repository` or other scopes that consumers may want to rotate independently) and inject it as a separate Forgejo Actions secret. **Naming constraint**: Forgejo Actions [rejects secret names matching `^(FORGEJO_|GITEA_|GITHUB_)`](https://forgejo.org/docs/latest/user/actions/basic-concepts/) with `400 invalid secret name` (sources: [Forgejo PR #10682 — actions variable and secret names validation](https://codeberg.org/forgejo/forgejo/pulls/10682)) — those three prefixes are reserved for runtime-injected tokens. Paved-road convention is therefore `PACKAGES_TOKEN` (drop the vendor prefix). The Forgejo Container Registry user docs are silent on whether the `docker login` username field must match the PAT-owner account — to avoid coupling the workflow to a future Forgejo version that may tighten this, paved-road emits the username via a sibling secret `PACKAGES_USER` (set to the PAT owner login) rather than hardcoding `${{ github.actor }}` (which on PR-triggered runs is the contributor, not necessarily the PAT owner). Multi-PAT segmentation matters: rotating the registry-push PAT must not disrupt the registration PAT used by runners (`FORGEJO_RUNNER_TOKEN` — runtime-injected, not consumer-settable) nor the general-purpose CI PAT (`FORGEJO_TOKEN` for repo operations — also runtime-injected). Bundle scopes onto a single token only when the consumer accepts coupled rotation cycles.

7. **`uses: <owner>/<action>@<ref>` resolves via Forgejo's mirror `data.forgejo.org` by default, which only covers a curated subset (`actions/*`, `docker/*`, a few others).** Any action outside that subset (e.g. `appleboy/ssh-action`, `peter-evans/create-pull-request`, niche community actions) fails at step preparation with `unable to clone 'https://data.forgejo.org/<owner>/<action>': fatal: repository ... not found: exit status 128`. The canonical fix per [Forgejo Actions user docs §Using actions](https://forgejo.org/docs/latest/user/actions/) is the **fully-qualified URL form** in the workflow itself: `uses: https://github.com/<owner>/<action>@<ref>` (or `https://codeberg.org/...`, etc.). This bypasses the runner's `default_actions_url` lookup entirely and fetches the action straight from its canonical host. Alternatives (runner env `FORGEJO_RUNNER_DEFAULT_ACTIONS_URL=https://github.com`, or pre-populating `cache.actions_dir`) work but couple every workflow to a runner-level config, defeating per-action portability. Paved-road convention: prefer the short form for `actions/*` and `docker/*` (mirrored, stable), use the fully-qualified `https://github.com/<owner>/<action>@<ref>` for anything else. Drift symptom: a workflow that worked on github-hosted runners fails its first run on Forgejo-hosted runner pods only at the unmirrored action step — earlier mirrored steps pass and obscure the cause.

### Tier-1 fitness function (per AgDR-0156)

Verification path = `.forgejo/workflows/` directory existence + workflows lint-pass via actionlint (per AgDR-0028). Tier 1 because absence of workflows directory = absence of CI entirely.

### Trip wires documented

- **Reopen GitHub Actions** ONLY if AgDR-0012 ever reverts to GitHub VCS — would re-trigger this AgDR cascade.
- **Reopen Gitea Actions** ONLY if Forgejo Actions diverges materially from `act_runner` ecosystem AND Gitea stays compatible — currently shared ecosystem, moot.
- **Reopen Woodpecker** ONLY if Forgejo Actions ships a major architectural regression — low probability.
- **Reopen GitHub-hosted runners as fallback** for the narrow edge case of macOS / Windows runners (we don't self-host these) IF a future workflow needs them — minor edge case, deferred.
- **Reopen if Forgejo Actions YAML compat regresses materially** below ~80% with GitHub Actions ecosystem.
- **Reopen autoscaler choice** if [garm](https://github.com/cloudbase/garm) (Cloudbase/Mercedes-Benz Tech) lands stable Forgejo support — Discussion #303 was open Feb 2026 with maintainer commitment but no implementation. If garm Forgejo support ships and matches KEDA in maintenance + Forgejo-side support + Discord/community presence, re-evaluate vs KEDA (especially for consumers that don't want a k3s dependency).
- **Multi-node k3s** when the consumer crosses the HA threshold (per AgDR-0153 §Trip wires : first paying customers, SLA implied). Single-node k3s → multi-node k3s is a config change, not a tool change ; KEDA continues to schedule `ScaledJob` instances across nodes. No re-decision needed here.
- **Disk pressure evicts the KEDA operator itself** — CI runners pull large images per Job; without [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md) kubelet imageGC tuning + [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) Docker volume prune timer, the node fills with stale images + orphan testcontainers volumes. Kubelet evicts KEDA, CI halts. This was the 2026-05-19 incident — adopt AgDR-0194 and AgDR-0195 alongside this AgDR or risk replaying it.

### Token budget

McKinley innovation tokens spent: **0** (transitive on AgDR-0012 Forgejo). Forgejo Actions is the first-party CI subsystem of the AgDR-0012-chosen forge; same Ansible-managed runner posture as AgDR-0102; same Docker isolation per AgDR-0099.

## Baseline & Deviations

**Baseline:** [Forgejo Actions user documentation](https://forgejo.org/docs/latest/user/actions/) + [`forgejo-runner` documentation](https://code.forgejo.org/forgejo/runner) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20250628181528/https://forgejo.org/docs/latest/user/actions/
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect                      | Baseline recommendation                                                                                                                         | Our choice                                                                                                            | Rationale                                                                                                                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workflow file location      | Forgejo Actions accepts both `.forgejo/workflows/` AND `.github/workflows/` (GitHub fallback)                                                   | `.forgejo/workflows/` exclusively as the canonical paved-road location                                                | Avoid ambiguity for migrators; signals "this is a Forgejo-native repo"                                                                                                                                        |
| Runner topology             | Forgejo runner docs cover both shared and self-hosted setups                                                                                    | Self-hosted `forgejo-runner` on OVH VPS exclusively (no Forgejo-hosted runner default)                                | Self-hosted posture per AgDR-0099/0100/0101/0102; zero per-minute cap; internal-network access for deploy jobs                                                                                                |
| Runner lifecycle            | Default runner config is persistent (long-lived runners reused across jobs)                                                                     | Ephemeral one-job-per-instance via Docker isolation                                                                   | Avoids persistent state contamination between PRs; security hardening                                                                                                                                         |
| Runner labels               | Forgejo docs leave labels to operator                                                                                                           | Paved-road convention: `self-hosted, linux, docker, ovh-eu` + env labels (`staging`, `prod-readonly`, `untrusted-pr`) | Mechanical workflow targeting; explicit untrusted-PR isolation surface                                                                                                                                        |
| Runner provisioning         | Forgejo runner docs show manual install / systemd unit                                                                                          | Provisioned exclusively via Ansible role (per AgDR-0102) on OpenTofu-managed VPS (per AgDR-0101)                      | Reproducible runner pool; drift-corrected by the same config-mgmt tool as the rest of the fleet                                                                                                               |
| Workflow scoping primitives | Forgejo / GHA docs document path filters, concurrency, cache, reusable workflows individually but do not prescribe their joint use in monorepos | Mandatory joint use of all four in pnpm-workspaces monorepos                                                          | Without these, monorepo CI either over-runs (every workflow on every push) or under-isolates (concurrency cancellations cross workspaces); the four primitives are the smallest set that solves both problems |

## Artifacts

- Workflows directory: `.forgejo/workflows/*.yml` in every paved-road repo
- Ansible role: `deploy/ansible/roles/forgejo-runner/` (per AgDR-0102)
- OpenTofu module: `deploy/forgejo/runners.tf` provisioning VPS for runner pool (per AgDR-0101)
- Runner hardening: documented in `docs/runbooks/forgejo-runner-hardening.md`
- Cross-references: AgDR-0012 (Forgejo VCS), AgDR-0101 (OpenTofu), AgDR-0099 (Docker), AgDR-0100 (Compose), AgDR-0102 (Ansible), AgDR-0105 (OVH Secret Manager secrets), AgDR-0106 (container registry — executed)

External sources:

- [Forgejo Actions blog (Feb 2023 — introduction)](https://forgejo.org/2023-02-27-forgejo-actions/)
- [Forgejo Actions user documentation](https://forgejo.org/docs/latest/user/actions/)
- [`forgejo-runner` GitHub repo](https://code.forgejo.org/forgejo/runner)
- [`nektos/act` (upstream act runner — Forgejo runner fork basis)](https://github.com/nektos/act)
- [GitHub Actions YAML compatibility matrix (community-tracked)](https://github.com/nektos/act#known-issues)
- [Dan McKinley — Choose Boring Technology](https://boringtechnology.club/)
- [pnpm — Continuous Integration](https://pnpm.io/continuous-integration)
- [GitHub Actions — Using concurrency](https://docs.github.com/en/actions/using-jobs/using-concurrency)
- [GitHub Actions — Triggering a workflow (path filters)](https://docs.github.com/en/actions/using-workflows/triggering-a-workflow#using-filters)
- [GitHub Actions — Caching dependencies to speed up workflows](https://docs.github.com/en/actions/using-workflows/caching-dependencies-to-speed-up-workflows)
- [GitHub Actions — Reusing workflows](https://docs.github.com/en/actions/using-workflows/reusing-workflows)
- [Forgejo Actions — runner configuration reference (`config.yml`, `container.options`)](https://forgejo.org/docs/latest/admin/actions/configuration/)
- [Docker — runtime options with Memory, CPUs, and GPUs (`--cpus`, `--memory`, `--memory-swap`)](https://docs.docker.com/engine/containers/resource_constraints/)
