---
id: AgDR-0090
timestamp: 2026-05-06T04:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: forced-move
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/seaweedfs/compose.yml
    sha256: bf501fe65cfd6e6689f46d61492fdf0aa22cfdb598d07e2456ab05399f518a21
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'chrislusf/seaweedfs' }
---

# SeaweedFS as the S3-compatible object storage layer

> In the context of a self-hosted OVH paved-road needing S3-compatible object storage, where SeaweedFS is OSS S3-compatible distributed FS with low resource footprint, I decided SeaweedFS as the object storage layer, to achieve self-hosted S3 API + small-footprint deployment, accepting SeaweedFS's smaller community vs MinIO.

## Context

- **MinIO is archived**, verified directly on 2026-05-06: github.com/minio/minio shows *"This repository was archived by the owner on Apr 25, 2026. It is now read-only."* + README banner *"THIS REPOSITORY IS NO LONGER MAINTAINED."*. Pre-compiled binaries no longer published (source-only). Last release Oct 16, 2025 (CVE security). Push toward AIStor commercial (~$96k/year). Confirmed by [InfoQ Dec 2025](https://www.infoq.com/news/2025/12/minio-s3-api-alternatives/), [HN #46136023](https://news.ycombinator.com/item?id=46136023), [thecloudsupportengineer.com](https://thecloudsupportengineer.com/the-end-of-an-era-minio-community-edition-is-archived-whats-next/), [itsfoss](https://itsfoss.com/news/minio-moves-away-from-open-source/). Adopting MinIO in 2026 = inheriting an archived repo with no security-patch SLA + AGPL banner pushing $96k/yr commercial upgrade. **Disqualified for new deployments.**
- **The paved road needs S3-compatible object storage** for: (a) WAL-G backups ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)), (b) pg_back encrypted dumps ([AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)), (c) Loki long-term log chunks if retention >90 days ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)), (d) Tempo long-term trace blocks if retention >7 days ([AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md)), (e) user-uploaded application files (avatars, attachments, documents) with signed URLs for direct browser access + lifecycle policies for auto-purge.
- **License + cost constraints**: free-self-host + OSI-approved only ([AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md)). Excludes paid managed services (AWS S3, Backblaze B2, Wasabi, Cloudflare R2, OVH Object Storage at €5.99/TB) — they would be the industry standard for B2B SaaS at scale but contradict the paved-road's OSS-self-hosted posture.
- **SOC2 trajectory in 24 months** mandates ransomware-proof immutable backups (CC6.1/CC6.7). That WORM immutability is delivered at the **offsite layer** (restic → OVH Object Storage Object Lock COMPLIANCE, [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)), **not** by the primary object store. The primary-store requirement is therefore robust **S3 versioning + maturity**, which still eliminates Garage (no versioning and no Object Lock before ~2027 per the Garage release process) as a viable primary choice for our context.
- 2026 ecosystem signals (cross-checked via two independent web research agents + direct GitHub repo verification):
 - **SeaweedFS** = Apache-2.0 OSS core (separate paid Enterprise tier free under 25 TB), single-developer (Chris Lu) but Chris Lu **announced full-time on SeaweedFS late 2025** with GitHub Sponsors + Patreon + Enterprise revenue providing commercial continuity ([HN #46142851](https://news.ycombinator.com/item?id=46142851)). Object Lock GOVERNANCE + COMPLIANCE modes shipped in **v3.95 (July 2025)**, full S3 versioning, SSE-S3/SSE-KMS/SSE-C, IAM via STS/OIDC/Keycloak. **Production adopters with names**: Kubeflow Pipelines (defected from MinIO to SeaweedFS in KFP 2.15 / Kubeflow 1.11, 2025 — [Kubeflow blog](https://blog.kubeflow.org/kubeflow-1.11-release/)), Software Heritage ([SWH docs](https://docs.softwareheritage.org/sysadm/mirror-operations/seaweedfs.html)), Sentry self-hosted (default ship), SmartMore at PB scale, community reports of "1M users / 56M images / ~100 TB on 2 servers". Documented data-loss bug history in 2024-2025 ([#5365](https://github.com/seaweedfs/seaweedfs/issues/5365), [#5881](https://github.com/seaweedfs/seaweedfs/issues/5881), [#6356](https://github.com/seaweedfs/seaweedfs/issues/6356), [#7191](https://github.com/seaweedfs/seaweedfs/issues/7191), [#7832](https://github.com/seaweedfs/seaweedfs/issues/7832), [#8151](https://github.com/seaweedfs/seaweedfs/issues/8151)) requiring operational discipline. Loki interop bug class ([#7630](https://github.com/seaweedfs/seaweedfs/issues/7630)) — fix tracked.
 - **Garage** (Deuxfleurs) = AGPL-3.0 OSI, single Go binary (1-2 GB RAM), excellent for small self-hosted, EU NLnet/NGI Commons funded — but **no Object Lock and no versioning in v2.0 (June 2025)**, [issue #166](https://git.deuxfleurs.fr/Deuxfleurs/garage/issues/166) and [#1127](https://git.deuxfleurs.fr/Deuxfleurs/garage/issues/1127) open, requires major release to add → estimated 2027 at earliest. Production adopters limited to Deuxfleurs themselves at scale. **Disqualified by SOC2 trajectory** despite being the consensus choice for solo-self-hosted who don't need SOC2.
 - **Ceph RGW** = LGPL-2.1 OSI, full S3 features, but ~10 GB RAM idle minimum on single-node (MON+MGR+OSD+RGW colocated) + violates the quorum invariant on single-node (1 MON = SPOF). Right tool for ≥3 nodes + dedicated SRE. **Wrong shape for single-VPS Compose.**
 - **JuiceFS** S3 gateway = Apache-2.0, but requires external metadata engine (Redis/Postgres/etc.) → stacks 3 failure domains (app → JuiceFS → Redis → underlying object store). It's a POSIX filesystem with an S3 gateway, not a primary object store. **Wrong tool for our need.**
 - **RustFS** = Apache-2.0, claims drop-in MinIO replacement at 2.3× perf, but **alpha v1.0.0-alpha** as of early 2026, distributed mode unreleased, docs say "Do NOT use in production". **Track but do not adopt for 18+ months.**
 - **OpenStack Swift** = Apache-2.0 OSI, but operationally heavy and OpenStack-cloud-oriented. Not in the 2026 indie/self-hosted conversation.
 - **Zenko CloudServer** (Scality) = Apache-2.0, but last meaningful release Aug 2023, effectively dormant. Disqualified.
 - **Vonng MinIO fork** = community fork that restored the admin console, solo-maintained (bus factor 1), inherits MinIO's roadmap-less future. Not a credible long-term answer.
 - **OVH Object Storage** = paid (~€5.99/TB/month), EU residency, Object Lock native, would be the cleanest answer if the user accepts paid SaaS for this layer — but conflicts with the `free-self-host` constraint.
- **OLS in production** uses MinIO. The paved road **supersedes MinIO with SeaweedFS** going forward; OLS migration is optional and out of scope for this AgDR (OLS team decides timing — the migration is straightforward since both speak S3 API).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **SeaweedFS** | Apache-2.0 OSI; Object Lock GOVERNANCE + COMPLIANCE shipped v3.95 July 2025 (ships, but **not** a reliable admin/filer-proof WORM — SOC2 immutability is the OVH offsite leg per AgDR-0089, see §Object Lock policy); versioning + SSE-S3/KMS/C + IAM via STS/OIDC; flagship adopters (Kubeflow Pipelines defection from MinIO, Software Heritage, Sentry self-hosted, SmartMore PB scale); Chris Lu full-time + commercial Enterprise tier providing continuity; mature S3 + filer + EC + cloud tiering + K8s CSI + FUSE + WebDAV; battle-tested at scale | Single-developer (Chris Lu ~80% commits historically) — but commercial revenue now anchors continuity; documented data-loss bugs 2024-2025 (#5365, #5881, #6356, #7191, #7832, #8151) requiring operational discipline; Loki interop bug class (#7630); larger footprint than Garage (2-4 GB/volume server vs 1-2 GB) |
| Garage (Deuxfleurs) | AGPL-3.0 OSI; single Go binary 1-2 GB RAM (smallest footprint); EU NLnet/NGI Commons funded; HN-popular consensus for small self-hosted post-MinIO | **No Object Lock, no versioning** in v2.0 (June 2025); issue #166 (versioning) open since 2021, #1127 (WORM) open; requires major release to add → estimated 2027 at earliest, **after our SOC2 audit deadline**; production adopters limited to Deuxfleurs themselves; post-2026 EU funding unannounced |
| MinIO upstream | Historical default, mature S3 features (Object Lock, versioning, IAM) | **ARCHIVED 2026-04-25, repository read-only**, no security-patch SLA; AIStor commercial push (~$96k/year); pre-compiled binaries no longer published (source-only); fork ecosystem (OpenMaxIO stalled, Vonng one-maintainer) bus-factor 1; no future for new deployments |
| Ceph RGW | LGPL-2.1 OSI, full S3 features, mature at scale | ~10 GB RAM idle minimum on single-node; violates quorum invariant on single-node (1 MON = SPOF); operating Ceph alone is a part-time job (Ceph docs concede); **disproportionate for single-VPS Compose** |
| JuiceFS S3 gateway | Apache-2.0; modern; FUSE compatibility | Requires external metadata engine (Redis/Postgres) → stacks 3 failure domains; it's a filesystem with an S3 gateway, not a primary object store; wrong tool category |
| RustFS | Apache-2.0; claims 2.3× perf vs MinIO on small objects | **alpha v1.0.0-alpha (May 2026), distributed mode unreleased, docs say "Do NOT use in production"** |
| OpenStack Swift | Apache-2.0; mature in OpenStack ecosystem | Operationally heavy, OpenStack-cloud-oriented; not in the 2026 indie/self-hosted conversation |
| Zenko CloudServer | Apache-2.0 | Last meaningful release Aug 2023, effectively dormant |
| Vonng MinIO fork | Restores MinIO console + community continuity | Solo-maintained (bus factor 1); inherits MinIO's roadmap-less future; not credible long-term |
| OVH Object Storage / Backblaze B2 / Wasabi / AWS S3 / Cloudflare R2 | Managed, batteries-included, native Object Lock, EU residency (OVH) | **Paid SaaS** — clash with `free-self-host` constraint; would be the industry standard for B2B SaaS at scale but is a deliberate departure from paved-road posture |

## Decision

Chosen: **SeaweedFS**, because (1) **SOC2 demands WORM-immutable backups (CC6.1/CC6.7), but that immutability is delivered at the offsite layer (restic → OVH Object Lock COMPLIANCE, [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)), NOT by the primary object store** — SeaweedFS's own Object Lock shipped in **v3.95 (July 2025)** ([releases](https://github.com/seaweedfs/seaweedfs/releases)) but proved not to be a reliable admin/filer-proof WORM (see §Object Lock policy), so the real primary-store differentiator is **versioning + maturity**: Garage implements neither Object Lock nor versioning as of v2.0 (June 2025) and confirms via its [official S3-compatibility page](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/) that adding it requires a major release → 2027 at earliest, after our audit deadline; (2) **production weight massively favors SeaweedFS**: Kubeflow Pipelines defected from MinIO to SeaweedFS in KFP 2.15 / Kubeflow 1.11 (2025) explicitly because of MinIO's AGPLv3 turn ([Kubeflow blog](https://blog.kubeflow.org/kubeflow-1.11-release/)), Software Heritage uses it for the public-good code archive ([SWH docs](https://docs.softwareheritage.org/sysadm/mirror-operations/seaweedfs.html)), Sentry self-hosted ships it as default, SmartMore runs at PB scale, community reports "1M users / 56M images / ~100 TB on 2 servers" — Garage's only confirmed at-scale production user is Deuxfleurs themselves; (3) **maintenance health pivoted in favor of SeaweedFS in late 2025**: Chris Lu announced full-time work on SeaweedFS ([HN #46142851](https://news.ycombinator.com/item?id=46142851)) backed by GitHub Sponsors + Patreon + commercial Enterprise tier revenue → bus factor still ~1 but a commercial entity now anchors continuity; Garage depends on annual EU NLnet/NGI grant renewal with **post-2026 funding unannounced**; (4) **Apache-2.0 / OSI clean** with no rug-pull pattern; (5) **MinIO eliminated** by 2026-04-25 archival (verified directly on github.com/minio/minio on 2026-05-06); (6) **Garage eliminated** for our context by SOC2-deadline-incompatible Object Lock gap, despite being the better choice for solo-self-hosted deployments without SOC2 needs (we maintain Garage as the documented re-evaluation target if it ships Object Lock before SOC2 audit); (7) **Ceph eliminated** by single-VPS shape mismatch; (8) **JuiceFS / RustFS / Swift / Zenko / Vonng-fork eliminated** by category mismatch, immaturity, dormancy, or bus-factor-1 inheritance; (9) **paid managed alternatives (OVH OS / B2 / Wasabi / S3) eliminated** by `free-self-host` constraint, but documented as the supersede target if the constraint relaxes; (10) **trade-offs accepted**: documented data-loss bug history (#5365, #5881, #6356, #7191, #7832, #8151) and Loki interop bug class (#7630) — all mitigatable through documented operational discipline (see Consequences for the explicit checklist).

This AgDR fixes the **S3-compatible object storage layer** (SeaweedFS). Detailed configuration (volume server count, filer backend choice, S3 endpoint port, IAM provider, encryption keys, bucket layout, Object Lock policies, lifecycle rules, monitoring exporters, restore drills) follows the **official SeaweedFS documentation** at implementation time + the **explicit operational discipline checklist** below.

## Consequences

- All paved-road projects deploy **SeaweedFS** (current stable release in the v3.x line) as the canonical S3-compatible object storage layer.
- **Default deployment**: master + volume + filer + s3 services, deployed as **dedicated containers** (not all-in-one binary) per Sentry [#4106](https://github.com/getsentry/self-hosted/issues/4106) lessons learned.
- **Default bucket layout** (mirror of OLS pattern, opt-in per project depending on what's deployed):
 - `wal-archive/` — WAL-G continuous WAL files ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md))
 - `base-backups/` — WAL-G base backups (SeaweedFS Object Lock best-effort only — NOT the SOC2 WORM control; immutability of record is the restic→OVH offsite leg, AgDR-0089 — see Object Lock policy below)
 - `db-dumps/` — pg_back logical dumps ([AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)) (SeaweedFS Object Lock best-effort only — see Object Lock policy below)
 - `app-uploads/` — user-uploaded application files (signed URLs to browser, lifecycle policies for auto-purge)
 - `loki-chunks/` — Loki long-term log chunks if `retention > 90 days` ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md))
 - `tempo-blocks/` — Tempo long-term trace blocks if `retention > 7 days` ([AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md))
- **Mandatory operational discipline checklist** (mitigates documented bug class):
 - **Pin a tested SeaweedFS version**: avoid 4.05/4.06 if `weed filer -encryptVolumeData` is used ([#8151](https://github.com/seaweedfs/seaweedfs/issues/8151)); track the project's [Releases](https://github.com/seaweedfs/seaweedfs/releases) and update on a quarterly cadence after community validation
 - **Use leveldb2, NOT leveldb3** for the filer backend ([#5365](https://github.com/seaweedfs/seaweedfs/issues/5365))
 - **Run dedicated worker/admin containers** (not all-in-one) — resolves Sentry self-hosted [#4106](https://github.com/getsentry/self-hosted/issues/4106) class of issues
 - **Off-cluster encrypted backup** of WAL-G/pg_back outputs as a second-tier safety net (do NOT rely solely on SeaweedFS — every storage backend can fail)
 - **Loki/Tempo S3 migration is gated** on per-version validation against [#7630](https://github.com/seaweedfs/seaweedfs/issues/7630) class of bugs (chunk-404). Until validated, Loki and Tempo stay on local filesystem ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md), [AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md)).
 - **Quarterly disaster recovery drill** restoring from SeaweedFS to a fresh VPS — verifies WAL-G + pg_back + app uploads can all be recovered.
- **Encryption**: **SSE-S3 (AES-256) at rest** by default + **TLS in transit** via Caddy edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)). SSE-KMS available for projects with key management infrastructure. SSE-C (client-supplied keys) for ultra-paranoid scenarios.
- **Object Lock policy** (corrected — SeaweedFS Object Lock is **not** the SOC2 WORM control of record): SeaweedFS shipped S3 Object Lock GOVERNANCE + COMPLIANCE in v3.95, but it does not deliver admin/filer-proof WORM in practice — an empirical drill on v3.95 found COMPLIANCE retention non-functional (default retention `NONE`, version deletes succeeded), and upstream treats the residual behaviour as by-design rather than a bug (an unqualified delete produces an AWS-style delete-marker; filer/UI-level deletion is out of the lock's scope — [seaweedfs#8350](https://github.com/seaweedfs/seaweedfs/issues/8350) closed *not-planned*, still reproduced on v4.x). The **SOC2 WORM / ransomware-proof immutability control of record is therefore the restic → OVH Object Storage offsite leg with S3 Object Lock COMPLIANCE** ([AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)), which captures the SeaweedFS data (incl. WAL-G/pg_back outputs) into an immutable cross-region bucket. SeaweedFS Object Lock on `base-backups`/`db-dumps` is **best-effort defence-in-depth only** and MUST NOT be cited as the compliance control. User-upload buckets (`app-uploads`) may use GOVERNANCE mode for accident protection.
- **IAM**: STS/OIDC integration with the paved-road auth (Passport, [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) for app-uploads bucket; static credentials for backup tooling sourced from OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) at container start.
- **Hardening**: SeaweedFS S3 endpoint reverse-proxied behind Caddy edge with TLS termination + auth ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)). Internal endpoints (master, volume) bound to internal Docker network only. Default credentials never used.
- **Monitoring**: SeaweedFS exposes Prometheus metrics natively. Grafana dashboards include: bucket size, request rate, error rate, replication health. Alerts on (a) Object Lock retention violations, (b) replication lag > threshold, (c) volume server health degraded, (d) S3 5xx error rate > 1%. Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
- **OLS migration is optional and out of scope** — OLS currently uses MinIO; the OLS team decides timing of any migration to SeaweedFS (the migration is straightforward via S3 API since both speak the same wire protocol).
- **Detailed configuration** follows the **official SeaweedFS documentation** at implementation time.
- **Re-evaluation triggers** for moving away from SeaweedFS:
 - Garage ships stable Object Lock in a v3 release **before our SOC2 audit deadline** → reconsider for the cleaner architecture (single Go binary, smaller footprint, simpler ops) once the SOC2 blocker is resolved
 - Chris Lu stops maintaining SeaweedFS without a successor → fall back to OVH Object Storage (relax `free-self-host` constraint, ~€72/year for 1 TB)
 - 2026-2027 critical data-loss CVE on SeaweedFS S3-mode + leveldb2 that is unfixed for >3 months → emergency migration to OVH Object Storage
 - The `free-self-host` constraint relaxes (e.g. SOC2 audit prep funding allows paid SaaS) → managed OVH Object Storage with native Object Lock is operationally cheaper than self-hosting any of these tools
 - A paved-road project moves to multi-node Kubernetes → reconsider Ceph RGW (which becomes credible at ≥3 nodes)
- **Migration path** if superseded: SeaweedFS speaks standard S3 API. Migration to any other S3-compatible backend = `mc mirror` or `rclone copy` from SeaweedFS to the new endpoint, then update endpoint env vars. Bounded migration, days not weeks, no data lock-in.

## Baseline & Deviations

**Baseline:** [SeaweedFS wiki](https://github.com/seaweedfs/seaweedfs/wiki) + [SeaweedFS S3 API + S3 Configuration wiki](https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260506000026/https://github.com/seaweedfs/seaweedfs/wiki
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Deployment shape | SeaweedFS docs document both all-in-one binary mode and split master/volume/filer/s3 services | Split services in dedicated containers (NOT all-in-one) | Sentry self-hosted issue #4106 documents all-in-one operational failure class; vendor allows either |
| Filer backend | SeaweedFS docs support filesystem (leveldb2 + leveldb3), Postgres, Cassandra, Redis, etc. as filer backends | leveldb2 only, NOT leveldb3 | Issue #5365 documents leveldb3 data-loss class; vendor still lists leveldb3 as available |
| Object Lock | Vendor docs introduce Object Lock as optional configuration in v3.95+ | Object Lock NOT relied on for compliance — best-effort GOVERNANCE on user-upload buckets only; the SOC2 WORM control is the OVH offsite leg (AgDR-0089) | SeaweedFS Object Lock does not enforce admin/filer-proof WORM in practice (empirical drill + seaweedfs#8350 *not-planned*); WORM-immutable backups (CC6.1/CC6.7) are delivered by restic→OVH Object Lock COMPLIANCE, one layer up |
| Encryption at rest | Vendor docs treat SSE-S3 / SSE-KMS / SSE-C as opt-in features | SSE-S3 (AES-256) default; SSE-KMS/SSE-C for opt-in projects | Vendor defaults are unencrypted; paved road requires at-rest encryption |
| Volume encryption | `weed filer -encryptVolumeData` is a vendor-documented feature | Disabled on versions 4.05/4.06 (issue #8151 data-loss class) | Operational discipline override of vendor recommendation on specific releases |
| Loki/Tempo S3 backend | Vendor docs document Loki + Tempo as supported S3 consumers | Gated on per-version validation against issue #7630 (chunk-404 class); local FS until validated | Vendor documents the integration but in-the-field bugs require defensive adoption |
| Endpoint exposure | Vendor docs leave reverse proxy / TLS to operator | S3 endpoint behind Caddy with TLS termination + auth; master/volume bound to internal Docker network | SOC2 trajectory requires authenticated access on all storage surfaces |

## Artifacts

- This AgDR
- SeaweedFS GitHub: <https://github.com/seaweedfs/seaweedfs>
- SeaweedFS releases (v3.95 Object Lock announcement, July 2025): <https://github.com/seaweedfs/seaweedfs/releases>
- SeaweedFS S3 API wiki: <https://github.com/seaweedfs/seaweedfs/wiki/Amazon-S3-API>
- SeaweedFS S3 Configuration wiki (IAM/STS/OIDC): <https://github.com/seaweedfs/seaweedfs/wiki/S3-Configuration>
- SeaweedFS pricing (Enterprise tier — free under 25 TB): <https://seaweedfs.com/docs/pricing/>
- Chris Lu full-time announcement (HN, late 2025): <https://news.ycombinator.com/item?id=46142851>
- Kubeflow 1.11 release blog (defection from MinIO to SeaweedFS): <https://blog.kubeflow.org/kubeflow-1.11-release/>
- Software Heritage SeaweedFS docs (production validator): <https://docs.softwareheritage.org/sysadm/mirror-operations/seaweedfs.html>
- MinIO archival verification (GitHub repo, accessed 2026-05-06): <https://github.com/minio/minio>
- MinIO archival news (InfoQ Dec 2025): <https://www.infoq.com/news/2025/12/minio-s3-api-alternatives/>
- MinIO archival HN thread: <https://news.ycombinator.com/item?id=46136023>
- "MinIO Is Done With Open Source" (itsfoss): <https://itsfoss.com/news/minio-moves-away-from-open-source/>
- Garage (alternative considered, eliminated by Object Lock gap): <https://garagehq.deuxfleurs.fr/>
- Garage S3 compatibility matrix (Object Lock confirmed missing): <https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/>
- Sentry self-hosted SeaweedFS issue (operational lessons): <https://github.com/getsentry/self-hosted/issues/4071>
- Operational discipline references — bug class to mitigate: [#5365 leveldb3](https://github.com/seaweedfs/seaweedfs/issues/5365), [#7630 Loki chunk-404](https://github.com/seaweedfs/seaweedfs/issues/7630), [#8151 encryptVolumeData](https://github.com/seaweedfs/seaweedfs/issues/8151)
- Companion decisions: [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (WAL-G physical PITR), [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (pg_back logical layer)
- Related decisions: [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (TLS edge), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (encryption keys), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (Loki S3 backend), [AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md) (Tempo S3 backend)
- OLS reference: OLS lines 88, 103-105, 178, 271, 276 (OLS uses MinIO image `quay.io/minio/minio` for buckets `chat-files`, `ols-files`, `ols-notes`, `ols-quickshare`, `ols-mail`, `ols-db-backups`, `ols-wal-archive` — paved road has since superseded MinIO with SeaweedFS; OLS migration optional and out of scope)
