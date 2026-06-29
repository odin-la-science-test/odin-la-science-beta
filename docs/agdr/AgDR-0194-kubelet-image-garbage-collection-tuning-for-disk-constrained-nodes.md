---
id: AgDR-0194
timestamp: 2026-05-19T13:50:00Z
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
    config: templates/deploy/k3s/config.yaml
    sha256: be1d562ad1f5bb94eaa476bf7ee2eae45c7a680b2110a4ddb6883d11eb74c541
---

# Kubelet image garbage collection tuning for disk-constrained single-node VPS

> In the context of a disk-constrained single-node k3s VPS with churny CI image pulls, facing kubelet's default 85/80 imageGC firing too late (KEDA itself evicted in 2026-05-19 incident), I decided to tune kubelet to 70/60 thresholds in `/etc/rancher/k3s/config.yaml` (168h max-age deferred to KubeletConfiguration drop-in migration), to achieve cleanup before disk pressure, accepting more aggressive image churn.

## Context

- The paved road runs a single-node k3s VPS (per [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) — KEDA spawns ephemeral Forgejo runners as k8s Jobs).
- Each CI build pushes a 1.8GB backend image to the Forgejo container registry ([AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md)); runners pull these images on the node.
- Kubelet defaults (Kubernetes v1.36) only start GCing images when disk usage crosses **85%**. On a 296GB disk filling at ~20GB/week from CI image churn, this means several weeks of accumulation before any cleanup — and the cleanup only fires once disk is _already_ dangerously full.
- 2026-05-19 incident: production disk reached 93%, kubelet `DiskPressure: True`, KEDA operator evicted (`ContainerStatusUnknown`), 8+ CI workflow runs stuck in `waiting`, no deploy possible. Root cause was 157GB of orphan testcontainers volumes + 14GB of unused images that the 85% trigger never fired on (volumes are not kubelet's concern; that's [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md)). Image-side, the 14GB of unused images sat untouched because the 85% threshold was hit only after volumes had already pushed the disk past it.

## Options Considered

| Option                                                               | Pros                                                                                                                                               | Cons                                                                                                                                               |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **70/60 thresholds (chosen; 168h `imageMaximumGCAge` deferred to a KubeletConfiguration drop-in)**             | Proactive cleanup before disk pressure cascade; max-age (once enabled) catches stale-but-not-LRU images; Platform9 + AWS re:Post recommend for image-churny nodes | Slightly more I/O from frequent image deletion; LRU images deleted within a week even if disk is healthy once max-age lands                                           |
| Kubernetes defaults (85/80, no max-age)                              | Zero config; vendor default                                                                                                                        | The 2026-05-19 incident proved this is too late on a 296GB single-node VPS with CI churn; KEDA itself gets evicted before kubelet rescues the disk |
| 60/50 thresholds (more aggressive)                                   | Earlier cleanup                                                                                                                                    | Trips on every image pull during a build burst; risks deleting an image while a container is still being created                                   |
| Disable imageGC entirely + cron-based cleanup                        | Single source of truth for cleanup cadence                                                                                                         | Loses kubelet's "delete LRU until below threshold" semantics; cron would have to reimplement; couples node hygiene to ops cron health              |
| Move CI runners off the prod node (separate k3s cluster for runners) | Isolates image churn from prod services                                                                                                            | Defers the cost (we now need 2x k3s clusters, doubles infra); doesn't solve the single-disk problem if both clusters share the host                |

## Decision

Chosen: **70/60 imageGC thresholds + 168h max-age in `/etc/rancher/k3s/config.yaml`**, because (1) the 2026-05-19 incident demonstrated that vendor defaults (85/80) are too late on a disk-constrained VPS with CI churn — kubelet GC only fires when disk pressure already evicts KEDA itself; (2) Platform9 + AWS re:Post both recommend lowering thresholds on image-churny EKS nodes (vendor-blog convergence); (3) `imageMaximumGCAge: 168h` (Kubernetes 1.32+ GA) catches the failure mode where an image is "least-recently-used but not actually used in 6 months" — kubelet would normally wait until the 85% threshold trips to consider it, which is too late; (4) zero new infrastructure — this is a 4-line kubelet-arg block in an existing k3s config file we already manage.

## Consequences

### k3s config

The change ships in `templates/deploy/k3s/config.yaml`:

```yaml
kubelet-arg:
  - 'image-gc-high-threshold=70'
  - 'image-gc-low-threshold=60'
  - 'minimum-image-ttl-duration=2m'
```

(The `image-maximum-gc-age=168h` recommendation from research is deferred — see Trip wires below.)

Apply via `sudo systemctl restart k3s` after editing the file. Kubelet picks up the new args from k3s's wrapper.

### Operational behavior

- Kubelet polls disk usage every 5 minutes (default `--housekeeping-interval`).
- When disk crosses **70%**, kubelet starts deleting LRU unused images until back to **60%**.
- `minimum-image-ttl-duration: 2m` prevents kubelet from deleting an image while a pod is actively pulling it (vendor default; left explicit for documentation).
- `imageMaximumGCAge` remains at default `0s` (disabled) on the current k3s `kubelet-arg` path — deferred to KubeletConfiguration drop-in migration (see Trip wires).

### Trip wires

