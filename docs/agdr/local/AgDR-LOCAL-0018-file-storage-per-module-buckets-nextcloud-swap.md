---
id: AgDR-LOCAL-0018
timestamp: 2026-05-29T00:00:08Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-29
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/src/common/storage/file-storage.port.ts
---

# File storage layout — 5 per-module buckets (`ols-files / ols-notes / ols-quickshare / ols-mail / chat-files`) abstracted behind `FileStorageSPI` for Nextcloud-swap intent

> In the context of OLS, facing the bucket-layout + storage-backend portability choice, I decided 5 per-module buckets + `FileStorageSPI` abstraction layer for declared Nextcloud-swap intent, accepting 5-bucket lifecycle/quota management overhead.

## Context

- This AgDR's **scope is narrow**: ONLY the OLS-specific bucket layout (which 5 buckets, named how) + the `FileStorageSPI` declared swap intent for Nextcloud. **Generic SaaS storage engineering** (S3-compatible backend choice, bucket-vs-prefix pattern, lifecycle/versioning generics) is paved-road material — addressed by [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS as the paved-road S3-compatible storage layer).
- **Paved-road backend reality**: spr [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) declares SeaweedFS as the canonical S3-compatible storage layer. **OLS staging and production now run SeaweedFS** (prod as a separate `ols-seaweedfs` 4-container compose project reached via the `seaweedfs-s3` alias; staging as the single-binary image); **local dev still runs a MinIO container** for convenience. The application client is unchanged — the `minio` S3 SDK (`MinioService`) speaks the same S3 wire protocol to both, so the `MINIO_*` env names are retained and only the endpoint differs. The MinIO→SeaweedFS backend migration (trip-wire d) is therefore DONE at the deployment layer.
- Current OLS implementation:
  - [`apps/api/src/common/storage/`](../../../apps/api/src/common/storage) — the `FileStoragePort` abstraction + its `S3StorageAdapter`, the `StorageBucket` registry, and the shared object-key / validation-policy / streaming-delivery helpers. File-touching modules depend on the port, never on the raw client.
  - [`apps/api/src/common/minio/minio.service.ts`](../../../apps/api/src/common/minio/minio.service.ts) — the low-level `minio` S3 SDK wrapper (circuit-breaker protected) the adapter delegates to.
  - **5 per-module buckets** referenced across [`apps/api/src/modules/{file-storage,note,quickshare,mail,messaging}/`](../../../apps/api/src/modules):
    - `ols-files` — generic file storage (file-storage module)
    - `ols-notes` — note attachments
    - `ols-quickshare` — quick-share temporary uploads
    - `ols-mail` — internal-mail attachments (per [P3-2](BACKLOG-LOCAL.local.md))
    - `chat-files` — messaging attachments
  - **`FileStoragePort`** (the `FileStorageSPI` of this AgDR) implemented in [`apps/api/src/common/storage/file-storage.port.ts`](../../../apps/api/src/common/storage/file-storage.port.ts) — a real DI-injected abstract class over the backend (Cockburn port); the swap-readiness layer for Nextcloud. Also described in [`docs/reference/modules.md`](../../../docs/reference/modules.md).
