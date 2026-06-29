---
id: AgDR-0196
timestamp: 2026-05-19T14:10:00Z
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
user_validated_date: 2026-05-19
user_validated_by: Gabriel
operational_surface:
  - tool: forgejo
    locator: "owner Packages page + gitea/packages volume size (du -sh)"
    inspect: "container version count / size growth — native cleanup rule missing, disabled or silently failing"
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/forgejo-container-registry-retention.md
---

# Forgejo container registry retention policy

> In the context of a Forgejo container registry accumulating 1.8GB per CI push, facing the storage-unbounded trip-wire from [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md), I decided to adopt Forgejo v11+ native cleanup rules (Keep 10 / 30d / semver preserve) + daily blob GC, to achieve closing the trip-wire with vendor-native primitives, accepting UI-only per-owner config (no IaC).

## Context

- The paved road uses Forgejo container registry as canonical per [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md). That AgDR explicitly trip-wired _"Skip retention policy (storage growth unbounded on VPS disk)"_ and listed retention values as "out of scope" for AgDR-0106 (delegated to a yet-to-be-written runbook).
- 2026-05-19 incident: 4 historical `ols-backend:<sha>` tags (1.88GB each = 7.5GB) plus 3 legacy `ols-backend-nestjs:*` tags (~5.7GB) accumulated on the Forgejo registry storage. Each CI push to `apps/api/**` adds another 1.88GB indefinitely.
- Research finding (2026-05-19): Forgejo v11+ ships **native per-owner cleanup rules** (UI: Settings → Packages → Cleanup Rules). Confirmed in [Forgejo packages docs](https://forgejo.org/docs/latest/user/packages/) and source ([codeberg.org/forgejo/forgejo](https://codeberg.org/forgejo/forgejo/src/tag/v11.0.1/services/packages/cleanup/cleanup.go)). The mechanism was assumed-missing in AgDR-0106 (drafted 2026-03) but exists in the version we run (v15.0.2 since 2026-05-18).
- **2026-06-12 recurrence (OLS)**: the rule decided here had never been configured in the UI — 258 container versions / 31 GB accumulated (and were multiplied inside the AgDR-0089 restic repo, since fixed by excluding registry blobs from backups). The `mechanism: manual checklist` verification did not catch it; this rewrite adds the `operational_surface` above so the /sweep inventory watches the registry instead of relying on a human re-reading a checklist. Remediation was a one-shot API purge (keep in-use + 3 most recent per package); any consumer-side stopgap cron MUST be removed once the native rule is configured — the script approach stays a rejected option.
- Industry baseline confirms convergent patterns: AWS ECR lifecycle policies + Harbor retention rules + Google Artifact Registry cleanup policies all use the same primitives (Keep most recent N, expire after X days, regex preserve/delete).

## Options Considered

| Option                                                                                                                | Pros                                                                                                                                      | Cons                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Forgejo native cleanup rules (Keep 10 / 30d / semver preserve) + `[cron.cleanup_packages]` daily blob GC (chosen)** | Vendor-native (Forgejo v11+); per-owner granularity; matches Harbor / ECR / GAR patterns; preserves semver releases; zero new ops surface | UI-only config per-owner (no Terraform provider 2026-05); manual setup per owner; not yet idiomatic since paved-road predates Forgejo v11 cleanup rules                                              |
| Custom cron + script calling Forgejo API `DELETE /api/v1/packages/...`                                                | Codified in repo (auditable IaC); CI-tested                                                                                               | Reinvents what Forgejo now ships natively; adds a script to maintain; PAT scope management; Forgejo OCI `DELETE /v2/<name>/manifests/<digest>` is reportedly incomplete (issue go-gitea/gitea#32053) |
| `snok/container-retention-policy` GitHub Action                                                                       | Battle-tested community pattern                                                                                                           | Built for GHCR which has no native retention; less idiomatic for Forgejo which does                                                                                                                  |
| Run `registry garbage-collect` on Forgejo host directly                                                               | Low-level fix                                                                                                                             | Forgejo's `[cron.cleanup_packages]` already orchestrates this; rerunning manually is redundant                                                                                                       |
| Migrate to Harbor / GitLab CR with native retention UI                                                                | Mature retention features                                                                                                                 | Clashes with AgDR-0106 (Forgejo canonical); registry migration is multi-week ops; out of scope unless Forgejo retention fails                                                                        |
| Status quo (no retention)                                                                                             | No work                                                                                                                                   | The trip-wire scenario from AgDR-0106 exactly — what just happened 2026-05-19                                                                                                                        |

## Decision

Chosen: **Forgejo v11+ native per-owner cleanup rules + `[cron.cleanup_packages]` admin-side daily blob GC**, because (1) the mechanism is vendor-native and ratified upstream — adopting it is standard-adoption, not synthesis; (2) AWS ECR + Harbor + Google Artifact Registry all converge on the same primitives (Keep most recent N, expire after X days, regex preserve), so the Forgejo UI fields directly match industry baseline; (3) values N=10, X=30d, preserve regex `^v\d+\.\d+\.\d+$` are conservative defaults aligned with Harbor's reference config — enough rollback depth for a 4-associate paved road, enough churn pressure relief; (4) `[cron.cleanup_packages]` admin schedule reclaims blob storage after manifests are unlinked — daily cadence with 24h `OLDER_THAN` grace; (5) the only gap (UI-only config, no IaC) is a Forgejo feature request, not a paved-road problem — track via checklist until upstream ships Terraform exposure.

## Consequences

### Configuration locations

**Per-owner cleanup rules** (Forgejo UI, must be set for every org/user publishing images):

- Settings → Packages → Cleanup Rules → New Rule
- `Type: container`
- `Apply pattern to full package name: true`
- `Keep the most recent: 10`
- `Remove versions older than: 30 days`
- `Keep versions matching: ^v\d+\.\d+\.\d+$`
- `Enabled: true`

**Admin-side blob GC** (`/etc/forgejo/app.ini`, synced via Ansible per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md)):

```ini
[cron.cleanup_packages]
ENABLED = true
SCHEDULE = @daily
OLDER_THAN = 24h
```

**Always preserved by Forgejo** (no config needed):

- The `latest` tag (Forgejo built-in protection — confirmed in source `services/packages/cleanup/cleanup.go`).

### Trip wires

- **Forgejo upgrade exposes cleanup rules via Terraform / API IaC** — replace the manual checklist with Terraform `forgejo` provider config. Tracking upstream provider releases.
- **Rollback past 30d fails because image was pruned** — the rollback target was tagged with a non-semver pattern (`v1.0.0-rc1`, `v1.0.0+sha.abc`). Adjust the preserve regex or stop using non-semver tags for releases.
- **Registry growth recurs > 5GB/week** — rules are too lenient. Tighten to Keep 5 + 14d.
- **Forgejo v15+ ships breaking change to cleanup rule schema** — revalidate against current docs at next major version bump.

### What this AgDR does NOT cover

- **Node-side image cache** (k3s containerd) — kubelet imageGC, [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md).
- **Docker host volumes** (testcontainers leaks, buildx state) — systemd timer, [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md).
- **Forgejo Actions artifacts retention** (the build artifacts stored separately from container images) — separate Forgejo feature, separate AgDR if it becomes a problem.

### Token budget

McKinley innovation tokens spent: **0**. Forgejo cleanup is a built-in feature; we adopt vendor defaults aligned with Harbor / ECR / GAR conventions.

## Baseline & Deviations

**Baseline:** [Forgejo — Packages documentation (Cleanup Rules)](https://forgejo.org/docs/latest/user/packages/) + [Forgejo — Configuration Cheat Sheet (`[cron.cleanup_packages]`)](https://forgejo.org/docs/latest/admin/config-cheat-sheet/) — **Accessed:** 2026-05-19
**Archived:** https://web.archive.org/web/20260606063914/https://forgejo.org/docs/latest/user/packages/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Per-owner cleanup rule mechanism (Forgejo UI) is configured exactly as documented — `Enabled`, `Type: container`, `Apply pattern to full package name`, `Keep the most recent`, `Remove versions older than`, `Keep/Remove versions matching` — no custom modifications.
- `[cron.cleanup_packages]` admin section uses the documented keys `ENABLED`, `SCHEDULE`, `OLDER_THAN` with vendor-recommended values (daily schedule, 24h older-than grace).
- The `latest` tag preservation is a Forgejo source-code invariant (`services/packages/cleanup/cleanup.go`) that we rely on without modification.

## Artifacts

- Checklist: `fragments/checklists/forgejo-container-registry-retention.md`
- Production deployment paths: Forgejo admin DB (UI-configured per-owner) + `/etc/forgejo/app.ini` (synced via Ansible per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md))
- Cross-refs: closes the 2026-05-19 incident jointly with [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md) (node-side) and [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) (host-Docker side); materializes the trip-wire from [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md) §Trip-wires "Skip retention policy"; PR-review enforcement via [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md).

External sources:

- [Forgejo — Packages documentation](https://forgejo.org/docs/latest/user/packages/)
- [Forgejo — Configuration Cheat Sheet](https://forgejo.org/docs/latest/admin/config-cheat-sheet/)
- [Forgejo source — services/packages/cleanup/cleanup.go (v11.0.1)](https://codeberg.org/forgejo/forgejo/src/tag/v11.0.1/services/packages/cleanup/cleanup.go)
- [Gitea API reference (Forgejo inherits)](https://docs.gitea.com/api/1.26/)
- [OCI Distribution Specification](https://distribution.github.io/distribution/spec/api/)
- [AWS ECR — Lifecycle policy parameters](https://docs.aws.amazon.com/AmazonECR/latest/userguide/lifecycle_policy_parameters.html)
- [Harbor — Tag retention rules](https://goharbor.io/docs/2.0.0/working-with-projects/working-with-images/create-tag-retention-rules/)
- [Google Artifact Registry — Cleanup policy overview](https://docs.cloud.google.com/artifact-registry/docs/repositories/cleanup-policy-overview)
- [GitHub community — GHCR retention discussion #50123](https://github.com/orgs/community/discussions/50123)
