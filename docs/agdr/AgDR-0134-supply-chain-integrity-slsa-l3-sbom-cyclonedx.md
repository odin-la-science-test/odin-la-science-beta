---
id: AgDR-0134
timestamp: 2026-05-08T14:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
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
    script: scripts/fitness/run-supply-chain-integrity-slsa-l3-sbom-cyclonedx.sh
---

# Supply chain integrity — SLSA Level 3 + SBOM CycloneDX as canonical software supply chain umbrella

> In the context of a B2B SaaS paved-road needing supply-chain integrity for SOC2 + customer audits, where SLSA Level 3 + SBOM CycloneDX are supply-chain standards, I decided SLSA L3 + SBOM CycloneDX as the supply chain integrity baseline, to achieve audit-grade supply-chain posture, accepting build-pipeline complexity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **SLSA L3 + CycloneDX + Sigstore cosign + digest pinning** | OpenSSF-backed; Forgejo Actions native; 0 tokens; SOC2-aligned | Documentation + verify step in deploy |
| Notary v2 signing | OCI standard | Less adopted in 2026 than Sigstore |
| SPDX as primary SBOM | ISO standard | CycloneDX has better tooling ecosystem May 2026 |
| Paid SBOM SaaS (Snyk, Mend) | Hosted | Clash AgDR-0003 free preference |
| CISA SBOM Minimum Elements | US gov canonical | Defines what, not format; CycloneDX + SPDX include |
| Bespoke attestation | Custom | Re-invents SLSA |

## Decision