- **Multi-node k3s migration** — if we add a second node, this config must replicate on every kubelet (k3s config.yaml is server-only; agent nodes have their own `/etc/rancher/k3s/agent.yaml`).
- **Disk size change** — if the VPS disk grows past 1TB, 70/60 may be too aggressive; reassess.
- **Image size shrinkage** — if backend images drop below 500MB (e.g. via paved-road [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) optimization), the 168h max-age becomes less critical; keep but document the reduced impact.
- **Build cache growth via BuildKit** — kubelet's imageGC does NOT touch BuildKit cache (separate `/var/lib/docker/buildkit`). If BuildKit cache becomes the top consumer, that's a separate ops concern (related but distinct from this AgDR).
- **`imageMaximumGCAge` deferred** — the 168h max-age recommended by Platform9 + AWS re:Post is GA in Kubernetes 1.32+ but **not exposed via `kubelet-arg`** in k3s v1.35.4 (rejected at startup with `unknown flag: --image-maximum-gc-age`, verified live 2026-05-19). The setting requires a full KubeletConfiguration drop-in at `/var/lib/rancher/k3s/agent/etc/kubelet.conf.d/`. Defer the drop-in migration until a second kubelet override justifies the extra file — for now, the 70/60 thresholds alone catch the failure mode (the 2026-05-19 incident would have triggered cleanup at 70% well before disk pressure evicted KEDA at 93%). Reassess in 6 months or sooner if a stale-but-not-LRU image leak recurs.

### What this AgDR does NOT cover

Explicit boundary statement (cross-refs to the other two AgDRs closing the 2026-05-19 incident):

- **Docker volumes** — kubelet has no concept of Docker volumes. Volume cleanup is [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) (systemd timer for `docker volume prune`).
- **Forgejo registry storage** — the upstream image storage on the registry side is [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md) (Forgejo native cleanup rules). Kubelet only touches the local node's `/var/lib/rancher/k3s/agent/containerd`.
- **Persistent Volumes / PVCs** — governed by `persistentVolumeReclaimPolicy` (`Retain` / `Delete` / `Recycle`), separate subsystem. Out of scope here.

### Token budget

McKinley innovation tokens spent: **0**. Kubelet imageGC is a built-in subsystem with documented arguments; we tune existing knobs in an existing config file.

## Baseline & Deviations

**Baseline:** [Kubernetes — Container image garbage collection](https://kubernetes.io/docs/concepts/architecture/garbage-collection/#container-image-garbage-collection) + [k3s — Configuration Options](https://docs.k3s.io/installation/configuration) — **Accessed:** 2026-05-19
**Archived:** https://web.archive.org/web/20260505113537/https://kubernetes.io/docs/concepts/architecture/garbage-collection/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect                        | Baseline recommendation               | Our choice     | Rationale                                                                                                                                                                                                                                                                       |
| ----------------------------- | ------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `imageGCHighThresholdPercent` | 85 (vendor default, Kubernetes v1.36) | 70             | Vendor default is calibrated for managed multi-node clusters with large disks; on a 296GB single-node VPS with 1.8GB CI image churn, 85% is reached only after KEDA itself is evicted (2026-05-19 incident). Platform9 + AWS re:Post both recommend ≤70 for image-churny nodes. |
| `imageGCLowThresholdPercent`  | 80 (vendor default)                   | 60             | Larger cleanup band (10 percentage points instead of 5) reduces oscillation — kubelet won't trip immediately after a cleanup pass.                                                                                                                                              |
| `imageMaximumGCAge`           | 0s (disabled by vendor default)       | 0s (unchanged — 168h deferred) | k3s rejects this flag on the current `kubelet-arg` path (verified 2026-05-19), so it stays at the vendor default `0s`; the 168h target is deferred to a KubeletConfiguration drop-in migration (see Trip wires). Rationale for the eventual 168h: week-old images on a churning CI pipeline are reliable "not coming back" signal. GA in Kubernetes 1.32.                                                                         |
| `imageMinimumGCAge`           | 2m (vendor default)                   | 2m (unchanged) | Vendor default; kept explicit in config for documentation. Prevents race with in-flight pulls.                                                                                                                                                                                  |

## Artifacts

- k3s server config: `templates/deploy/k3s/config.yaml`
- Production deployment path: `/etc/rancher/k3s/config.yaml` (synced via Ansible per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md))
- Cross-refs: closes the 2026-05-19 incident jointly with [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) (volume side) and [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md) (registry side); referenced by [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) §gotcha (KEDA evict risk without this tuning); related to [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md) §Trip-wires "Skip retention policy".

External sources:

- [Kubernetes — Container image garbage collection](https://kubernetes.io/docs/concepts/architecture/garbage-collection/#container-image-garbage-collection)
- [Kubernetes — KubeletConfiguration v1beta1 API reference](https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/)
- [Kubernetes — Node-pressure Eviction](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/)
- [k3s — Configuration Options](https://docs.k3s.io/installation/configuration)
- [k3s — Server CLI reference](https://docs.k3s.io/cli/server)
- [Platform9 — Tuning kubelet GC & eviction thresholds](https://platform9.com/kb/kubernetes/tunning-kubelet-gc-eviction-thresholds-devicemapper)
- [AWS re:Post — EKS worker node image cache](https://repost.aws/knowledge-center/eks-worker-nodes-image-cache)
- [k3s issue #10399 — kubelet-arg config gotcha](https://github.com/k3s-io/k3s/issues/10399)