- Industry baselines (fetched):
  - **AWS S3 bucket naming rules** ([AWS docs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html), 2025) — *"Bucket names must be between 3 (min) and 63 (max) characters long. Bucket names can consist only of lowercase letters, numbers, periods (`.`), and hyphens (`-`). Bucket names must begin and end with a letter or number."* OLS naming (`ols-files`, `ols-notes`, `ols-quickshare`, `ols-mail`, `chat-files`) conforms to these rules (S3 + MinIO + SeaweedFS all enforce the AWS spec).
  - **Nextcloud Files API** ([Nextcloud WebDAV docs](https://docs.nextcloud.com/server/latest/developer_manual/client_apis/WebDAV/basic.html)) — *"hierarchical folder structure, not a bucket-like system… accessed via path-based URLs (e.g., `/remote.php/dav/files/user/path/to/file`)"*. Nextcloud is WebDAV-only (no S3 API). The swap requires an SPI adapter that translates `bucket + key` to `folder + path` semantics.
- The paved road covers the *backend* (SeaweedFS) and *security baseline* (OWASP / encryption). The OLS-specific *layout* (5 buckets, named) + the *swap intent* (Nextcloud sovereignty path) are consumer-side.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — 5 per-module buckets (`ols-files / ols-notes / ols-quickshare / ols-mail / chat-files`) + `FileStorageSPI` Nextcloud-swap port (chosen — current implementation, formalised)** | Per-bucket lifecycle / quota / encryption / retention (e.g. `ols-quickshare` 30-day TTL vs `ols-mail` indefinite); per-bucket backup granularity (restic [AgDR-0089](../AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) per-bucket targets); per-bucket access policy (IAM-style); `FileStorageSPI` decouples the API from the backend so a Nextcloud swap is an adapter swap (not a callsite rewrite); naming convention `ols-<purpose>` + `chat-files` is descriptive + AWS-S3-conformant | 5 buckets to provision + monitor in MinIO + SeaweedFS migration target; SPI maintenance discipline (any new file-touching module must consume `FileStorageSPI`, not the raw MinIO client); `chat-files` naming breaks the `ols-` prefix pattern (legacy — trip-wire e) |
| B — Single bucket (`ols-data`) with per-module prefixes (`ols-data/files/`, `ols-data/notes/`, ...) | One bucket to provision + monitor; uniform IAM policy; AWS recommends GUID-suffixed bucket names for predictability (which a single bucket simplifies) | Loses per-bucket lifecycle granularity (TTL differs per module — quickshare 30d vs mail forever); backup/restore is all-or-nothing; per-module quotas require prefix-aware logic (not native S3); analytics ("how much space does the chat take?") requires prefix-aggregation queries |
| C — Per-org buckets (one bucket per `Organization.id`) | Tenant isolation at storage level; per-org backup/restore | Bucket-count explosion (1 per org × N orgs); S3/MinIO have soft limits on bucket count per account; over-engineered for OLS scale; per-org metering can be done via prefix without per-org buckets |
| D — No SPI (modules call MinIO directly, accept the lock-in) | Simpler — one less indirection layer | Loses sovereignty optionality (Nextcloud swap becomes a callsite-by-callsite rewrite); breaks [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) inter-module SPI pattern (file storage IS a cross-module concern) |
| E — External managed storage (AWS S3 / Backblaze B2 / Wasabi) | Vendor-managed; predictable cost per GB | Breaks self-hosted sovereignty positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique); GDPR data-egress concerns for academic-research data; ongoing OpEx |

## Decision

Chosen: **Option A — 5 per-module buckets + `FileStorageSPI` abstraction for Nextcloud-swap intent**, because:

1. **Per-bucket lifecycle granularity is real**: `ols-quickshare` needs short TTL (30d) for the share-and-expire UX; `ols-mail` needs indefinite retention for correspondence audit; `ols-notes` + `ols-files` need versioning. Single-bucket Option B forces uniform policies — too coarse for these distinct semantics.

2. **`FileStorageSPI` Nextcloud-swap intent is the sovereignty bet**: OLS positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique) explicitly markets self-hosted European data. Some academic labs ALREADY run Nextcloud institutionally — swapping to Nextcloud backend instead of MinIO/SeaweedFS lets OLS plug into the lab's existing storage governance. The SPI is the *port* (Cockburn hexagonal, [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md)); current MinIO adapter + future Nextcloud adapter (WebDAV-mapped) both implement it.

3. **AWS S3 naming conformance**: all 5 OLS bucket names are *"between 3 and 63 characters, lowercase letters + hyphens, begin and end with a letter or number"* — works on S3, MinIO, SeaweedFS (paved-road target) without rename. `chat-files` doesn't have the `ols-` prefix — legacy naming captured as trip-wire (e) for a future rename pass.

4. **Composes with [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) inter-module SPI pattern**: `FileStorageSPI` is the canonical port; the file-storage module is the *implementation*; consumers (note, quickshare, mail, messaging) consume the SPI not the raw MinIO client. Direct MinIO calls (Option D) break this discipline.

5. **Backup granularity (composes with [AgDR-0089](../AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md))**: per-bucket restic targets let OLS exclude `ols-quickshare` (short-lived) from long-term backup, prioritise `ols-mail` (high audit value), etc. Single-bucket Option B loses this control.

6. **Sovereignty (Option E rejected)**: external managed storage breaks the European-self-hosted pitch. GDPR + academic data sensitivity make external opt-in only.

7. **Override mechanism**: paved-road covers the *backend* (SeaweedFS via [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)). The OLS-specific *layout* (5 named buckets) + the *Nextcloud-swap intent* are consumer-side decisions. **Net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The 5-bucket layout is non-generalisable — a generic SaaS would have different domain-specific buckets.

8. **Boring choice (0 McKinley innovation tokens)**: per-module buckets + abstraction SPI for vendor-swap intent are textbook patterns. AWS S3 naming rules adopted.

9. **`meta-policy` synthesis kind**: this AgDR is an internal product/infrastructure policy (which buckets to provision, swap path declared). No transverse standard prescribes a SaaS's bucket layout. R44 user-validation gate fires accordingly.

## Consequences

### Canonical config

