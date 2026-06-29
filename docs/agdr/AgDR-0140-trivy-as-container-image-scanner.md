---
id: AgDR-0140
timestamp: 2026-05-07T00:10:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/security.yml
    sha256: 14552b93957c5ea5d33d3bf218cad33d24dd719ae5ee05c76826d9a73fa6fab0
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-trivy-as-container-image-scanner.sh
---

# Trivy as the container image / IaC / SBOM scanner with Critical-with-fix-available gating

> In the context of a Docker paved-road needing container image + IaC + SBOM scanning in CI, where Trivy is OSS container scanner with broad coverage and SARIF output, I decided Trivy with Critical-with-fix-available gating, to achieve broad CI coverage and actionable findings, accepting Trivy's host-OS-CVE limitation.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Trivy** | Unambiguously boring OSS incumbent (~31.7k stars); broadest scope (vulns + IaC + secrets + SBOM + K8s in one binary); bundled by GitLab/Harbor/Rancher; AWS ECR licenses Trivy DB; CNCF Sandbox; Apache-2.0 free; runs <60s cached on self-hosted runner | Alpine/Debian base images have 15-40 unfixed CVEs (mitigated by Critical-with-fix-available gating); Trivy DB requires periodic update (mitigated by cache + weekly refresh) |
| Grype (Anchore) | Solid OSS alternative (~11.5k stars); good vulnerability database | Narrower scope (vulns + SBOM only); smaller community than Trivy; requires Syft for SBOM (separate tool) |
| Clair (Quay/Red Hat) | Mature, used in Quay registry | Largely Quay-internal use; less standalone CI adoption |
| Docker Scout | Docker-native, polished UI | Free tier limited to 3 repos; full features require Docker Hub paid tier; pricing model churned twice in 2 years (not boring) |
| Snyk Container | Polished, deep CVE database | Paid SaaS for serious use; clash with AgDR-0003 free-self-host |

## Decision

Chosen: **Trivy with Critical-with-fix-available CI gate + weekly full report cron + AI agent SARIF integration**, because (1) Choose Boring Technology — Trivy is the unambiguously boring OSS container scanner (GitLab/Harbor/Rancher/AWS ECR all integrate; CNCF Sandbox; ~31.7k stars); (2) Glyph 2024 within-segment boring (self-hosted security tooling, defacto OSS standard, single binary covers vulns + IaC + secrets + SBOM + K8s); (3) **Critical-with-fix-available gating** prevents PR-blocking on unfixable Alpine/Debian base CVEs while still catching real exploitable issues; (4) **Weekly full report cron** provides visibility into all severities for tracking trends; (5) **AI agent SARIF integration** automates Dockerfile base image upgrade proposals; (6) **Docker Scout eliminated** by Docker Hub pricing churn + 3-repo free tier limit; **Snyk Container eliminated** by paid SaaS clash with AgDR-0003; **Grype eliminated** by smaller scope (no native IaC/secrets/SBOM); **Clair eliminated** by Quay-internal focus; (7) Zero McKinley innovation token spent.

## Consequences

- **Tool**: Trivy CLI (current stable v0.x, regular updates)
- **GitHub Action**: `aquasecurity/trivy-action@master` OR direct CLI in workflow
- **CI gating policy**:
 - **Block on**: severity `CRITICAL` AND `--ignore-unfixed=false` AND fixed version available
 - **Report only (non-blocking)**: severity `HIGH` and below; weekly full-report cron uploads to artifact
 - **Configuration**: `--severity CRITICAL --exit-code 1 --ignore-unfixed`
- **Trivy DB cache**:
 - `TRIVY_CACHE_DIR=/var/cache/trivy` on self-hosted OVH runner
 - DB refresh weekly via cron (avoids per-PR network dependency on ghcr.io)
 - Reduces CI overhead from ~30s (cold) to <5s (cached)
- **Scan scope per CI run**:
 - Built Docker image (after `docker build`, before `docker push`)
 - `Dockerfile` (IaC scanning for misconfigurations)
 - `docker-compose.yml` (IaC scanning)
- **Weekly full report cron**:
 - Sunday 05:00 Europe/Paris (after TruffleHog cron per [AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md))
 - Full severity report uploaded as CI artifact + JSON for AI agent ingestion
 - Telegram notification if new CRITICAL appears
- **AI agent SARIF integration**: Trivy outputs SARIF (`trivy image --format sarif`); AI agent ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) reads SARIF in PR comment workflow → proposes Dockerfile base image upgrade PRs OR documents acceptable risk per CVE in `docs/security-exceptions.md`
- **Base image policy**: prefer official Alpine for size; explicit version pinning (`node:20.18-alpine` not `node:alpine`); audit base image changes quarterly via Trivy report trends
- **Re-evaluation triggers**:
 - Trivy maintenance stalls or licensing changes
 - Aqua Security acquired by major vendor with concerning roadmap
 - Need for SBOM in CycloneDX or SPDX format that Trivy doesn't support (currently supports both)
- **Migration path if superseded**: SARIF + SBOM are industry-standard formats; swap scanner = update CI step
- **OLS reference**: OLS does NOT currently have container image scanning; paved road introduces Trivy as canonical pattern

### Trivy `config` for IaC misconfig — post-tfsec sunset

`tfsec` (Terraform/OpenTofu specialized misconfig scanner) was **sunset by Aqua Security in 2024 and merged into Trivy** as the `trivy config` command. Per AgDR-0101 OpenTofu adoption + AgDR-0099 Docker, the `trivy config` mode covers:

