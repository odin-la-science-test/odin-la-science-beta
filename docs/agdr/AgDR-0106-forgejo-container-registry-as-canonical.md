---
id: AgDR-0106
timestamp: 2026-05-09T22:00:00Z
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
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/build.yml
    sha256: f4460203392b782b45d7b6b5cee21321daa5cca862645d402511e0b2a203329c
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-forgejo-container-registry-as-canonical.sh
---

# Forgejo Container Registry (OCI-compliant, built-in) as canonical container registry; GHCR / Harbor self-hosted / OVH Managed Private Registry / Docker Hub / AWS ECR / Quay.io / Distribution OSS rejected

> In the context of a Forgejo paved-road needing a container registry, where Forgejo's built-in OCI-compliant container registry avoids adding Harbor/Quay as separate infrastructure, I decided Forgejo Container Registry as canonical, to achieve registry-with-source-code consolidation, accepting Forgejo registry's smaller ecosystem vs Harbor.

## Options Considered

| Option                                            | Pros                                                                                                                                                     | Cons                                                                                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Forgejo Container Registry (built-in, OCI v1)** | Native Forgejo integration; same auth as VCS; backup transitive via AgDR-0089; cosign + Trivy + Renovate compat; 0 new vendor / credentials / ops burden | Cosign keyless via Fulcio not yet trusted (mitigated: cosign with OVH Secret Manager key)                                                                                    |
| GitHub Container Registry (`ghcr.io`)             | Mature, well-documented                                                                                                                                  | **Clash AgDR-0012 Forgejo VCS** — separate auth, US data residency, separate vendor                                                                               |
| Harbor self-hosted on OVH VPS                     | CNCF graduated, production-grade RBAC + scanning + replication                                                                                           | Postgres + Redis + Trivy + Notary + blob store + TLS + backup discipline = 6 services to operate; disproportionate ops vs Forgejo Registry already covering needs |
| OVH Managed Private Registry (Harbor managed)     | EU-resident managed, 5 TB traffic M/L tiers, Trivy native                                                                                                | Paid; redundant since Forgejo Registry already on OVH + EU-resident by construction                                                                               |
| Docker Hub                                        | Original, familiar                                                                                                                                       | Rate limits 100/6h anonymous + 200/6h auth = production-deploy risk on OVH NAT; paid Pro $11/seat                                                                 |
| AWS ECR                                           | Mature, AWS-integrated                                                                                                                                   | Paid + AWS-coupled — clash AgDR-0100 OVH + AgDR-0003                                                                                                              |
| Quay.io (Red Hat)                                 | Public free                                                                                                                                              | Paid private + separate vendor relationship + no edge over Forgejo Registry                                                                                       |
| Distribution OSS (`distribution/distribution`)    | Minimal blob store                                                                                                                                       | No UI / RBAC / scanning / cosign — worse than every alternative; Forgejo Registry uses it internally                                                              |
| `:latest` floating tag for production             | Simple                                                                                                                                                   | Non-reproducible deploys; security risk; production anti-pattern                                                                                                  |

## Decision

Adopt **Forgejo Container Registry** as the canonical container registry on the paved road, **because**:

1. It is the first-party registry subsystem of the AgDR-0012-chosen Forgejo forge — zero-config integration, native auth via Forgejo tokens, same RBAC as VCS, same backup chain via AgDR-0089.
2. It is OCI v1 compliant — Docker / Podman / cosign / Trivy / Renovate all work without registry-specific adapters.
3. It eliminates a separate vendor relationship (no GitHub Container Registry, no AWS ECR, no Docker Hub) consistent with the AgDR-0012 rewrite-over rationale (EU sovereignty + free-self-host + cohesion).
4. The cosign-keyless-via-Fulcio-OIDC limitation (Forgejo OIDC not yet Fulcio-trusted) is mitigated by cosign-with-key-in-OVH-Secret-Manager — produces SLSA L3 valid attestations identical to keyless variant.
5. Zero new vendor / credentials / ops burden — transitive on the AgDR-0012 + AgDR-0105 + AgDR-0089 already-committed stack.

Operational configuration (concrete `.forgejo/workflows/build.yml` template, Forgejo registry URL, token rotation cron, Trivy severity thresholds) belongs in `.forgejo/workflows/*.yml` + Ansible deploy role + Forgejo repo settings and is **out of scope for this AgDR**. **Cleanup retention values are now in scope of [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md)** (Forgejo v11+ native per-owner cleanup rules).