Adopt **SLSA Level 3 + CycloneDX SBOM (primary) + SPDX SBOM (cross-compat) + Sigstore cosign keyed signing (key in OVH Secret Manager per AgDR-0105; keyless Fulcio/OIDC unavailable on Forgejo) + dependency digest pinning + Verified Reproducible Builds aspiration** as canonical Supply Chain Integrity umbrella, **because** SLSA is the OpenSSF-backed industry-standard for build provenance (Google + Microsoft + Cisco contribute), CycloneDX is OWASP + ECMA-424 SBOM standard, Sigstore is the de-facto signing infrastructure (Kubernetes, Helm, npm 2024+), and the Forgejo Actions ecosystem provides native primitives (`cosign` for signing + OCI-referrer SLSA-provenance + SBOM attestations on the Forgejo Container Registry — **not** GitHub's `actions/attest-build-provenance`, which depends on the GitHub-only attestations API absent from Forgejo; see §1) — alternatives are either less adopted (Notary v2), paid (Snyk/Mend), or partial (CISA defines what but not format). 0 tokens.

### 1. SLSA L3 build provenance (extends AgDR-0107) — via `cosign attest`, NOT `attest-build-provenance`

**Platform constraint (corrected 2026-05-30):** `actions/attest-build-provenance` is **GitHub-specific** — it writes the attestation to the **GitHub attestations API** (`api.github.com/.../attestations`), which **Forgejo does not implement** (Forgejo v15.0 added only generic OIDC, not the attestation store). On the Forgejo Actions + Forgejo Container Registry (AgDR-0106/0107) stack, SLSA build provenance is therefore produced **platform-agnostically with `cosign`** — it attaches the in-toto SLSA provenance (`predicateType: https://slsa.dev/provenance/v1`) as a **separate OCI artifact (referrers API)** on the image, no GitHub API, reusing the same `cosign` keypair already used for signing (§3).

```yaml
# .forgejo/workflows/<api|web>-deploy.yml — after build-and-push, alongside the §3 cosign sign.
# Forgejo Actions exposes the GITHUB_* compatibility vars used below.
- name: Generate SLSA provenance predicate
  run: |
    cat > provenance.json <<EOF
    {
      "buildType": "https://forgejo.org/actions/workflow@v1",  # SLSA identifier URI, need not resolve # agdr-skip-url-check
      "builder": { "id": "${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}" },
      "invocation": {
        "configSource": {
          "uri": "git+${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}@${GITHUB_REF}",
          "digest": { "sha1": "${GITHUB_SHA}" },
          "entryPoint": "${GITHUB_WORKFLOW}"
        }
      },
      "metadata": { "buildInvocationId": "${GITHUB_RUN_ID}", "completeness": { "parameters": true } },
      "materials": [ { "uri": "git+${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}", "digest": { "sha1": "${GITHUB_SHA}" } } ]
    }
    EOF
- name: Attest SLSA provenance (cosign, keyed, no public Rekor)
  run: |
    cosign attest --yes --type slsaprovenance --predicate provenance.json \
      --key env://COSIGN_PRIVATE_KEY --tlog-upload=false "${IMAGE_REF}@${IMAGE_DIGEST}"
```

Verify at deploy (consumer): `cosign verify-attestation --type slsaprovenance --key /etc/cosign/public.key --insecure-ignore-tlog=true "${IMAGE_REF}@${IMAGE_DIGEST}"`. The attestation is an OCI referrer on the image manifest — works on the Forgejo Container Registry without any GitHub-only API. (Keyless/Fulcio is the alternative when an OIDC-trusted Sigstore instance is available; OLS uses the keyed path already established in §3.)

### 2. CycloneDX + SPDX SBOM (extends AgDR-0140 Trivy)

```yaml
#.forgejo/workflows/build.yml (after build)
# Registry path follows the AgDR-0106 convention: <forgejo-domain>/<org>/<service>:<tag>
- name: Generate CycloneDX SBOM
 run: trivy image --format cyclonedx --output sbom.cdx.json ${REGISTRY}/org/app:${{ github.sha }}
- name: Generate SPDX SBOM (cross-compat)
 run: trivy image --format spdx-json --output sbom.spdx.json ${REGISTRY}/org/app:${{ github.sha }}
- name: Attach SBOMs to release
 # upload-artifact@v4 is unsupported on Forgejo Actions (AgDR-0107 gotcha #4); pin v3
 uses: actions/upload-artifact@v3
 with: { name: sbom, path: 'sbom.*.json' }
```

### 3. Sigstore cosign image signing (extends AgDR-0106 Forgejo Container Registry) — KEYED, no Fulcio/OIDC

Keyed cosign signing per AgDR-0106 (key in OVH Secret Manager per AgDR-0105) — Forgejo Actions OIDC is not a Fulcio-trusted issuer, so the keyless path is unavailable; the registry path follows the AgDR-0106 convention `<forgejo-domain>/<org>/<service>`.

```yaml
- uses: sigstore/cosign-installer@v3
- name: Cosign sign image (keyed)
 run: cosign sign --yes --key env://COSIGN_PRIVATE_KEY --tlog-upload=false ${REGISTRY}/org/app@${{ steps.build.outputs.digest }}
```

Deploy step verification (public key, no Rekor/OIDC):

```bash
cosign verify --key /etc/cosign/public.key --insecure-ignore-tlog=true \
 ${REGISTRY}/org/app@${IMAGE_DIGEST}
```

### 4. Dependency digest pinning

```dockerfile
# deploy/dockerfiles/api.Dockerfile
FROM node:22-alpine@sha256:abc123... # NOT node:22-alpine
```

```yaml
#.forgejo/workflows/*.yml
uses: actions/checkout@v4.2.2 # OK if + commit SHA
uses: actions/checkout@a5ac7e51b41094c92402da3b24376905380afc29 # better
```

Renovate (AgDR-0110) auto-bumps with PR review.

### 5. OpenSSF Scorecard

```yaml
#.forgejo/workflows/scorecard.yml
on: { schedule: [{ cron: '0 6 * * 1' }] }
jobs:
 analysis:
 # self-hosted Forgejo runner (AgDR-0107); no GitHub-only code-scanning upload
 runs-on: [self-hosted, linux, docker, ovh-eu]
 steps:
 - uses: ossf/scorecard-action@v2
   with: { results_file: results.sarif, results_format: sarif }
 # Forgejo has no GitHub code-scanning API; publish the SARIF as a build artifact instead
 - uses: actions/upload-artifact@v3
   with: { name: scorecard-sarif, path: results.sarif }
```

### 6. License compliance gate

```yaml
- name: License compliance (CycloneDX)
 run: |
 # Fail if AGPL/GPL detected in production deps (not transitive devDeps)
 jq -e '.components[] | select(.licenses[]?.license.id | test("(AGPL|GPL-[23])")) |.name' sbom.cdx.json && exit 1 || exit 0
```

### 7. Reproducibility manifest

```json
//.forgejo/build-manifest.json (emitted per build)
{ "node": "22.11.0", "pnpm": "10.0.0", "baseImage": "node:22-alpine@sha256:abc", "commit": "sha", "buildFlags": "..." }
```

### 8. Trip wires

- **SLSA L4** (deprecated in v1.1; L3 is current ceiling): no upgrade target in 2026
- **Hardware-backed signing keys** (HSM): trip wire for high-stakes regulated workloads
- **Sigstore self-hosted**: trip wire if Sigstore public infrastructure SLA insufficient
- **Reproducible builds full**: aspiration; binary equivalence requires deterministic Docker (epoch=0) + npm registry mirroring + significant work

## Consequences

### Cost

SLSA / CycloneDX / SPDX / Sigstore / OpenSSF Scorecard / Trivy = **€0/mo** (open source). Zero new vendor.

### Anti-patterns explicitly forbidden

- Container images deployed without SLSA attestation
- SBOM not generated per build (audit failure)
- Image without cosign signature (tampering window)
- Dockerfile `FROM image:tag` instead of `image@sha256:digest`
- GHA `uses: org/action@v1` instead of digest
- AGPL/GPL in production dependencies (license_osi conflict)
- Skipping OpenSSF Scorecard weekly scan
- Bespoke build provenance instead of the SLSA in-toto predicate attached via keyed `cosign attest` (§1) — note `actions/attest-build-provenance` is GitHub-only and unusable on Forgejo
- Keyless / Fulcio-OIDC cosign signing (Forgejo OIDC is not a Fulcio-trusted issuer — use keyed cosign per §3)

### Token budget

McKinley innovation tokens spent: **0**. SLSA + CycloneDX + Sigstore are industry-standard.

## Baseline & Deviations

**Baseline:** [SLSA v1.1 specification](https://slsa.dev/spec/v1.1/) + [CycloneDX SBOM specification](https://cyclonedx.org/specification/overview/) + [Sigstore](https://www.sigstore.dev/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260507220307/https://slsa.dev/spec/v1.1/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| SLSA target level | SLSA defines L0-L3 (L4 deprecated) | L3 (build platform isolation + non-falsifiable provenance) as ceiling target | L3 is current SLSA ceiling; achievable on Forgejo Actions by attaching the in-toto SLSA predicate via keyed `cosign attest` as an OCI referrer (§1) — `actions/attest-build-provenance` is GitHub-only and not usable on Forgejo |
| Provenance signing path | Sigstore docs document both keyless (OIDC via Fulcio) and keyed signing as SLSA L3-valid | Keyed cosign with key in OVH Secret Manager (per AgDR-0105) | Forgejo Actions OIDC is not a Fulcio-trusted public issuer, so the keyless path is unavailable; keyed cosign produces equivalent SLSA L3 attestations, attached as OCI referrers with the transparency log disabled (`--tlog-upload=false`) since no Forgejo-side Rekor instance exists |
| SBOM format | CycloneDX (OWASP, ECMA-424) and SPDX (Linux Foundation, ISO/IEC 5962:2021) are both industry-recognised | CycloneDX primary; SPDX emitted alongside for cross-tool compatibility; both generated by Trivy native | CycloneDX has better tooling ecosystem in 2026; SPDX cross-emission costs ~0 and unlocks SPDX-only consumers |
| Image signing | Sigstore documents cosign keyless + keyed | cosign keyed signing with OVH-Secret-Manager-stored key; deploy verifies via `cosign verify --key /etc/cosign/public.key` | Fail-closed verification at deploy gate prevents image tampering between CI and runtime |
| Dependency pinning | SLSA mentions hermetic builds; concrete pinning rules platform-dependent | Dockerfile `FROM image@sha256:digest` (NOT `image:tag`); GHA `uses: org/action@sha256:digest` (NOT `@v1`); pnpm-lock.yaml committed; Renovate auto-bumps with PR | Sharper than baseline; zizmor `unpinned-uses` (AgDR-0028) is the mechanical enforcement |
| Reproducible builds | SLSA L3 does not require reproducibility (L4 did, deprecated) | Aspirational only; emit reproducibility manifest (Node version, pnpm version, base image digest, build flags) per build for forensic reproduction | Full reproducibility (epoch=0 Docker layers, npm mirror) is high-effort; manifest is the achievable subset |
| OpenSSF Scorecard | Not part of SLSA baseline | Weekly scan + SARIF upload to Forgejo Container Registry security tab | Defence-in-depth against supply-chain practices drift; trended in Grafana |

## Artifacts

- Build workflow: `.forgejo/workflows/build.yml`
- SBOM artifacts: `sbom.cdx.json`, `sbom.spdx.json` per build
- Cosign verify in deploy: `deploy/scripts/verify-image.sh`
- Build manifest: `.forgejo/build-manifest.json` per build
- OpenSSF Scorecard: `.forgejo/workflows/scorecard.yml`
- Extends: AgDR-0107 (CI provenance), 0069 (Trivy SBOM), 0066 (license compliance), 0105 (Forgejo Container Registry + Sigstore)

External sources:

- [SLSA v1.1 specification](https://slsa.dev/spec/v1.1/)
- [actions/attest-build-provenance (GitHub)](https://github.com/actions/attest-build-provenance)
- [CycloneDX SBOM specification (OWASP, ECMA-424)](https://cyclonedx.org/specification/overview/)
- [SPDX SBOM specification (Linux Foundation, ISO/IEC 5962:2021)](https://spdx.github.io/spdx-spec/)
- [Sigstore (cosign + Fulcio + Rekor)](https://www.sigstore.dev/)
- [OpenSSF Scorecard](https://github.com/ossf/scorecard)
- [Trivy SBOM generation](https://trivy.dev/latest/docs/supply-chain/sbom/)
- [CISA SBOM Minimum Elements (cross-reference)](https://www.cisa.gov/sbom)

## Implementation notes

### SLSA L3 attestation path (cosign keyed signing)

Forgejo Actions OIDC is not currently a Fulcio-trusted public issuer per `docs.sigstore.dev/certificate_authority/oidc-in-fulcio/`. The Sigstore project documents that keyed signing produces SLSA L3 valid attestations identical to the keyless variant per `docs.sigstore.dev/cosign/signing/overview/`. The paved-road path:

1. **Generate cosign signing key** (one-time): `cosign generate-key-pair` → private key encrypted with passphrase.
2. **Store in OVH Secret Manager** per [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md): `secret/cosign/signing-key`.
3. **Forgejo Actions workflow** fetches key into ephemeral runtime, signs image via `cosign sign --key env://COSIGN_KEY...`, attaches in-toto attestation alongside the image in Forgejo Container Registry per [AgDR-0106](AgDR-0106-forgejo-container-registry-as-canonical.md).
4. **Deploy step** verifies via `cosign verify --key /etc/cosign/public.key --insecure-ignore-tlog=true` — fail-closed if attestation missing or signature invalid.
5. **Transparency log**: signing and attestation run with `--tlog-upload=false` (no public Rekor), because Forgejo provides no Rekor instance and the keyed-with-OVH-Secret-Manager model already establishes signer provenance; verification correspondingly passes `--insecure-ignore-tlog=true`. Re-enabling Rekor is a trip wire if a self-hosted Sigstore stack is adopted (below).

### Trip wires (Sigstore self-host)

- **Adopt full self-hosted Sigstore stack (Fulcio + Rekor)** when EITHER (a) Forgejo OIDC becomes a Fulcio-trusted public issuer (would enable keyless natively), OR (b) SOC 2 / ISO 27001 audit explicitly requires keyless OIDC UX, OR (c) cosign key rotation becomes operationally painful at scale.

### Other notes

- **CycloneDX SBOM via Trivy**: Trivy native CycloneDX emission is platform-agnostic.
- **OpenSSF Scorecard**: workflow runs at `.forgejo/workflows/scorecard.yml`; Scorecard scans the Forgejo-hosted repo via its `--commit` and `--repo` flags.
- **Build manifest + license compliance gate**: run in Forgejo Actions.

The forge migration affects only the signing-mechanism plumbing; SLSA L3 target, CycloneDX as primary SBOM format, dependency digest pinning, reproducibility manifest aspiration, OpenSSF Scorecard, and license compliance gate are unaffected.