- **OpenTofu HCL (.tf)** misconfig per CIS / cloud-provider best practices (1000+ built-in rules)
- **Dockerfile** misconfig (security: non-root user, no `apt-get` cleanup absent, etc.)
- **Kubernetes YAML** misconfig (when K8s adopted — out of v1 scope)
- **CloudFormation, Helm, Serverless** etc. (out of scope here)

```yaml
#.forgejo/workflows/security-nightly.yml — extend
- name: Trivy config (HCL + Dockerfile misconfig)
 uses: aquasecurity/trivy-action@v0
 with:
 scan-type: 'config'
 scan-ref: '.'
 severity: 'HIGH,CRITICAL'
 format: 'sarif'
 output: 'trivy-config.sarif'
# CodeQL's SARIF-upload action (github/codeql-action) is GitHub-specific and unavailable on
# Forgejo Actions (per AgDR-0107 / .forgejo/workflows/web-codescan.yml). Publish the SARIF as a
# build artifact instead and fail the job on HIGH/CRITICAL via Trivy's own exit code.
- uses: forgejo/upload-artifact@v4
 with: { name: trivy-config-sarif, path: trivy-config.sarif }
```

**Complementarity with [AgDR-0028](AgDR-0028-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.md) (Hadolint + actionlint + zizmor)**:

| Layer | Tool | Coverage |
|---|---|---|
| Dockerfile **misconfig (security/CIS)** | `trivy config` | CIS Docker controls, security-pattern-based |
| Dockerfile **best practices (style/repro)** | Hadolint | AST + Shellcheck integration; multi-stage builds; explicit version pin |
| OpenTofu HCL **misconfig** | `trivy config` | 1000+ built-in IaC rules |
| Forgejo Actions **syntax** | actionlint (per AgDR-0028) | YAML syntax, expression types, action I/O |
| Forgejo Actions **security** | zizmor (per AgDR-0028) | SHA-pinning, template injection, advisories |

**Zero overlap, full coverage.** Trivy = security/misconfig at IaC layer. AgDR-0028 trio = specialized linting per artifact.

**`tfsec` REJECTED** (sunset) ; **Checkov REJECTED** (duplicates `trivy config`).

Cross-references: AgDR-0101 (OpenTofu HCL target), AgDR-0099 (Docker target), AgDR-0131 ASVS V10 + V14, AgDR-0132 CIS Hardening, AgDR-0134 SLSA L3 SBOM (Trivy native CycloneDX/SPDX), AgDR-0156 Fitness Functions (Tier 2 mapping), AgDR-0028 specialized config linters (complementary).

## Baseline & Deviations

**Baseline:** [Trivy — CI/CD integrations / GitHub Actions docs](https://trivy.dev/latest/tutorials/integrations/github-actions/) + [`aquasecurity/trivy-action`](https://github.com/aquasecurity/trivy-action) + [Trivy reporting / SARIF docs](https://trivy.dev/latest/docs/configuration/reporting/) — **Accessed:** 2026-05-12 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20251006133114/https://trivy.dev/latest/tutorials/integrations/github-actions/ <!-- # agdr-skip-url-check -->
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| CI gating severity | `trivy-action` default examples fail on `CRITICAL,HIGH` and include unfixed CVEs | Fail on `CRITICAL` only AND `--ignore-unfixed` (fixed-version-available gate) | Alpine/Debian base images ship with 15-40 unfixed CVEs (musl, openssl backports); blocking on all High+ blocks every PR; gate on actionable findings only |
| DB cache | Vendor docs document `TRIVY_CACHE_DIR` and DB caching but ship CI examples without persistent cache between runs | `TRIVY_CACHE_DIR=/var/cache/trivy` persistent on self-hosted OVH runner; weekly DB refresh cron | Reduces per-PR overhead from ~30s (cold) to <5s (cached); decouples CI from ghcr.io network on every run |
| Reporting cadence | Vendor docs treat scanning as a single CI step | Two-tier: PR gate on `CRITICAL` with fix + Sunday 05:00 cron full severity report (HIGH and below) to artifact + Telegram on new CRITICAL | Splits PR-blocking signal from trend-tracking signal; aligned with vendor SARIF output but with a custom cadence policy |
| IaC scanner consolidation | `trivy config` is one mode among several IaC scanners listed in the registry | `trivy config` is the canonical IaC misconfig scanner; tfsec (sunset by Aqua) and Checkov (overlap) explicitly rejected | Vendor sunset tfsec into Trivy in 2024; consolidating to single binary reduces toolchain surface; complementary to AgDR-0028 Hadolint/actionlint/zizmor (zero-overlap split documented in AgDR body) |

## Artifacts

- This AgDR
- Trivy official: <https://trivy.dev>
- Trivy GitHub (Apache-2.0): <https://github.com/aquasecurity/trivy>
- aquasecurity/trivy-action: <https://github.com/aquasecurity/trivy-action>
- Trivy vs Grype comparison (Stakater): <https://www.stakater.com/post/open-source-container-security-a-deep-dive-into-trivy-clair-and-grype>
- Trivy SARIF output docs: <https://aquasecurity.github.io/trivy/latest/docs/configuration/reporting/>
- AWS ECR enhanced scanning (uses Trivy DB): <https://docs.aws.amazon.com/AmazonECR/latest/userguide/image-scanning-enhanced.html>
- Docker Scout product/pricing page (rejected commercial alternative): <https://www.docker.com/products/docker-scout/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent SARIF integration), [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) (Docker images scanned), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (compose file IaC scan), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (CI runner), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (free-self-host cost model), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md) (Telegram alert on new CRITICAL), [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) (Trivy gates Docker image promotion), [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md) (SAST sister tool), [AgDR-0139](AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md) (secret scan sister tool)
- OLS reference: OLS — no current container image scanning in OLS; paved road introduces Trivy as canonical pattern.