## Consequences

### Registry URL convention

`<forgejo-domain>/<org>/<service>:<tag>` (e.g., `forgejo.example.com/odin-la-science/api:abc1234`). The Forgejo domain is the same domain that serves the Forgejo web UI — single TLS cert, single Caddy reverse-proxy entry per AgDR-0103.

### Tagging convention (preserved from previous AgDR-0106)

- **Immutable**: `<registry>/<org>/<service>:<git-sha>` for production deploys (reproducible)
- **Mutable**: `<registry>/<org>/<service>:main` for "current main" reference
- **Release**: `<registry>/<org>/<service>:<service>-v<semver>` per semantic-release AgDR-0108
- **NEVER**: `:latest`

### Cosign signing mode = KEYED (not keyless)

```yaml
#.forgejo/workflows/build.yml excerpt
- name: Fetch cosign key from OVH Secret Manager
 run: |
 echo "${{ secrets.COSIGN_KEY }}" > /tmp/cosign.key
 echo "${{ secrets.COSIGN_PASSWORD }}" > /tmp/cosign.pwd

- name: Cosign sign image
 run: |
 cosign sign --key /tmp/cosign.key \
 --yes \
 ${REGISTRY}/${{ github.repository_owner }}/api@${{ steps.build.outputs.digest }}
```

The cosign private key is generated once, stored encrypted in OVH Secret Manager per AgDR-0105, injected as a Forgejo Actions secret. The public key is distributed for verification at deploy time. Trip wire: migrate to keyless Fulcio OIDC if/when Forgejo OIDC becomes Fulcio-trusted OR self-hosted Sigstore stack is adopted.

### Verify before deploy (OVH VPS deploy script)

```bash
# On OVH VPS deploy script (Ansible per AgDR-0102)
cosign verify --key /etc/cosign/public.key \
 ${REGISTRY}/<org>/api@<digest>

docker pull ${REGISTRY}/<org>/api@<digest>
docker compose up -d api
```

Failed signature verification = abort deploy.

### Retention policy

Forgejo exposes package management API for cleanup. Scheduled workflow runs weekly:

- Keep last 30 git-sha digest tags per service
- Keep all release tags (`<service>-v<semver>`)
- Keep `:main` mutable tag (latest pointer)
- Delete intermediate dangling tags

### Tier-2 fitness function (per AgDR-0156)

Verification = `.forgejo/workflows/build.yml` exists + contains cosign sign step + Trivy pre-push step. Tier-2 because the verifier is a workflow file pattern, not a runtime check.

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

| Prior AgDR                          | How AgDR-0106 verifies it               |
| ----------------------------------- | --------------------------------------- |
| AgDR-0099 / 0100 (Docker / Compose) | provides OCI registry primitive         |
| AgDR-0140 (Trivy)                   | pre-push scan blocks vulnerable images  |
| AgDR-0134 (SLSA L3 + SBOM)          | cosign signatures on every pushed image |
| AgDR-0110 (Renovate)                | digest tracking for image updates       |

### Anti-patterns explicitly forbidden

- `:latest` floating tag for production deploys
- Docker Hub for production pull (rate-limit risk)
- User password broad-scoped for VPS deploy auth (fine-scoped PAT only)
- Skip cosign signing (clash AgDR-0134)
- Skip Trivy pre-push (clash AgDR-0140)
- Skip retention policy (storage growth unbounded on VPS disk — materialised by [AgDR-0196](AgDR-0196-forgejo-container-registry-retention-policy.md) Forgejo native cleanup rules + [AgDR-0194](AgDR-0194-kubelet-image-garbage-collection-tuning-for-disk-constrained-nodes.md) kubelet imageGC + [AgDR-0195](AgDR-0195-systemd-timer-for-periodic-docker-volume-and-image-prune.md) systemd Docker prune timer)
- Storing cosign private key in plaintext (clash AgDR-0105 OVH Secret Manager mandatory)
- Self-hosting a separate Harbor on same VPS (SPOF + disproportionate ops)

### Trip wires documented

