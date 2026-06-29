---
id: AgDR-0105
timestamp: 2026-05-26T10:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: proprietary
license_osi: false
cost_model: paid-only
cost_exception_reason: |
  OVHcloud Secret Manager is a paid managed service with no free tier (≈$0.03144/secret/version/month + a dependent KMS key at ≈$0.06288/key/month — order $0.40–0.70/month for a paved-road project's ~10 secrets). It clashes with the AgDR-0003 free-self-host preference, justified per Dan McKinley "three paragraphs of pain": (a) the self-host alternative (OpenBao, now the runner-up) carries real recurring operational cost the no-on-call paved road cannot absorb — Shamir-key custody/escrow, unseal-after-reboot, Raft snapshot backup + quarterly recovery rehearsal, single-VPS SPOF, no web UI; the managed fee buys those away. (b) The classic objection that eliminated AWS/GCP/Azure Secrets Manager in the prior revision of this AgDR — "cloud-IAM-tied + egress defeats the self-hosted posture" — does NOT apply here, because the paved-road VPS (AgDR-0100), backups (AgDR-0089) and provisioning (AgDR-0101) are already entirely on OVHcloud: Secret Manager is same-provider, same-region, no cross-cloud egress, no second cloud IAM. (c) Lock-in is bounded: the service exposes a HashiCorp Vault KV2-compatible API explicitly "for migration reversibility", so the runtime integration stays portable back to OpenBao if the managed posture is ever revisited.
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-26
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-secret-manager-baseline.ts
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/ovh-secret-manager-okms.md
---

# OVHcloud Secret Manager as the central secrets management runtime store

> In the context of a paved-road already entirely on OVHcloud, facing the ops cost of self-hosting a no-on-call secrets daemon, I decided **OVHcloud Secret Manager** (managed, Vault-KV2-compatible) as the central secrets store, to achieve zero-ops custody, managed audit and EU sovereignty, accepting a paid OVH dependency (≈$0.70/mo) bounded by Vault-KV2 portability back to OpenBao.

## Context

- The compliance trajectory is RGPD now, SOC2 Type II within ~24 months. SOC2 logical-access controls require **per-secret-read audit logs** with **typically 1+ year retention** that the base layers (`.env`, `env_file`, CI secrets, Ansible Vault) do not provide.
- The paved road is **all-in on OVHcloud**: the application VPS (AgDR-0100 Docker Compose), host-level backups (AgDR-0089 restic → OVH Object Storage), and IaC provisioning (AgDR-0101 OpenTofu) all live in the OVH ecosystem. A secrets store that is *also* OVH-native therefore incurs **no cross-cloud egress and no second cloud-IAM surface** — which is precisely the objection that eliminated AWS/GCP/Azure Secrets Manager when this AgDR previously chose self-hosted OpenBao.
- **The cost of self-hosting was underweighted in the prior revision.** Running OpenBao on the single paved-road VPS means the operator owns: Shamir recovery-key custody + offline escrow, unseal material handling, reboot behaviour, Raft snapshot backups with quarterly recovery rehearsal, a CLI-only (no web UI since 2.1) workflow, and a single-node SPOF. For a no-on-call B2B SaaS this is real, recurring, human-time cost — not a one-time setup.
- **2026 ecosystem state (independent verification):** OVHcloud Secret Manager went **beta November 2025 → General Availability 2026-01-15**. It exposes a **REST API and a HashiCorp Vault KV2-compatible API "for migration reversibility"**, stores secrets in a **region of the operator's choice** (French datacentres for EU sovereignty), encrypts each secret with a key managed by **OVHcloud KMS** (FIPS 140-3), integrates **OVHcloud IAM** for fine-grained per-secret access control, versions every secret change (review/revert), and streams real-time + historical access audit to **OVHcloud Logs Data Platform**. Certified **FIPS 140-3, ISO 27001, PCI-DSS, HDS** (CSPN in progress).
- **KMS is plumbing, not a second product to operate.** Secret Manager *uses* an OVH KMS key as its encryption backend; the operator picks/owns one customer key. There is one service to integrate (Secret Manager); KMS is the at-rest crypto layer beneath it, separately metered but operationally invisible to the app.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **OVHcloud Secret Manager** (chosen) | Managed → zero custody ops (no unseal ceremony, no Shamir escrow, no Raft backup, OVH-managed replicated recovery); **same provider** as VPS + backups + IaC → no cross-cloud egress / second IAM; **Vault KV2-compatible API** → low-friction migration *and* reversibility back to OpenBao; per-secret audit via Logs Data Platform (no logrotate/disk to own); EU sovereignty (French DC, region-pinnable); FIPS 140-3 + ISO 27001 + PCI-DSS + HDS; versioning + OVH IAM RBAC built-in; GA since 2026-01-15 | Paid (no free tier, ≈$0.40–0.70/mo); proprietary + OVH lock-in (mitigated by Vault-KV2 portability); young GA (2026); audit retention bounded by Logs Data Platform plan; couples secrets availability to OVH control-plane uptime |
| **OpenBao** (prior choice → now runner-up) | MPL-2.0 + LF/OpenSSF governance; free-self-host; Vault-API-compatible; static auto-unseal removes the reboot ceremony | **Recurring no-on-call ops cost the paved road cannot absorb**: Shamir recovery-key custody + offline escrow, Raft snapshot backups + quarterly rehearsal, CLI-only (no UI), single-VPS SPOF, self-owned audit retention. Remains the **fallback if the paved road ever leaves OVH** — the Vault-KV2 portability guarantees a clean exit path |
| Vault HashiCorp | Industry reference; deepest features | **BSL license** since 2023 = relicense risk; same self-host ops burden as OpenBao with no upside |
| Infisical (self-host) | MIT core; modern web UI | Three-service stack (Node + Postgres + Redis) with documented small-VPS boot/migration failures; single `ENCRYPTION_KEY` no-rotation brick risk; 1-yr audit behind Enterprise paywall; open-core trapdoor |
| AWS / GCP / Azure Secrets Manager | Managed, audit, rotation | **Cross-cloud** from an OVH-native paved road → egress + a second cloud-IAM surface + data leaving the OVH/EU-sovereign perimeter. This is exactly the objection OVH Secret Manager dissolves by being same-provider |
| SOPS + age | Zero infra; Git-native; CNCF | **No read-audit** = SOC2 logical-access evidence gap; not a runtime central store. Stays as **complement** for at-rest-in-Git secrets |
| Doppler / Bitwarden SM | Good DX | Doppler: no self-host / not OVH-native, RGPD-awkward default. Bitwarden SM self-host needs MS SQL — heavy, not OVH-native |

## Decision

Chosen: **OVHcloud Secret Manager**, because (1) **the cloud-secrets-manager objection is provider-specific, and it does not bind here** — the prior revision eliminated AWS/GCP/Azure precisely because they are cross-cloud (egress + second IAM + data leaving the perimeter); OVH Secret Manager is the *same provider* the paved road already runs its VPS, backups and IaC on, so that objection evaporates while the managed benefits remain; (2) **the self-host ops cost is the real recurring expense**, not the ~$0.70/month fee — Shamir custody/escrow, reboot unseal, Raft backup + rehearsal, no-UI CLI and single-VPS SPOF are continuous no-on-call human-time costs that a managed service buys away; (3) **lock-in is explicitly bounded by the Vault KV2-compatible API** ("for migration reversibility"), so the runtime integration (a Vault-compatible KV v2 client per AgDR-0069) is portable back to OpenBao with an endpoint + auth swap — OpenBao stays the documented fallback if the paved road ever leaves OVH; (4) **the SOC2 audit requirement that drove the original decision is satisfied managed** — per-secret-read logs via OVHcloud Logs Data Platform, no logrotate/disk to own; (5) **EU sovereignty is first-class** — secrets pinned to French datacentres, FIPS 140-3 + ISO 27001 + PCI-DSS + HDS certified; (6) **it is the boring choice for an OVH-native shop** — using the platform provider's own managed secrets service is the low-surprise default once you are already all-in on that provider, the same way AgDR-0089 uses OVH Object Storage for backups.

This AgDR fixes the **central secrets manager for secrets consumed by application code**. It is **not** the universal store: off-the-shelf service containers (PostgreSQL, Valkey/Redis, MinIO/SeaweedFS) cannot authenticate to a secrets-manager API at boot, so their credentials are delivered via **Docker Compose `secrets:`** (`*_FILE` convention) — the second layer documented under Consequences. Detailed configuration (OVH IAM policy + access-certificate issuance, the Vault-KV2 endpoint wiring, KMS key selection + rotation, Logs Data Platform retention, region pinning, secret versioning conventions) follows the **official OVHcloud Secret Manager documentation** at implementation time. The application integration (a Vault-KV2 client loading secrets into the environment at boot) is pinned by [AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md).

## Consequences

- **Layered secrets architecture** on the paved road, each layer with a defined role. The dividing rule is **who consumes the secret**: code we write can authenticate to and fetch from the manager at boot; an off-the-shelf service container cannot — it reads its credential from a file or env var the platform hands it at startup. There is no single store because there is no single consumer.
  - **CI / forgejo Actions secrets** ([AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md)): workflow + deploy secrets only (registry push token, deploy SSH key).
  - **Ansible Vault** ([AgDR-0102](AgDR-0102-ansible-as-configuration-management.md)): host bootstrap secrets that travel with playbooks. **No longer carries OpenBao unseal/Shamir material** — that custody burden is removed by the managed store.
  - **OVHcloud Secret Manager**: runtime secrets fetched by **application code we write** (the API process: JWT signing secret, TOTP encryption key, third-party + OAuth API keys) — i.e. secrets whose consumer can make a Vault-KV2 API call at boot. Per-read audit to Logs Data Platform, OVH-IAM-scoped access.
  - **Docker Compose `secrets:`** (file-mounted, `*_FILE` convention): secrets consumed by **off-the-shelf service containers** that cannot call a secrets-manager API — PostgreSQL (`POSTGRES_PASSWORD_FILE`, AgDR-0083), Valkey/Redis, MinIO/SeaweedFS (`MINIO_ROOT_PASSWORD_FILE`, AgDR-0090), SMTP-consuming sidecars. Mounted read-only at `/run/secrets/<name>`; **preferred over plain env vars** per the Docker docs + CIS K8s 5.4.1 (env vars leak via `docker inspect`, `/proc/<pid>/environ`, crash dumps and logs). The Secret Manager has no reach here — these containers boot before, and without, any app process.
  - **Env vars (non-secret config only)**: `PORT`, hostnames, public URLs, log level, feature flags, the Secret Manager **endpoint** (`OVH_SECRET_MANAGER_ADDR`) — never a secret *value*.
  - **SOPS + age** (optional complement): secrets that genuinely belong in Git (encrypted `.env.example` defaults).
- **Zero self-hosted secrets footprint.** No `openbao`/`vault` Compose service, no `*.hcl` seal/storage config, no port 8200 listener on the VPS. The fitness function (`run-secret-manager-baseline.ts`) guards against regressing to a self-hosted secrets daemon.
- **Provisioning** via [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) (OpenTofu) where the OVH provider exposes the Secret Manager + KMS resources; otherwise the operator enables Secret Manager + creates the KMS key + IAM policy via the OVH control panel (documented in the project runbook). The dependent **KMS key** is selected/owned explicitly (one customer key), rotation per OVH KMS policy.
- **Audit log**: per-secret access streamed to OVHcloud Logs Data Platform; retention pinned to **≥1 year** (Logs Data Platform stream config) to align with the SOC2 trajectory.
- **Application integration** ([AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md)): the API loads its secrets at boot from the **Vault KV2-compatible endpoint** over **mutual TLS**, authenticating with an **OKMS access certificate** (client cert + private key) and verifying the server against the **OKMS CA** — OVH SM also offers token auth, but the paved road uses the access certificate (there is no bearer token). The non-secret endpoint (`OVH_SECRET_MANAGER_ADDR`) plus the cert/key/CA file paths (`OVH_SECRET_MANAGER_CERT` / `_KEY` / `_CA`) are injected as environment; no secret values in `.env`.
- **Reversibility**: because the endpoint speaks Vault KV2, migrating back to self-hosted OpenBao (or to GitLab Secrets Manager, also OpenBao-based) is an endpoint + auth swap, not a rewrite. OpenBao remains the documented fallback.
- **Re-evaluation triggers:**
  - The paved road leaves OVHcloud → the same-provider rationale collapses → migrate to self-hosted **OpenBao** (Vault-KV2 portability makes this clean) or the new host's native managed secrets service.
  - OVH Secret Manager pricing, availability SLA, or region/sovereignty guarantees materially regress.
  - A paved-road project's secret count grows such that per-version pricing becomes non-trivial → revisit batching / OpenBao.

## Baseline & Deviations

**Baseline:** [OVHcloud Secret Manager — product documentation](https://www.ovhcloud.com/en/identity-security-operations/secret-manager/) — **Accessed:** 2026-05-26
**Archived:** https://web.archive.org/web/20260522215024/https://www.ovhcloud.com/en/identity-security-operations/secret-manager/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| API surface | OVH offers both a native REST API and a HashiCorp Vault KV2-compatible API | Integrate via the **Vault KV2-compatible API** | Keeps the runtime client portable back to OpenBao/Vault (explicit "migration reversibility") and reuses the AgDR-0069 KV v2 loader; bounds the lock-in accepted in the cost exception |
| Region | Secret Manager is available in multiple regions; region is operator-chosen | Pin to a **French / EU datacentre** | RGPD data-sovereignty posture consistent with the rest of the OVH-native paved road |
| Audit retention | Access logs stream to Logs Data Platform; retention is operator/plan-defined | Pin **≥1 year** retention on the audit stream | SOC2 logical-access controls require ≥1-year per-read audit retention; vendor leaves it operator-defined |
| KMS key | Secrets are encrypted by an OVH-KMS-managed key; default handling is implicit | Select/own **one explicit customer KMS key** with a defined rotation policy | Explicit key custody + rotation is auditable evidence for SOC2 CC6.1; avoids relying on implicit defaults |
| Provisioning | Vendor docs lead with control-panel + API setup | Prefer **OpenTofu** (AgDR-0101) where the OVH provider exposes the resources, control-panel + runbook otherwise | Aligns with the paved-road IaC stance; control-panel fallback documented because the GA provider coverage (2026) may not yet expose every resource |

## Artifacts

- This AgDR
- Operational runbook: [`fragments/runbooks/ovh-secret-manager-okms.md`](../../fragments/runbooks/ovh-secret-manager-okms.md) (OKMS mTLS access — read/write/rotate a secret, the 3-layer split, who-uses-it)
- Fitness function: `scripts/fitness/run-secret-manager-baseline.ts` (no-self-hosted-secrets-daemon regression guard)
- Application integration: [AgDR-0069](AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md)
- Related: [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) (OVH Object Storage backups — same same-provider rationale), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md), [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md), [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md)

External sources:

- OVHcloud Secret Manager (product): <https://www.ovhcloud.com/en/identity-security-operations/secret-manager/>
- OVHcloud Secret Manager (Labs): <https://labs.ovhcloud.com/en/secret-manager/>
- OVHcloud Secret Manager (documentation portal): <https://help.ovhcloud.com/csm/en-documentation-manage-operate-secret-manager>
- OVHcloud Key Management Service (KMS): <https://www.ovhcloud.com/en/identity-security-operations/key-management-service/>
- OVHcloud ISO/IEC 27001, 27017, 27018 certifications: <https://www.ovhcloud.com/en/compliance/iso-27001-27017-27018/>
- OpenBao (runner-up / documented fallback): <https://openbao.org/docs/>
- HashiCorp Vault KV2 secrets engine (API the compatibility targets): <https://developer.hashicorp.com/vault/docs/secrets/kv/kv-v2>
- OVHcloud Secret Manager — Vault KV2-compatible API guide: <https://help.ovhcloud.com/csm/en-secret-manager-kv2-api>
- OVHcloud — Manage your OKMS access certificate (mTLS auth material): <https://support.us.ovhcloud.com/hc/en-us/articles/45416066039443-Manage-your-OKMS-access-certificate>
- Docker Compose — Manage secrets securely (the second-layer file-mount mechanism): <https://docs.docker.com/compose/how-tos/use-secrets/>
- PostgreSQL Docker Official Image — `*_FILE` secrets convention (off-the-shelf containers read secrets from files, not a manager API): <https://hub.docker.com/_/postgres>
- CIS Kubernetes Benchmark 5.4.1 — prefer secrets as mounted files over env vars: <https://avd.aquasec.com/compliance/kubernetes/cis-kubernetes-benchmarks-v1.23-1.23/5.4.1/>
