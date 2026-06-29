---
id: AgDR-0234
timestamp: 2026-06-12T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications: []
---

# Encryption at rest for the live data volume — OS-level LUKS2/dm-crypt volume encryption

> In the context of a self-hosted VPS whose live data volume is unencrypted, I decided LUKS2/dm-crypt on the data-bearing volume, key sourced at boot from the secrets manager, to achieve audit-defensible at-rest protection against drive/volume theft, accepting that it does not defend a mounted, running host.

## Context

This decision closes the one remaining encryption-at-rest gap on the paved road: the live PostgreSQL data directory and the data-bearing host volume. Every other at-rest surface is already decided and is explicitly out of scope here:

- Physical backups — WAL-G mandatory client-side libsodium XChaCha20, key from the secrets manager ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)).
- Logical dumps — pg_back mandatory age encryption, key from the secrets manager ([AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)).
- Object storage payloads — SeaweedFS SSE-S3 (AES-256) by default, SSE-KMS/SSE-C opt-in, Object Lock WORM on backup buckets ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)).
- Host-level backups — restic encrypted repo for Compose/Caddy/object-storage-data/etc ([AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)).
- PII columns — per-tenant DEK (AES-GCM) crypto-shred of audit-row PII for GDPR erasure, key in the secrets manager ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md), [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md)).

Gate-A grep of the corpus for encrypt/at-rest/LUKS/TDE/pgcrypto/volume/disk/800-111 returns no decision that pins at-rest encryption for the running data volume. [AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md) (CIS hardening umbrella) is the parent: it pins the Postgres CIS config subset (scram-sha-256, ssl=on, RLS) and lists a Confidential computing (SGX/SEV) trip wire, but does not pin a volume-encryption mechanism. This AgDR is its missing child, and a sibling of the five encryption AgDRs above.

Two upstream facts drive the mechanism:

1. PostgreSQL has no built-in TDE. Its own Encryption Options docs recommend, for data-partition encryption, "Block level or full disk encryption options include dm-crypt + LUKS on Linux ... This mechanism prevents unencrypted data from being read from the drives if the drives or the entire computer is stolen. This does not protect against attacks while the file system is mounted." pgcrypto is documented only as per-column encryption with the explicit caveat that "the decrypted data and the decryption key are present on the server for a brief time ... [and] can be intercepted by someone with complete access to the database server."
2. NIST SP 800-111 recommends selecting solutions that "use existing system features (such as operating system features) and infrastructure", that keys be "secured and managed properly" (centralized where not a standalone deployment), and that "storage encryption by itself cannot provide adequate security ... additional security controls are needed."

The threat model the paved road actually mitigates with at-rest encryption is decommissioned/stolen disk, RMA'd drive, snapshot/volume exfiltration, and lost backup media — not a live remote compromise of the running host (no at-rest scheme defends a mounted volume; that is the job of the authorization stack in [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md), auth, and CIS hardening [AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md)). OWASP states this plainly: "hardware level encryption is effective at protecting against the physical theft of the server, but will provide no protection if an attacker is able to compromise the server remotely."

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| OS-level LUKS2/dm-crypt (AES-256-XTS) on the data volume, key from secrets manager (CHOSEN) | PostgreSQL's own recommended mechanism; transparent to Postgres/object storage (no app change); covers the entire data directory + WAL + temp + colocated object data in one control; NIST use-existing-OS-features; FIPS-validated kernel crypto; zero per-query cost; defends the real threat (drive/volume/snapshot theft) | Does not protect a mounted/running host (inherent to all at-rest); key-delivery-at-boot must be solved (secrets manager) so reboots are not manual; full-disk re-encrypt to rotate the volume master key |
| Provider-native encrypted Block Storage (where GA) | Provider-managed transparent encryption, equivalent guarantee to LUKS with less host ops; same AES-class block cipher | Native block-volume encryption on the provider roadmap, not uniformly GA across all product lines in 2026; provider holds the key unless customer-key offered, weaker custody than self-managed LUKS+vault key |
| pgcrypto / application-layer TDE emulation of all sensitive columns | Encrypts inside the DB | Key + plaintext transit through the server on every read (vendor-documented exposure); massive app rewrite; breaks indexing/ordering/search; not what TDE means; pg_dump/WAL still leak the rest; rejected as the general mechanism, reserved only for the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) per-tenant crypto-shred PII case |
| Filesystem-level encryption (eCryptfs / fscrypt / EncFS) | File-granular; per-directory keys | Postgres data dir is a poor fit for file-granular crypto (metadata leakage, performance, eCryptfs effectively deprecated); LUKS at block level is the cleaner vendor-recommended layer |
| Wait for a Postgres TDE patch / fork (Cybertec/Percona builds) | In-DB transparent encryption someday | Not in core PostgreSQL 17 ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) pins core); forking the engine for TDE is a boundary-token violation and an operational tax; LUKS gives the same at-rest guarantee today with zero engine change |
| Do nothing (rely on backup/object encryption only) | No new control | Leaves the live volume + WAL + temp files in plaintext on disk, fails GDPR Art 32 appropriate technical measures for the actual physical-theft threat; gap flagged by audit |