- **Reopen self-hosted Sigstore stack (Fulcio + Rekor)** if SLSA L3 audit explicitly requires keyless OIDC UX OR if cosign-key rotation becomes operationally painful at scale.
- **Reopen Harbor self-hosted** when team adopts Kubernetes AND production Postgres/Redis already operated AND multi-region / multi-tenant registry needs emerge.
- **Reopen OVH Managed Private Registry** ONLY if Forgejo Container Registry hits scalability limits at production scale that managed Harbor would solve.
- **Reopen GitHub Container Registry** ONLY if AgDR-0012 ever reverts to GitHub VCS — would re-trigger this AgDR cascade.

### Token budget

McKinley innovation tokens spent: **0** (transitive on AgDR-0012 Forgejo). Forgejo Container Registry is the first-party registry subsystem of the AgDR-0012-chosen forge; cosign + Trivy + OVH Secret Manager already in supply-chain stack.

## Baseline & Deviations

**Baseline:** [Forgejo Container Registry documentation](https://forgejo.org/docs/latest/user/packages/container/) + [Sigstore cosign signing modes](https://docs.sigstore.dev/cosign/signing/overview/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260429202130/https://forgejo.org/docs/latest/user/packages/container/
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect                             | Baseline recommendation                                          | Our choice                                                                                    | Rationale                                                                                                            |
| ---------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Cosign signing mode                | Sigstore docs present keyless Fulcio OIDC as default modern path | Keyed signing with private key in OVH Secret Manager (per AgDR-0105)                          | Forgejo Actions OIDC tokens are not Fulcio-trusted issuers; produces SLSA L3 valid attestations identical to keyless |
| Authentication for CI push         | Forgejo docs show user PAT or password basic auth                | Job-scoped automatic token (`${{ secrets.GITEA_TOKEN }}` / `${{ github.token }}` alias) in CI | Avoids long-lived credentials in workflows; matches Forgejo Actions transparent token injection                      |
| Authentication for VPS deploy pull | Forgejo docs allow user account credentials                      | Fine-scoped Forgejo PAT with `read:package` only, rotated 90 days via OVH Secret Manager                 | Least-privilege; rotation cadence aligned AgDR-0105 secrets policy                                                   |
| Image tagging                      | Forgejo / OCI docs allow any tag including `:latest`             | Immutable `<git-sha>` for deploys + `:main` mutable + release tags; `:latest` forbidden       | Reproducible production deploys; `:latest` is industry-recognized anti-pattern                                       |
| Retention                          | Forgejo registry retains all pushed blobs by default             | Scheduled cleanup workflow: last 30 git-sha digests + all release tags + `:main`              | VPS disk is finite; unbounded growth is an operational risk                                                          |
| Pre-push scanning                  | Forgejo registry does not mandate scanning                       | Trivy CRITICAL/HIGH scan before push gates the workflow per AgDR-0140                         | Vulnerable images must not land in registry                                                                          |

## Artifacts

- Build/push workflow: `.forgejo/workflows/build.yml`
- Cleanup workflow: `.forgejo/workflows/cleanup-images.yml` (Forgejo API + scheduled cron)
- Deploy script (Ansible per AgDR-0102): `deploy/ansible/roles/deploy/tasks/main.yml` (cosign verify + docker pull + compose up)
- VPS Forgejo auth (Ansible): `deploy/ansible/roles/docker/tasks/forgejo-login.yml` (fine-scoped PAT from OVH Secret Manager)
- Cosign key management (OVH Secret Manager path): `secret/cosign/signing-key`
- Runbook: `docs/runbooks/container-registry.md` (token rotation, key rotation, retention policy, scaling triggers)

External sources:

- [Forgejo Container Registry documentation](https://forgejo.org/docs/latest/user/packages/container/)
- [OCI Distribution Specification v1.0](https://github.com/opencontainers/distribution-spec)
- [Sigstore cosign signing modes (keyed + keyless)](https://docs.sigstore.dev/cosign/signing/overview/)
- [Sigstore Fulcio OIDC trusted issuers (does not include Forgejo as of 2026)](https://docs.sigstore.dev/certificate_authority/oidc-in-fulcio/)
- [Harbor (rejected — disproportionate ops)](https://goharbor.io/)
- [OVH Managed Private Registry (rejected — redundant with Forgejo on OVH)](https://www.ovhcloud.com/en/public-cloud/managed-private-registry/)
- [Docker Hub pull rate limits (rejected — production risk)](https://docs.docker.com/docker-hub/usage/pulls/)
- [Trivy (per AgDR-0140)](https://trivy.dev)
- [Dan McKinley — Choose Boring Technology](https://boringtechnology.club/)
