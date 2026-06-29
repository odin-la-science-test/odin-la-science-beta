---
title: 'Object Lock (WORM) on SeaweedFS backup buckets'
description: 'Backup WORM runbook. The ransomware-proof immutability control of record is the restic→OVH offsite leg (AgDR-0089), remediated + proven LIVE 2026-06-18 (§0bis). SeaweedFS-local Object Lock (AgDR-0090) is deferred best-effort defence-in-depth — UNVERIFIED on the deployed 3.95 (upstream #8350), drill-gated before any reliance.'
last_updated: '2026-06-18'
audience: 'operator'
status: 'draft'
agdr_refs:
  [
    'AgDR-0090',
    'AgDR-0089',
    'AgDR-0088',
    'AgDR-0087',
    'AgDR-0105',
    'AgDR-0133',
    'AgDR-0136',
    'AgDR-LOCAL-0018',
  ]
tracks_issue: 403
---

# Object Lock (WORM) on SeaweedFS backup buckets

> **STATUS (2026-06-18): the ransomware-proof WORM layer is now LIVE + proven on the
> offsite OVH leg (AgDR-0089) — see §0bis.** The SeaweedFS-local Object Lock steps
> (§3-§6) are now **deferred best-effort defence-in-depth**, NOT the compliance control
> (AgDR-0090 corrected — its Object Lock is unverified on the deployed 3.95 per #8350).
> Every SeaweedFS bucket recreation / retention change against prod (`137.74.16.99`,
> `/opt/ols/seaweedfs/`) stays PO-gated per `AGENTS.local.md`.

## 0bis. Executed 2026-06-18 — offsite OVH WORM remediation (the control of record)

**Finding (verified on the live bucket, not inferred):** the offsite restic leg's bucket
`ols-restic-offsite` had **neither Object Lock nor versioning** — `aws s3api
get-object-lock-configuration` returned _"Object Lock configuration does not exist for this
bucket"_. Combined with SeaweedFS-local Object Lock being non-functional on 3.95 (§2, §4),
**no immutable backup copy existed** — the 3-2-1-1-0 "1 immutable" axis (AgDR-0089) was unmet.

**Remediation (executed against prod, grounded in AgDR-0089 + OVH S3 Object Lock docs):**

1. Created **`ols-restic-offsite-locked`** (`eu-west-par`) with `--object-lock-enabled-for-bucket`
   (Object Lock + versioning enabled **at creation** — cannot be retrofitted, hence a new bucket).
2. Set bucket-default **COMPLIANCE retention, 30 days** (`put-object-lock-configuration`).
3. **WORM proof:** a probe object reported `Mode: COMPLIANCE, RetainUntilDate: 2026-07-18`;
   `delete-object --version-id` of the locked version → **`AccessDenied`** (the exact test
   SeaweedFS 3.95 fails). The offsite copy is now genuinely immutable.
4. Re-pointed `/etc/ols/restic-offsite.env` `RESTIC_REPOSITORY` to the locked bucket (backup at
   `restic-offsite.env.bak-pre-worm`); `restic init` + `restic check` clean; first locked offsite
   backup triggered via `restic-backup@offsite.service`.
5. **Old bucket `ols-restic-offsite` kept** as a transitional copy until the locked repo has
   history (then prune/remove it).

**Deviations from AgDR-0089 (recorded):**

- **Retention = 30 days (build-phase), not 12 months.** Bounds the irreversible blast-radius +
  storage cost pre-users while covering the ransomware detect/recover window. **Upgrade trigger:**
  at SOC2 prep / first real users, raise the bucket-default to ≥12 months (future objects only) and
  add the second-jurisdiction leg (AgDR-0089 §SOC2 upgrade).
- **Local leg is a local-FS repo** (`/opt/ols/restic-repo`), not SeaweedFS as 0089's paved default
  names — functionally the same "local fast-restore SPOF" copy.
- **SeaweedFS-local Object Lock (§3-§6) deferred** — not the compliance control (the OVH offsite
  leg is); recreate the SeaweedFS backup buckets only as optional defence-in-depth.

## 0. Why this is a runbook, not a new AgDR

The decision is already executed: [AgDR-0090](../agdr/AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)
fixes the storage layer (SeaweedFS) and §Decision states the layout's "**Object Lock
policies … follows the official SeaweedFS documentation at implementation time**". Its
deviation table already pins **COMPLIANCE mode on the backup buckets, GOVERNANCE on
user-upload buckets**, and [AgDR-0089](../agdr/AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)
pins **COMPLIANCE Object Lock on the offsite OVH bucket**. This runbook refines that
already-opened implementation space — not a new architecture decision — so **no `/decide`
is warranted** (it closes #403's last open item: gen-s3-config.sh remaining-cutover step 3).

## 1. Scope

Per AgDR-0090's deviation table, two retention classes on the **SeaweedFS** layer
(`seaweedfs-s3:8333`), plus the independent **restic offsite** layer:

| Bucket                                     | Layer              | Object Lock mode               | Default retention            | Source                     |
| ------------------------------------------ | ------------------ | ------------------------------ | ---------------------------- | -------------------------- |
| `ols-wal-archive` (WAL-G physical)         | SeaweedFS          | **COMPLIANCE**                 | 12 mo (SOC2 evidence floor)  | AgDR-0090 + AgDR-0087      |
| `ols-db-backups` (pg_back logical)         | SeaweedFS          | **COMPLIANCE**                 | 12 mo (SOC2 evidence floor)  | AgDR-0090 + AgDR-0088      |
| `ols-files`, `ols-notes`, … (user uploads) | SeaweedFS          | GOVERNANCE (admin-overridable) | shorter (per data-lifecycle) | AgDR-0090, AgDR-LOCAL-0018 |
| restic offsite repo                        | OVH Object Storage | COMPLIANCE                     | GFS-window-sized             | AgDR-0089                  |

**Threat defended:** a leaked S3 credential or compromised app server cannot delete or
truncate the backup history before retention expires (ransomware-resistance, SOC2
CC6.1/CC6.7 — AgDR-0090's stated reason for choosing SeaweedFS over Garage). **NOT
defended:** a host root compromise that can stop the engine and wipe the underlying
volume — that is the offsite restic layer's job (AgDR-0089), in a different OVH region.

## 2. ⚠️ Load-bearing caveat — SeaweedFS 3.95 WORM enforcement is UNVERIFIED

The deployed engine is **SeaweedFS 3.95** (`chrislusf/seaweedfs:3.95`, the release where
Object Lock first shipped, July 2025). Two facts from the official sources gate this work:

1. **Enable-at-create-only.** Per the SeaweedFS [S3 Object Lock wiki](https://github.com/seaweedfs/seaweedfs/wiki/S3-Object-Lock-and-Retention),
   Object Lock "can only be enabled when creating a bucket, not on existing buckets", and
   **requires versioning**. OLS's backup buckets are **auto-created on first write** (no
   explicit `CreateBucket`), so today they exist WITHOUT Object Lock and CANNOT be
   retrofitted — they must be **recreated** with the flag before first write (§6).
2. **COMPLIANCE delete may still succeed.** Upstream issue
   [seaweedfs#8350](https://github.com/seaweedfs/seaweedfs/issues/8350) reports that a
   COMPLIANCE-retained object can still be **deleted** before `RetainUntilDate` ("the
   delete operation succeeds and creates a delete marker instead of returning
   AccessDenied"), observed as late as v4.12, and the maintainer **closed it as
   not-planned**. On 3.95 (Object Lock had just landed and was being actively bug-fixed)
   the WORM guarantee MUST be treated as **unverified**.

**Consequence:** the immutability AgDR-0090 buys with SeaweedFS Object Lock is **not
proven** on the deployed version. The §4 drill-test is therefore a **mandatory acceptance
gate**, not a formality. If it fails, see §5 — the real ransomware-proof backstop is the
**offsite restic-on-OVH** layer (AgDR-0089, a managed S3 with working Object Lock), and
AgDR-0090's SeaweedFS-local WORM claim must carry the caveat recorded in its §Consequences.

## 3. Configuration (per official SeaweedFS docs — fetch-before-cite)

Three-step mechanism, all against `aws --endpoint-url http://seaweedfs-s3:8333` with the
**`ols` admin identity** (only Admin can create buckets / set lock config):

1. **Create the bucket with Object Lock enabled** (implies versioning):
   `aws s3api create-bucket --bucket <name> --object-lock-enabled-for-bucket`
2. **Set the bucket-default COMPLIANCE retention:**
   `aws s3api put-object-lock-configuration --bucket <name> --object-lock-configuration '{"ObjectLockEnabled":"Enabled","Rule":{"DefaultRetention":{"Mode":"COMPLIANCE","Days":365}}}'`
3. **(Per-object, automatic)** every PUT thereafter inherits the default retention; WAL-G /
   pg_back need no change — they keep writing with the `ols-backup` identity.

Implemented by [`deploy/compose/seaweedfs/init-object-lock.sh`](../../deploy/compose/seaweedfs/init-object-lock.sh)
(idempotent: skips a bucket that already reports `ObjectLockEnabled`).

## 4. WORM drill-test — MANDATORY acceptance gate (§2.2)

Before declaring the buckets immutable, prove enforcement empirically against the
**actual deployed engine**:
[`deploy/compose/seaweedfs/verify-object-lock-worm.sh`](../../deploy/compose/seaweedfs/verify-object-lock-worm.sh)
writes a probe object under COMPLIANCE retention, then attempts — and asserts the engine
**refuses** — both a `delete-object` (versioned, by versionId) and an overwrite, expecting
`AccessDenied`. **Exit 0 = WORM enforced (gate passes). Exit 1 = #8350 reproduced (gate
FAILS → §5).** Run it with the **`ols-backup`** identity (the realistic attacker = a
leaked backup key), not admin.

## 5. If the drill fails (#8350 reproduced on 3.95)

Do **not** claim SOC2-grade immutability on the SeaweedFS layer. Instead:

1. **Rely on the offsite restic-on-OVH Object Lock** (AgDR-0089) as the authoritative
   ransomware-proof copy — OVH Object Storage is a managed S3 with enforced Object Lock,
   in a different region than the VPS.
2. **Fold the caveat into the paved-road [AgDR-0090](../agdr/AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)
   §Consequences upstream** — the `docs/agdr/` tree is a vendored, immutable mirror in this
   repo (edited in `sensa-paved-road`, then `spr sync`'d), so the amendment lands there:
   "SeaweedFS local Object Lock is configured but WORM enforcement is unverified per
   upstream #8350; the enforced immutability guarantee is carried by the AgDR-0089 offsite
   layer until a SeaweedFS release passes the §4 drill (re-test #8350 before upgrading —
   and avoid 4.05/4.06 if `encryptVolumeData` is used, per #8151)." (Pending follow-up;
   the binding caveat lives in §2 + §5 of this runbook until synced.)
3. **Re-evaluation trigger** (already in AgDR-0090): Garage shipping Object Lock, or a move
   to managed OVH Object Storage, would supersede the local layer for the WORM guarantee.

## 6. Cutover — recreate the backup buckets (PO-gated)

Object Lock is enable-at-create-only (§2.1) and the buckets already exist (auto-created),
so they must be recreated. At **0 users** the backup history is reproducible (WAL-G/pg_back
re-seed from a fresh basebackup), so this is low-risk in the pre-beta window.

1. **Fresh offsite safety net first:** confirm a current restic offsite snapshot exists
   (`restic snapshots`) — this is the real backstop during the swap.
2. Quiesce backups: stop the `wal-g-basebackup` + `postgres-backup` services.
3. `aws s3 rb s3://ols-wal-archive --force` + `s3://ols-db-backups --force` (drop the
   non-locked buckets). **Major-destructive → explicit PO confirmation.**
4. Run `init-object-lock.sh` → recreates both with versioning + Object Lock + COMPLIANCE 365d.
5. Force a fresh WAL-G basebackup + pg_back dump → repopulates the now-immutable buckets.
6. Run `verify-object-lock-worm.sh` (§4) → **gate**. Pass → done. Fail → §5.
7. Restart backup services; confirm archiving + `aws s3api get-object-lock-configuration`.

## 7. GDPR note (AgDR-0133)

COMPLIANCE WORM makes objects undeletable until retention expires, which is in tension
with the Art. 17 right to erasure. [AgDR-0133](../agdr/AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md)
resolves it: erasure happens **immediately from the primary system**; backups are
"acceptable until rotation if documented", and irreversible deletion of locked copies is
achieved by **crypto-shred** (per-tenant/per-user key revocation, [AgDR-0136](../agdr/AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md))
rather than physical deletion. The 12-month COMPLIANCE floor must therefore stay within
the declared backup-retention window — do not set it beyond the documented retention.

---

**Governing decisions:** [AgDR-0090](../agdr/AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)
(SeaweedFS + COMPLIANCE-on-backups), [AgDR-0089](../agdr/AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)
(offsite WORM backstop). **Tracks:** #403. **Sources:** SeaweedFS S3 Object Lock & Versioning
wikis; [seaweedfs#8350](https://github.com/seaweedfs/seaweedfs/issues/8350) (COMPLIANCE delete
not-planned). **The offsite OVH WORM remediation (§0bis) was executed against prod 2026-06-18;
the SeaweedFS-layer steps (§3-§6) remain unexecuted, PO-gated, and deferred.**