## Decision

Adopt OS-level LUKS2/dm-crypt full-volume encryption (AES-256-XTS-plain64, the cryptsetup default) on the data-bearing volume that holds the PostgreSQL data directory (PGDATA, including WAL and temp tablespaces) and the object-storage data path, as the canonical at-rest mechanism for the live data layer, because:

1. It is PostgreSQL's own documented recommendation for data-partition encryption (no core TDE exists), and NIST SP 800-111's use-existing-OS-features / centralized-key-management guidance maps directly onto LUKS + secrets-manager-delivered keys.
2. It is transparent — Postgres, the object store, WAL-G and pg_back run unmodified; one control covers the data directory, WAL, temp files and colocated object payloads, with no per-query cost.
3. pgcrypto/TDE-emulation is explicitly rejected as the general mechanism — server-side decrypt exposes key + plaintext (vendor-documented), forces an app rewrite, and breaks indexing; column crypto stays scoped to the [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) per-tenant crypto-shred PII pattern only.
4. Where the cloud provider ships native encrypted Block Storage it MAY be used as a drop-in transparent equivalent of LUKS, provided the key custody is at least as strong (customer-key / vault-held) — otherwise self-managed LUKS on the attached volume is the default.
5. The LUKS unlock key (passphrase or keyfile) is sourced at boot from the secrets manager (per [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)), never persisted in cleartext on the host, mirroring the WAL-G/pg_back/audit-DEK key-delivery pattern. Manual-passphrase-at-console is rejected (defeats unattended reboot on a no-on-call VPS).
6. Defense-in-depth is preserved, not replaced: backups keep their independent client-side keys (libsodium / age / restic / SSE-S3), so volume key and backup keys are distinct compromises. Volume encryption is additive under object-storage SSE-S3, not a substitute for it.

This AgDR fixes the mechanism and the layer. Detailed implementation (cryptsetup parameters, crypttab/systemd-cryptsetup unit, key-fetch hook against the secrets manager, volume-key rotation runbook, provider-native-volume toggle) follows the cryptsetup/LUKS2 and provider documentation at implementation time.

## Consequences

- The data volume is provisioned LUKS2-encrypted before initdb/first boot; retrofitting a running plaintext volume requires cryptsetup reencrypt or a dump-restore onto a fresh encrypted volume (documented in the runbook).
- A boot-time key-fetch hook authenticates to the secrets manager (mTLS access cert per [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) and feeds the LUKS key to systemd-cryptsetup; if the secrets manager is unreachable the volume stays locked and Postgres does not start (fail-closed). This couples DB availability to the secrets-manager control plane at boot — an accepted trade documented in the DR runbook (break-glass keyfile in offline escrow).
- Key rotation: cryptsetup luksAddKey/luksKillSlot rotates the LUKS slot key without re-encrypting data; full volume-master-key rotation is a reencrypt (scheduled maintenance). Cadence aligned with the KMS rotation policy referenced by [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md).
- CIS / fitness: extend the [AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md) coverage matrix and the host-audit baseline with a check that the PGDATA mount is backed by a dm-crypt device (`lsblk -o NAME,FSTYPE,TYPE` shows `crypt`); fail the host-hardening fitness check if the data volume is not encrypted.
- GDPR Art 32: documented as one of the appropriate technical measures in the [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) privacy umbrella and the DPA / records of processing.
- Explicitly unchanged / out of scope: WAL-G ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)), pg_back ([AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)), object-storage SSE-S3 ([AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)), restic ([AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)), and per-tenant crypto-shred DEKs ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)) — all already encrypt their respective payloads at rest and are not modified by this decision.
- Re-evaluation triggers: native encrypted block volumes reach uniform GA with customer-managed keys so prefer them and retire self-managed LUKS; a paved-road project moves to a managed Postgres with built-in TDE so that TDE supersedes LUKS for the DB layer; core PostgreSQL ships TDE so reconsider; move to multi-node/K8s so use the CSI `-luks` storage class instead of host LUKS.