[`apps/api/src/common/storage/file-storage.port.ts`](../../../apps/api/src/common/storage/file-storage.port.ts) is the canonical port (verification_config); [`s3-storage.adapter.ts`](../../../apps/api/src/common/storage/s3-storage.adapter.ts) is the S3 adapter (delegating to `MinioService`). Bucket names live in the single [`StorageBucket`](../../../apps/api/src/common/storage/bucket.ts) registry — consumed by both call sites AND `MinioService.onModuleInit` provisioning, so they can no longer drift.

### Bucket layout

| Bucket | Module | Lifecycle / retention | Versioning |
|---|---|---|---|
| `ols-files` | `file-storage` | indefinite | yes (audit) |
| `ols-notes` | `note` | indefinite | yes (notebook entries — audit per [LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)) |
| `ols-quickshare` | `quickshare` | 30-day TTL (auto-expire) | no |
| `ols-mail` | `mail` ([P3-2](BACKLOG-LOCAL.local.md)) | indefinite (correspondence) | yes (audit) |
| `chat-files` | `messaging` | indefinite (configurable retention via per-conversation policy — trip-wire f) | no |

### `FileStoragePort` port shape

Per [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) Inter-module SPI contract pattern — `FileStoragePort` is the OLS-canonical port for object storage. It is a backend-neutral **physical** seam; DB-entity tracking stays in each module's service (the entities differ per module), and the cross-cutting concerns (key generation, validation, streaming delivery) are shared pure helpers alongside the port, not methods on it. Actual shape ([`file-storage.port.ts`](../../../apps/api/src/common/storage/file-storage.port.ts)):

```typescript
abstract class FileStoragePort {
  store(bucket: StorageBucket, key: string, data: Buffer, contentType?: string): Promise<void>;
  load(bucket: StorageBucket, key: string): Promise<Buffer>;
  loadStream(bucket: StorageBucket, key: string): Promise<Readable>;
  remove(bucket: StorageBucket, key: string): Promise<void>;
  removeMany(bucket: StorageBucket, keys: readonly string[]): Promise<void>;
  exists(bucket: StorageBucket, key: string): Promise<boolean>;
  presignedUrl(bucket: StorageBucket, key: string, expirySecs?: number): Promise<string>;
}
```

Shared helpers (same module): `generateObjectKey` / `sanitizeObjectKey` (`object-key.ts`), `validateFile` / `validateFiles` + per-feature policies (`file-validation.ts`, `file-policies.ts`), `sendFile` / `buildContentDisposition` (`file-delivery.ts`). Consumers: `note`, `quickshare`, `mail`, `messaging`, `file-storage` — all inject `FileStoragePort` (provided `@Global` by `StorageModule`); none import the concrete client.

### Nextcloud-swap adapter (trip-wire b)

