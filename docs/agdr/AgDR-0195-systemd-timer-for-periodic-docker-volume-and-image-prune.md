---
id: AgDR-0195
timestamp: 2026-05-19T14:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-19
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/systemd/docker-prune.timer
    sha256: 2669d6f0f35f6f1a760ad65f77c3eb5d4348a3c919c726ef35329039b968ddbb
---

# systemd timer for periodic Docker volume + image prune

> In the context of a paved-road host running Docker Compose ([AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)) alongside k3s, facing 79 orphan testcontainers volumes accumulating 157GB before the 2026-05-19 disk-pressure incident, I decided to ship a weekly systemd timer running `docker volume prune -af` with a `paved-road.keep=true` label safety net, to achieve hands-off Docker housekeeping, accepting that production volumes must carry the label to survive.

## Context

- Docker explicitly does NOT garbage-collect volumes automatically. Vendor quote: _"Volumes are never removed automatically, because to do so could destroy data."_ — [docs.docker.com/engine/manage-resources/pruning](https://docs.docker.com/engine/manage-resources/pruning/)
- testcontainers (Jest integration tests) creates ephemeral Postgres volumes per test run; if the runner Job crashes before `afterAll(container.stop())`, the volume leaks. On the 2026-05-19 incident, 11 Failed runner Jobs over 12h produced 79 orphan volumes consuming 157GB out of a 296GB disk.
- Kubelet imageGC ([AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md)) cleans the k3s containerd side. It does NOT touch host Docker's `/var/lib/docker/volumes`. The two subsystems are independent.
- No vendor / CIS / standards-body recommendation exists for periodic Docker prune cadence — the choice is local.

## Options Considered

| Option                                                                                      | Pros                                                                                                                                                                           | Cons                                                                                                                                              |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Weekly systemd timer + `volume prune -af --filter label!=paved-road.keep=true` (chosen)** | Hands-off; freedesktop canonical `OnCalendar=weekly` + `Persistent=true`; label safety net protects production volumes by convention; journalctl audit trail; survives reboots | Production volumes MUST carry `paved-road.keep=true` label in compose; oversight = data loss; weekly cadence may be too slow on extreme CI bursts |
| cron + bash script                                                                          | POSIX-portable                                                                                                                                                                 | Weaker logging vs journald; manual catch-up logic; lockfile dance                                                                                 |
| Daily cadence                                                                               | Catches up faster                                                                                                                                                              | More I/O for minimal extra reclaim at our scale (4-associate paved-road)                                                                          |
| Disk-pressure-triggered prune                                                               | Cleans exactly when needed                                                                                                                                                     | No documented pattern; would require custom udev / inotify watcher + alerting; over-engineered                                                    |
| Run `volume prune` (no `-a`)                                                                | Safer — only anonymous volumes deleted                                                                                                                                         | testcontainers and buildx use named volumes (hash-prefixed) — `-a` is required to catch them                                                      |
| Drop volume prune, rely on kubelet                                                          | Single cleanup mechanism                                                                                                                                                       | Kubelet doesn't see Docker volumes; this is exactly what failed 2026-05-19                                                                        |
| Disable testcontainers (drop integration tests)                                             | No leaks possible                                                                                                                                                              | Loses test coverage; not a fix, an evasion                                                                                                        |

## Decision

Chosen: **weekly systemd timer (Sun 03:00) running `docker image prune --filter until=168h` + `docker container prune --filter until=24h` + `docker volume prune -af --filter "label!=paved-road.keep=true"`**, because (1) Docker provides no built-in volume GC by design (data-loss prevention) — operator-scheduled cleanup is the canonical pattern per vendor docs; (2) systemd.timer with `OnCalendar=weekly` + `Persistent=true` is the freedesktop-canonical shape (man7 systemd.timer(5)) and gives us journald audit trail; (3) the `paved-road.keep=true` label convention turns the `-af` risk into a small documented contract — production volumes carry the label in their compose `volumes:` block, ephemeral volumes (testcontainers, buildx cache) don't; (4) weekly is the floor that catches incidents in time (testcontainers leaks accumulate over weeks, not hours) and the ceiling that minimizes I/O churn; (5) zero new infrastructure — systemd is already on every Linux host.

## Consequences

### systemd units

The decision ships as 2 files in `templates/deploy/systemd/`:

- `docker-prune.service` — oneshot, executes the 3 prunes + logs `df -h /` to `/var/log/docker-prune.log`
- `docker-prune.timer` — `OnCalendar=Sun *-*-* 03:00:00` + `Persistent=true` + `RandomizedDelaySec=30min`

### Production deployment

```
sudo cp docker-prune.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now docker-prune.timer
sudo systemctl list-timers docker-prune  # verify next trigger
```

### Label convention

Every production volume in every compose stack MUST carry the `paved-road.keep=true` label:

```yaml
volumes:
  postgres-data:
    labels:
      paved-road.keep: 'true'
```

Reviewers MUST reject compose changes that add a new named volume without the label. Listed as a checklist item in [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) PR review process.

### Trip wires

- **Disk pressure recurs between weekly runs** — switch to `OnCalendar=daily *-*-* 03:00:00`. The 2026-05-19 incident accumulated 157GB in ~weeks of testcontainers leaks; weekly catches that scale comfortably. If we hit a runaway leak (e.g. testcontainers misconfig spawning 100 containers/min), daily is the next step.
- **Multi-host fleet** — `RandomizedDelaySec=30min` is forward-looking. Single-VPS today.
- **A named volume gets accidentally pruned** — the `paved-road.keep=true` label was missing from its compose definition. Recovery: restore from [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) restic backup. The label gate is convention, not crypto.
- **BuildKit cache growth** — `docker buildx prune` is separate; not handled here. If BuildKit cache becomes top consumer, add a 4th `ExecStart=` line. Out of scope v1.

### What this AgDR does NOT cover

- **kubelet image GC** — the k3s containerd side is [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md).
- **Forgejo registry retention** — upstream image storage cleanup is [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md).
- **Persistent Volumes / PVCs in k3s** — `persistentVolumeReclaimPolicy` subsystem, separate.

### Token budget

McKinley innovation tokens spent: **0**. systemd is on every Linux host; `docker volume prune` is a vendor-documented CLI command; the label convention reuses Docker's existing label engine.

## Baseline & Deviations

**Baseline:** [systemd.timer(5) manpage](https://www.man7.org/linux/man-pages/man5/systemd.timer.5.html) + [Docker pruning overview](https://docs.docker.com/engine/manage-resources/pruning/) — **Accessed:** 2026-05-19
**Archived:** https://web.archive.org/web/20260522225155/https://docs.docker.com/engine/manage-resources/pruning/
**SourceTier:** standards-body (systemd is freedesktop upstream) + vendor-docs (Docker)
**Alignment:** Partial

**Deviations:**

| Aspect                    | Baseline recommendation                                                                  | Our choice                                                    | Rationale                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Volume prune flag         | Docker default = anonymous volumes only                                                  | `--all/-a` flag (named volumes too)                           | testcontainers + buildx use named volumes; default behavior leaves the actual leak class untouched                                       |
| Volume retention strategy | Docker provides no built-in retention; no vendor recommendation on cadence               | Label-based opt-out (`paved-road.keep=true`) + weekly cadence | No standards body has tackled this granularity — the label convention + cadence are paved-road forced-synthesis                               |
| Cadence                   | systemd manpage shows `weekly` and `daily` as shorthand examples; no opinionated default | Weekly Sun 03:00 + 30min random delay                         | Community examples (bitExpert, shey.ca) split between daily and weekly; weekly is sufficient for our 4-associate scale and minimizes I/O |
| Persistent flag           | Defaults to `false` per systemd.timer(5)                                                 | `true`                                                        | If the VPS is offline at 03:00 Sunday, run on next boot. Matches AgDR-0089 restic backup pattern.                                        |

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesize the cadence + label policy locally:

- **[CIS Docker Benchmark v1.5](https://www.cisecurity.org/benchmark/docker)** (standards-body) — covers daemon hardening, image/build, runtime, swarm. No volume-prune retention recommendation.
- **[Docker pruning docs](https://docs.docker.com/engine/manage-resources/pruning/)** (vendor-docs) — documents the CLI commands but explicitly leaves cadence + filter policy to the operator.
- **[ArchWiki — systemd/Timers](https://wiki.archlinux.org/title/Systemd/Timers)** (community-repo) — documents the canonical OnCalendar + Persistent shape but no cadence prescription for Docker housekeeping specifically.

Verdict: synthesis is forced; mechanism (systemd timer + `docker volume prune -af`) is vendor-canonical, cadence (weekly Sun 03:00) and label convention (`paved-road.keep=true`) are paved-road-specific locally invented.

## Artifacts

- systemd service unit: `templates/deploy/systemd/docker-prune.service`
- systemd timer unit: `templates/deploy/systemd/docker-prune.timer`
- Production deployment path: `/etc/systemd/system/docker-prune.{service,timer}` (synced via Ansible per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md))
- Cross-refs: closes 2026-05-19 incident jointly with [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md) (kubelet side) and [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md) (registry side); related to [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md) §Trip-wires "Skip retention policy"; PR-review convention enforced via [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md).

External sources:

- [systemd.timer(5) — man7.org](https://www.man7.org/linux/man-pages/man5/systemd.timer.5.html)
- [systemd.time(7) — man7.org](https://www.man7.org/linux/man-pages/man7/systemd.time.7.html)
- [Docker — pruning overview](https://docs.docker.com/engine/manage-resources/pruning/)
- [Docker — `docker volume prune` reference](https://docs.docker.com/reference/cli/docker/volume/prune/)
- [CIS Docker Benchmark](https://www.cisecurity.org/benchmark/docker)
- [bitExpert — Docker prune via systemd](https://blog.bitexpert.de/blog/docker_prune_systemd)
- [shey.ca — Daily Docker Prune with Systemd](https://shey.ca/2025/04/10/daily-docker-prune-with-systemd.html)
- [ArchWiki — systemd/Timers](https://wiki.archlinux.org/title/Systemd/Timers)