## Baseline & Deviations

**Baseline:** [PostgreSQL 17 Encryption Options (Data Partition Encryption: dm-crypt + LUKS; no core TDE)](https://www.postgresql.org/docs/17/encryption-options.html) + [NIST SP 800-111 Guide to Storage Encryption Technologies](https://csrc.nist.gov/pubs/sp/800/111/final) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/20260211192633/https://www.postgresql.org/docs/17/encryption-options.html ; https://web.archive.org/web/20260511120747/https://csrc.nist.gov/pubs/sp/800/111/final
**SourceTier:** vendor-docs + standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|---|---|---|---|
| Encryption layer | PostgreSQL docs present block-level FDE, filesystem-level, and per-column pgcrypto as co-equal options | Block-level LUKS2 as the canonical mechanism; pgcrypto reserved only for [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) crypto-shred | One transparent control covers PGDATA+WAL+temp+object data; column crypto exposes keys server-side per the same docs |
| Key management | NIST SP 800-111 recommends centralized key management but leaves the store to the implementer | LUKS key sourced at boot from the secrets manager, offline break-glass escrow | Reuses the [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) secrets substrate; no plaintext key on the host; fail-closed on secrets-manager outage |
| Cipher/mode | NIST/OWASP require AES at least 256-bit, authenticated/secure mode | AES-256-XTS-plain64 (cryptsetup LUKS2 default) | XTS is the standard mode for block-device/at-rest data (length-preserving); GCM is for message-level, not sectors |
| Provider native vs self-managed | Cloud providers document native encrypted volumes (roadmap) and a LUKS CSI storage class | Self-managed host LUKS as default; provider native encrypted block volume permitted where GA with customer-key custody | Native block encryption not uniformly GA in 2026; self-managed LUKS keeps key custody on our side via the vault |
| Scope of encryption at rest | OWASP/NIST treat at-rest holistically | Split: live volume = LUKS (this AgDR); backups/object payloads = already-decided client-side keys ([AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md)/[AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md)/[AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md)/[AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)); PII columns = DEK crypto-shred ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)) | Each surface gets the right-layer control with independent keys, defense in depth not a single key of failure |

## Artifacts

- This AgDR
- PostgreSQL 17 Encryption Options: <https://www.postgresql.org/docs/17/encryption-options.html>
- NIST SP 800-111 Guide to Storage Encryption Technologies for End User Devices: <https://csrc.nist.gov/pubs/sp/800/111/final>
- OWASP Cryptographic Storage Cheat Sheet: <https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html>
- cryptsetup / LUKS2 (dm-crypt reference, default AES-XTS-plain64 256-bit): <https://gitlab.com/cryptsetup/cryptsetup>
- OVHcloud Encrypted Persistent Volumes with LUKS (CSI `-luks` storage class): <https://blog.ovhcloud.com/create-encrypted-persistent-volumes-on-ovhcloud-managed-kubernetes-clusters-with-luks/>
- OVHcloud Public Cloud Roadmap Encrypted Block Volumes (#307): <https://github.com/ovh/public-cloud-roadmap/issues/307>
- OVHcloud Object Storage SSE-C / SSE-OMK: <https://support.us.ovhcloud.com/hc/en-us/articles/10694235769747-Object-Storage-Encrypt-your-server-side-objects-with-SSE-C-or-SSE-OMK>
- Parent: [AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md) (CIS infrastructure hardening). Siblings: [AgDR-0087](AgDR-0087-wal-g-as-physical-backup-pitr.md) (WAL-G), [AgDR-0088](AgDR-0088-pg-back-as-logical-backup-companion.md) (pg_back), [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) (restic), [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS SSE-S3). Key substrate: [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (secrets manager). Overlapping: [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (per-tenant crypto-shred DEK), [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) (GDPR Art 32 umbrella), [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (PostgreSQL engine).
</content>
</invoke>
