---
title: 'Encryption at rest — LUKS2 data volume migration plan'
description: 'Migration plan + DR runbook to implement AgDR-0234 (LUKS2/dm-crypt encryption at rest) on the prod data volume. PLAN ONLY — PO review gates every real action.'
last_updated: '2026-06-18'
audience: 'operator'
status: 'draft'
agdr_refs:
  [
    'AgDR-0234',
    'AgDR-0132',
    'AgDR-0105',
    'AgDR-0102',
    'AgDR-0087',
    'AgDR-0088',
    'AgDR-0089',
    'AgDR-0090',
    'AgDR-0136',
    'AgDR-0133',
  ]
tracks_issue: 481
---

# Encryption at rest — LUKS2 data volume migration plan

> **STATUS: EXECUTED on prod 2026-06-18** (PO-approved window). The data volumes
> (`/var/lib/docker/volumes`) are now LUKS2-encrypted; `overlay2` images stay plaintext
> (rebuildable — the §1 headroom note). Unattended OKMS auto-unlock **proven across a real
> reboot**, docker fail-closed behind it, fitness PASS, data integrity verified. The scope
> landed on the **volumes** dir rather than the whole data-root because the single disk
> (109 G data / 115 G free) could not hold a whole-root copy safely (≈3 G peak); the §1
> "MAY leave rebuildable on the plaintext root" path was taken. Re-run gotcha: prod had no
> `rsync` pre-installed.
>
> Original plan + DR for [issue #481](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/481)
> follows; every destructive step was PO-gated per `AGENTS.local.md` (SSH-prod override).

## 0. Why this is a runbook, not a new AgDR

The architecture decision is **already executed**: [AgDR-0234](../agdr/AgDR-0234-encryption-at-rest-luks-volume-encryption.md)
fixes the mechanism (**LUKS2/dm-crypt, AES-256-XTS-plain64**) and the layer (the
data-bearing volume holding PGDATA + WAL + temp + object data), key sourced at boot from
the secrets manager. AgDR-0234 §Decision explicitly defers "the cryptsetup parameters,
crypttab/systemd-cryptsetup unit, key-fetch hook… rotation runbook" to **"the runbook…
at implementation time"** and names a "DR runbook (break-glass keyfile in offline
escrow)". This file is that runbook. It refines the implementation space 0234 already
opened — not a new architecture decision — so **no `/decide` AgDR is warranted**.

## 1. Scope & threat model (inherited from AgDR-0234)

**In scope:** at-rest encryption of the **Docker data-root** (`/var/lib/docker`). On this
single-root-partition VPS that whole data-root **is** the one "data-bearing volume" of
AgDR-0234 §Decision. It contains every Docker named volume; the AgDR's explicitly-named
targets are `ols_postgres_data` (PGDATA incl. WAL + temp) and
`ols-seaweedfs_seaweedfs_volume` (SeaweedFS object-storage payloads = the AgDR's
"object-storage data path"), plus — by the AgDR's broader "data-bearing host volume"
reading — `ols_forgejo_data` (git repos + package registry) and the Valkey / observability
volumes; and `/opt/ols/` runtime config. Because the encrypted unit is the **entire**
data-root (§3 + §6.2 move Docker's `data-root` onto it), colocated **rebuildable** stores
ride along incidentally — image layers under `overlay2` (~17 G, rebuilt from CI) and
`ols-llm_ollama_models` (~11 G public model weights). These ~28 G are **not** required by
AgDR-0234 and MAY be left on the plaintext root to shrink the encrypted volume's
footprint (and the cutover) if headroom demands (§6.2 sizing).

**Threat defended:** decommissioned/stolen disk, RMA'd drive, snapshot/volume
exfiltration, lost backup media. **NOT defended:** a live remote compromise of the
running host — no at-rest scheme protects a _mounted_ volume (AgDR-0234 §Context). This
is additive defense in depth, not a replacement for authz
([AgDR-0135](../agdr/AgDR-0135-casl-postgres-rls-as-authorization-stack.md)) or CIS
hardening ([AgDR-0132](../agdr/AgDR-0132-infrastructure-hardening-cis-benchmarks.md)).

**OUT of scope (already encrypted at rest by independent keys — unchanged):** WAL-G
([AgDR-0087](../agdr/AgDR-0087-wal-g-as-physical-backup-pitr.md)), pg_back
([AgDR-0088](../agdr/AgDR-0088-pg-back-as-logical-backup-companion.md)), restic
([AgDR-0089](../agdr/AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)),
SeaweedFS SSE-S3 ([AgDR-0090](../agdr/AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)),
per-tenant crypto-shred DEK ([AgDR-0136](../agdr/AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)).

## 2. Current reality (re-verify read-only at execution time)

Single OVH **VPS**, single root partition, Docker Compose under `/opt/ols/`
([deployment topology](../architecture/deployment.md)). Facts below were reported by
prior investigation on #481 and are treated as **assumptions to re-verify with
read-only commands** at execution time — this plan ran nothing against prod:

- Single root partition; all Docker named volumes under the default data-root on one disk.
- **OKMS is already live in prod** — `OVH_SECRET_MANAGER_ADDR` set, mTLS certs under
  `/opt/ols/okms/`, the backend fetches app secrets at boot over OKMS mTLS
  ([AgDR-0105](../agdr/AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)).
  **The boot-time key-delivery channel AgDR-0234 needs already exists and works.**
- OVH Block Storage (attachable encrypted volume) is **not** on the VPS product line.

> Read-only re-verification (safe, PO-gated SSH): `lsblk -o NAME,FSTYPE,SIZE,TYPE,MOUNTPOINT`,
> `findmnt /var/lib/docker`, `docker info --format '{{.DockerRootDir}}'`,
> `ls -l /opt/ols/okms/`, `restic snapshots`. These read state only.

## 3. Method — host-side encrypted data volume (no reinstall, no rescue)

Three paths were considered. **The earlier issue-thread framing ("reinstall the VPS
encrypted-from-first-boot") is superseded** by two grounded facts: (a) AgDR-0234's scope
is the _data volume_, **not the OS root**; (b) OVH VPS offers **no supported
LUKS-at-install template** (rescue mode exists, but an encrypted install needs the
unsupported rescue+QEMU/ISO route — [OVH VPS rescue docs](https://docs.ovhcloud.com/en/guides/bare-metal-cloud/virtual-private-servers/rescue)).
So we don't need OVH to encrypt anything; we provision the encrypted data volume
**ourselves, on the running host**.

| Path                                                                                                     | Summary                                                                                                                                                          | Verdict                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A — in-place full-root `cryptsetup reencrypt`** (rescue + reencrypt + `dropbear-initramfs` SSH-unlock) | Encrypts the existing root partition in place                                                                                                                    | **Rejected.** `cryptsetup-reencrypt(8)`: _"destructive… cannot be reverted… ALWAYS BE SURE YOU HAVE RELIABLE BACKUP"_ — unrecoverable mid-failure on the only boot disk; standing dropbear-unlock-every-reboot tax         |
| **B — full reinstall encrypted-from-first-boot**                                                         | Clean OS install with FDE                                                                                                                                        | **Rejected for this VPS.** No supported LUKS-at-install template; needs the unsupported rescue+QEMU/ISO trick. Out of proportion for data-volume scope                                                                     |
| **C — host-side encrypted data volume** (CHOSEN)                                                         | Ansible creates a **LUKS2 container** on the host, unlocked **post-boot by a systemd unit** against the already-live OKMS, with Docker's data-root moved onto it | **Chosen.** No OVH-installer dependency, no rescue, no reinstall, no dropbear; matches AgDR-0234's "data-bearing volume" scope exactly; **additive & non-destructive** (build alongside, cut over only after verification) |

**Why now, and why Path C is sufficient now.** Encryption at rest defends a _stolen
disk_; it cannot retroactively protect plaintext that was already written to the SSD
(wear-leveling defeats secure-erase of historical sectors). The decisive point: **at 0
users there is no real personal/RGPD plaintext on the disk yet.** Doing this _before_
real data lands means there is no sensitive history to leave behind — so the host-side
container (which doesn't wipe the disk) gives a _clean_ at-rest guarantee for all data
written from cutover onward. This is exactly why the issue defers it to the **pre-beta
infra-hardening window** and why a fresh-disk reinstall is unnecessary here.

> **Re-eval trigger (AgDR-0234):** when OLS moves to a host that supports encrypted
> install (dedicated server, public-cloud instance + encrypted block storage, or k3s +
> the CSI `-luks` storage class), prefer native partition / LVM-on-LUKS over the
> container-file. On this single-disk VPS, a host-side LUKS2 **container file** (or a
> dedicated partition if a future reinstall lays one out) is the pragmatic layer — it
> still surfaces as a `crypt` device to `lsblk`, satisfying the §5A-3 fitness check.

## 4. What is on the one disk: reproducible vs preserved

| Asset                                                 | Status                                                                                                                                                                                                                                | Action at cutover                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `postgres_data` (app DB)                              | **Reproducible** — migrations + seed in repo                                                                                                                                                                                          | Re-seed on the encrypted volume                                                                                                                                                                                                                                                                                                                                                                                          |
| ViroDB dataset                                        | **Reproducible** — `apps/api/scripts/import-virodb.ts` ([#630](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/630))                                                                                                      | Re-import on the encrypted volume                                                                                                                                                                                                                                                                                                                                                                                        |
| **`forgejo_data` + Forgejo DB (issues/PRs/registry)** | **PRESERVE** (PO: keep)                                                                                                                                                                                                               | **Already covered by the existing offsite restic backup** ([`dr-forgejo.md`](dr-forgejo.md), AgDR-0089): take a fresh offsite snapshot pre-cutover, restore onto the encrypted volume, verify web UI + `git clone` + registry pull                                                                                                                                                                                       |
| `ols-seaweedfs_seaweedfs_volume` (object payloads)    | **≈26 G present — NOT empty.** User-content buckets only (`ols-files`/`ols-notes`/`ols-quickshare`/`ols-mail`/`chat-files`/`ols-pdf`, AgDR-LOCAL-0018) — **not** seeded/reproducible (no scientific bucket; ViroDB lives in Postgres) | **PRESERVE** — restore from the offsite restic snapshot ([AgDR-0089](../agdr/AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md), object-storage-data is in scope) **or** copy the volume across; first run SeaweedFS `volume.vacuum` to drop un-reclaimed deleted bytes (deletes stay in `.dat` until compaction) then verify live object count. **Never treat as "fresh"** — that would lose real object data |
| `redis_data` / Valkey                                 | Reproducible (cache/sessions)                                                                                                                                                                                                         | Fresh                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Observability volumes                                 | Reproducible (provisioning in `deploy/`)                                                                                                                                                                                              | Fresh (accept history gap)                                                                                                                                                                                                                                                                                                                                                                                               |
| `/opt/ols/.env`, `secrets/`, `okms/`                  | Config — re-materialize                                                                                                                                                                                                               | From OKMS + `gen-secrets.sh`; never commit                                                                                                                                                                                                                                                                                                                                                                               |

**Net: no data loss.** App data is re-seeded; Forgejo issues/PRs are preserved via the
restic offsite repo that already backs them up.

## 5. Workstreams

### 5A. Buildable & dry-run-testable NOW (agent, no prod contact)

All four pieces test end-to-end on a **loopback LUKS2 device** locally — no prod, no real data:

```sh
# Local loopback rehearsal (disposable — illustrative, finalize in PR):
truncate -s 2G /tmp/luks-rehearsal.img
cryptsetup luksFormat --type luks2 /tmp/luks-rehearsal.img   # AES-256-XTS-plain64 = LUKS2 default
cryptsetup open /tmp/luks-rehearsal.img ols_data_test         # → /dev/mapper/ols_data_test; mkfs, mount, test
```

1. **Ansible role + `crypttab` + `systemd-cryptsetup` unit** that creates/opens the
   LUKS2 data container and mounts it, ordered `After=network-online.target` +
   `Before=docker.service`. Sets Docker's `data-root` onto the encrypted mount.
   _Net-new_ (extends [AgDR-0102](../agdr/AgDR-0102-ansible-as-configuration-management.md) roles).
2. **Boot-time key-fetch hook** — authenticates to the **already-live OKMS** over mTLS
   (`/opt/ols/okms/`, `OVH_SECRET_MANAGER_ADDR`), fetches the LUKS key to a tmpfs path,
   `cryptsetup open`, wipes the key. **Fail-closed:** OKMS unreachable ⇒ volume stays
   locked ⇒ Docker/Postgres don't start (AgDR-0234 §Consequences). Reuses the exact OKMS
   mTLS channel the backend already uses.
3. **AgDR-0132 fitness check** — assert the data mount is backed by a `dm-crypt` device
   (`lsblk -o NAME,FSTYPE,TYPE` shows `crypt`); **fail** host-hardening if the data
   volume is plaintext. Place beside `scripts/fitness/` + `deploy/host-baseline/`.
4. **DR / break-glass runbook** (§6.5) — finalize offline-escrow + rehearse
   restore-from-restic/WAL-G on the loopback/staging rig.

### 5B. PO-only (cannot be done by the agent) — now minimal

- **Approve the maintenance window** (brief downtime — free at 0 users), bundled with #399.
- **Authorize the one-time OKMS key write at cutover** — a temporary scope override (like the SSH-prod / PO-merge gates). The key is generated and stored **programmatically**; no human ever handles a keyfile (§6.5–6.6).

> The earlier "OVH-console reinstall encrypted" **and** "pick an offline escrow location" PO blockers are **both gone** — Path C provisions encryption host-side (no OVH console), and the recommended custody is **OKMS-only**, with no physical keyfile to manage (§6.5).

### 5C. Sequencing

```
OKMS live (AgDR-0105) ──DONE──┐
#398 Ansible roles ───DONE────┼─▶ #481 build (5A, agent) ─┐
                              │                            ├─▶ pre-beta window:
#399 split staging/prod ─OPEN─┘                            │   build+cutover+verify (5B + §6)
```

- **#398** (Ansible roles) — closed; rebuild is reproducible.
- **#399** (staging/prod share one `.env`) — open; bundle the encrypted-volume work into the same pre-beta pass.
- **OKMS** — done; not a blocker.

## 6. Cutover, verification, rollback, DR

### 6.1 Pre-cutover checklist (green before the window)

- [ ] §5A merged and **dry-run-tested on loopback** (unit unlocks via OKMS hook; fail-closed proven; fitness check passes on `crypt`, fails on plaintext).
- [ ] **Fresh verified backups present offsite**: pg_back dump + WAL-G basebackup + restic host snapshot **including Forgejo** (`restic snapshots` confirms) — safety net, not a wipe prerequisite.
- [ ] LUKS key provisioned in OKMS + **break-glass keyfile escrowed offline**.
- [ ] Maintenance window approved (bundled with #399).

### 6.2 Cutover — additive & non-destructive (PO-gated)

1. **Build the encrypted volume alongside the running stack** (Ansible §5A): create the LUKS2 container, wire crypttab + systemd unit + OKMS hook, **reboot once to prove unattended unlock**.
2. Quiesce: `docker compose down`; final pg_back + WAL-G + restic snapshot; confirm offsite.
3. Point Docker `data-root` at the encrypted mount; re-materialize `/opt/ols/.env` + `secrets/`.
4. Populate the encrypted volume: Prisma migrate + seed; re-import ViroDB (#630); **restore Forgejo from the offsite restic snapshot** (`dr-forgejo.md`); restore the SeaweedFS object payloads (≈26 G of user content — §4, **not** optional) from restic or by copying the volume across.
5. `docker compose up -d`; health-check every service.
6. **After verification (§6.3) only:** retire the old plaintext volumes (best-effort `shred`/`blkdiscard`; note SSD wear-leveling limits — moot here since no sensitive plaintext predates encryption, §3).

### 6.3 Verification / acceptance

- [ ] `lsblk -o NAME,FSTYPE,TYPE` shows `crypt` for the data mount; **§5A-3 fitness check passes** (and would fail on plaintext).
- [ ] A clean **reboot auto-unlocks** via OKMS, **no manual passphrase** (AgDR-0234 §Decision-5).
- [ ] **Fail-closed proven**: OKMS-unreachable ⇒ volume locked ⇒ Postgres does not start.
- [ ] App healthy; **Forgejo issues/PRs/registry intact** (web UI + `git clone` + `docker pull`); backups resume; a fresh restore is test-verified.
- [ ] **Object storage intact**: the SeaweedFS user-content buckets (§4) are present on the encrypted volume — live object count matches the pre-cutover baseline and a sample object downloads (`ols-files`/`ols-notes`/`ols-quickshare`/`ols-mail`/`chat-files`/`ols-pdf`). Catches the silent-loss failure mode of the old "treat as fresh" assumption.
- [ ] GDPR Art 32 register lists LUKS as an applied technical measure ([AgDR-0133](../agdr/AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md)).

### 6.4 Rollback

Path C is **additive**, so rollback before step 6.2-6 is trivial: re-point Docker
`data-root` to the old plaintext volumes and `up -d`. The old data is untouched until
post-verification cleanup. If the window over-runs, revert and reschedule — never leave
the host half-migrated.

### 6.5 Key custody — OKMS-only, no physical keyfile (recommended)

**No physical/offline key to manage.** The LUKS key lives in OKMS only — exactly like
every other secret today (restic/WAL-G/age/JWT keys are all OKMS-held with no offline
copy). It is generated and stored programmatically at cutover; **no human handles it**
(§6.6). This adds **no new single point of failure**: the backend already fetches its
secrets from OKMS at boot, so OKMS is _already_ the boot-time root of trust — coupling
LUKS unlock to the same channel is consistent, not additive risk.

- **Temporary OKMS outage** → fail-closed (DB won't start until OKMS returns). The app
  is down in that window anyway (it also needs OKMS), so nothing is lost; it resumes
  when OKMS does.
- **Permanent OKMS loss** → break-glass is **restore-from-backup onto a fresh encrypted
  volume**, not an escrowed keyfile. A permanent OKMS loss also takes the
  restic/WAL-G/age _backup_ keys, so escrowing the LUKS key **alone** would not save the
  data — you'd need to escrow _all_ OKMS keys as a class. That is a broader, separate
  decision, deliberately **not** taken at 0 users — where no real user data is yet at
  stake (Postgres/ViroDB/observability are reproducible; the ≈26 G of object content is
  disposable test data, §4). It triggers the moment real data lands (see below).

> **Optional, deferred:** an offline escrow of the OKMS-held keys **as a class** (not
> LUKS alone) can be added when real data lands and RTO matters. If adopted as standing
> policy it is an amendment candidate to AgDR-0234 §Consequences (which currently
> gestures at a LUKS-specific escrow). **Not required now**, and singling out LUKS would
> be inconsistent with the project's existing zero-escrow posture.

### 6.6 Key generation & rotation

- **Generate + provision (cutover, scripted):** `head -c 64 /dev/urandom` → store in OKMS
  at the `vault://…` path the §5A-2 hook reads → add as a LUKS keyslot. No manual key handling.
- **Slot-key rotation** (cheap): `cryptsetup luksAddKey` + `luksKillSlot`, cadence per the AgDR-0105 KMS policy.
- **Volume-master-key rotation** (full reencrypt) = scheduled maintenance.
- DR cross-references: [`dr-wal-restore.md`](dr-wal-restore.md), [`dr-forgejo.md`](dr-forgejo.md).

## 7. Risk register

| #   | Risk                                       | Severity   | Mitigation                                                                                                                                      |
| --- | ------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Data loss at cutover                       | Low        | Path C is additive (old volumes untouched until verified); fresh offsite backups as safety net                                                  |
| 2   | Forgejo issue/PR history loss              | Low        | Already in the offsite restic repo (`dr-forgejo.md`); restored + verified at cutover                                                            |
| 3   | OKMS outage ⇒ fail-closed ⇒ DB won't start | Medium     | No new SPOF (app already boots off OKMS); temporary → resumes when OKMS returns; permanent → restore-from-backup (§6.5)                         |
| 4   | Historical plaintext recoverable on SSD    | Low (here) | No sensitive plaintext predates encryption at 0 users (§3); best-effort `shred` post-cutover; fresh-disk path reserved for the re-eval triggers |
| 5   | Container-file overhead vs partition       | Low        | Negligible with AES-NI; prefer native partition/LVM-on-LUKS on a future encryptable host (§3 re-eval)                                           |

## 8. Open items — what's settled vs what needs the PO

**Settled by docs/AgDRs (no PO call needed):**

- **Encryption scope** → AgDR-0234 fixes it to the _data volume_, not full-root. ✓
- **OVH LUKS-at-install** → not required; Path C provisions encryption host-side. ✓
- **Forgejo issues/PRs** → preserved via the existing offsite restic backup (`dr-forgejo.md`). ✓ (PO confirmed: keep.)
- **Window sequencing** → bundle with #399 in the pre-beta infra pass (issue #481, PO-validated 2026-06-16). ✓
- **Key custody / physical key** → **OKMS-only, no offline keyfile** — matches the existing zero-escrow posture; no new SPOF (§6.5). ✓

**Genuinely needs the PO (operational, not architectural):**

1. **Approve the maintenance window** when #399 is scheduled.
2. **Authorize the one-time OKMS key write at cutover** (temporary scope override) — the key is generated + stored programmatically; no physical key to manage (§6.5–6.6).

---

**Governing decision:** [AgDR-0234](../agdr/AgDR-0234-encryption-at-rest-luks-volume-encryption.md)
(executed). **Tracks:** [#481](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues/481).
**Sources:** PostgreSQL 17 Encryption Options; NIST SP 800-111;
[`cryptsetup-reencrypt(8)`](https://www.man7.org/linux/man-pages/man8/cryptsetup-reencrypt.8.html);
[OVH VPS rescue docs](https://docs.ovhcloud.com/en/guides/bare-metal-cloud/virtual-private-servers/rescue).
No step in this document has been executed.
</content>