When/if a lab requests Nextcloud backend:
- New adapter `NextcloudFileStorageAdapter` implements `FileStorageSPI` against the Nextcloud WebDAV API ([Nextcloud WebDAV docs](https://docs.nextcloud.com/server/latest/developer_manual/client_apis/WebDAV/basic.html)).
- Bucket → folder mapping: each OLS bucket maps to a top-level folder under the user's Nextcloud root (e.g. `/remote.php/dav/files/{user}/ols-files/`, `/ols-notes/`, etc.).
- Bucket lifecycle/TTL → Nextcloud trash + cron purge for `ols-quickshare`.
- Configurable per-org via [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) `Organization.storageBackend: 'minio' | 'nextcloud'` (future).

### Generic SaaS bits (paved-road, NOT in this AgDR)

- S3-compatible backend choice (SeaweedFS — [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)).
- Per-bucket encryption at rest (paved-road infra baseline).
- Bucket-vs-prefix architecture decision criteria (generic SaaS pattern).
- Lifecycle/versioning S3 mechanics (vendor docs).
- Restic backup architecture ([AgDR-0089](../AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)).

### Trip-wires (OLS-specific only)

- **(a) New file-touching module = use `FileStoragePort`** ✅ satisfied: all 5 consumers inject the port; no `src/modules` file imports `MinioService`. A fitness check (`scripts/fitness/`) enforces this mechanically. A new module adds its bucket to the `StorageBucket` registry and injects the port — direct client calls are the anti-pattern.
- **(b) Nextcloud adapter implementation**: when a lab onboards with Nextcloud backend requirement, implement a `NextcloudStorageAdapter` against the Nextcloud WebDAV API and bind it to `FileStoragePort` instead of `S3StorageAdapter`. Test parity via the same port test suite. Bridge: per-org `Organization.storageBackend` selector.
- **(c) Bucket lifecycle policy enforcement** ✅ (app-layer): `ols-quickshare` retention is enforced by `QuickShareCleanupScheduler` (nightly purge of expired / download-limit-reached shares + their objects) rather than an S3 lifecycle rule, because SeaweedFS S3 lifecycle support is partial. Other buckets are indefinite by design.
- **(d) MinIO → SeaweedFS migration** ✅ done at the deployment layer (see Context): staging + prod run SeaweedFS; the app S3 client is unchanged (same wire protocol). Local dev remains MinIO — an env-parity gap to close if desired.
- **(e) `chat-files` naming inconsistency**: still the legacy outlier vs the `ols-<purpose>` convention. The `StorageBucket` registry now centralises the name so it can no longer drift; a rename to `ols-chat` remains deferred to a storage-migration window (copy + alias dual-write), not done here to avoid churning the API download route + the published contract.
- **(f) Per-conversation chat retention**: today `chat-files` is indefinite. If labs request per-conversation retention policy (compliance retention rules, GDPR right-to-be-forgotten), add metadata + per-object lifecycle.
- **(g) Bucket access policy (IAM)**: today implicit via the OLS NestJS service layer. If multi-tenant isolation at storage level is required (e.g. an enterprise demands physical separation), add per-org bucket prefixes or per-org buckets (Option C activation).
- **(h) GDPR data-deletion across buckets** ✅ (personal buckets): `ErasureService.eraseUser` ([AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md)) now removes the subject's purely-personal objects (`ols-files` drive, `ols-quickshare` shares) and deletes the owning rows; shared attachments (`ols-mail`, `chat-files`) and ELN note images (`ols-notes`) are retained under their own legitimate-interest / ELN-audit basis ([LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)). An integration test asserts the cross-bucket removal. Re-verify the delete-vs-keep split on each new bucket addition.

## Baseline & Deviations

**Baseline:** [AWS S3 Bucket Naming Rules](https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Bucket naming character set | AWS S3: lowercase + digits + hyphens + periods (no underscores/uppercase) | OLS: lowercase + hyphens only (no periods) | Conformant + safer (avoids virtual-host TLS issues per AWS *"avoid using periods in bucket names"* best practice) |
| GUID suffix | AWS recommends GUID suffix for *"unpredictable bucket names"* (multi-account safety) | OLS: predictable names (`ols-files`, etc.) | OLS is single-tenant per MinIO deployment (no shared-namespace collision); GUID would degrade operability (developers reference buckets by purpose, not random ID). Trip-wire (g) if multi-tenant physical isolation is required |
| Backend choice | spr [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) recommends SeaweedFS | OLS staging + prod: **SeaweedFS** (migration done); local dev: MinIO container; client: `minio` S3 SDK (works against both) | Aligned with the paved road; local-dev parity gap noted in trip-wire (d) |
| Naming consistency | (No AWS recommendation; OLS convention) | OLS: `ols-<purpose>` for 4 buckets, `chat-files` legacy outlier | Trip-wire (e) reserves rename to `ols-chat` on next migration window |

## Artifacts

- This AgDR
- [AWS S3 Bucket Naming Rules](https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html) — vendor-docs SourceTier — primary baseline for bucket-name conformance
- [Nextcloud WebDAV API (Files)](https://docs.nextcloud.com/server/latest/developer_manual/client_apis/WebDAV/basic.html) — vendor-docs SourceTier — Nextcloud-swap adapter target (trip-wire b)
- [MinIO documentation](https://docs.min.io/) — vendor-docs SourceTier — current backend
- [SeaweedFS documentation](https://github.com/seaweedfs/seaweedfs/wiki) — vendor-docs SourceTier — paved-road target ([AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md))
- Code surface this AgDR governs:
  - [`apps/api/src/common/minio/minio.service.ts`](../../../apps/api/src/common/minio/minio.service.ts) — canonical config (verification_config); MinIO adapter
  - [`apps/api/src/modules/file-storage/file-storage.service.ts`](../../../apps/api/src/modules/file-storage/file-storage.service.ts) — `FileStorageSPI` implementation
  - Per-module file-touching services: `note`, `quickshare`, `mail`, `messaging`
  - [`docs/reference/modules.md`](../../../docs/reference/modules.md) §"FileStorageSPI" — Published Language per [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md)
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0089](../AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) — per-bucket backup composition
  - [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) — paved-road backend (MinIO deviation acknowledged there)
  - [AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) — GDPR data-lifecycle for cross-bucket user-data deletion
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — per-org `Organization.storageBackend` for trip-wire (b) Nextcloud per-org swap
  - [AgDR-LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) — `ols-notes` versioning for ELN audit
  - [AgDR-LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) — `FileStorageSPI` Inter-module SPI contract pattern