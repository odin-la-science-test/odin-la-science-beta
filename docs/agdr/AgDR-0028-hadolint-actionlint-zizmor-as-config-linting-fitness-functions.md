---
id: AgDR-0028
timestamp: 2026-05-09T10:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-3.0-or-later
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
    script: scripts/fitness/run-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.sh
---

# Hadolint + actionlint + zizmor as config-linting fitness functions (Tier-2 trio)

> In the context of a paved-road with Dockerfiles + Forgejo Actions workflows needing config linting, where Hadolint + actionlint + zizmor is OSS config-linting trio, I decided Hadolint + actionlint + zizmor as Tier-2 config-linting fitness functions, to achieve CI-time config validation, accepting three-tool orchestration.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Hadolint + actionlint + zizmor (specialized trio)** | Best-in-class per artifact ; complement Trivy ; 0 token ; no DSL learning curve | 3 separate tool configs to maintain |
| OPA + Conftest umbrella | Single Rego language for all configs ; future K8s ready | Re-implements ~90% of specialized tools ; Rego DSL learning curve ; over-engineered without K8s |
| Checkov | 1000+ built-in rules ; Python custom policies | Duplicates Trivy `config` post-tfsec sunset |
| Sentinel (HashiCorp) | Mature | BSL since 2023 ; IBM-owned ; industry migrating away |
| Pulumi CrossGuard | Pulumi-native | We use OpenTofu not Pulumi |
| Datree | K8s manifest | Sunset post-acquisition |
| Cedar (AWS) | Modern, Apache-2.0 | Runtime authz scope, not config validation |
| Kyverno | K8s-native, no DSL | K8s-only, we have no K8s |
| Bespoke shell scripts | No new dep | Re-invents Hadolint AST + Shellcheck integration |

## Decision

Adopt **Hadolint + actionlint + zizmor** trio as Tier-2 config-linting fitness functions, **because** evidence May 2026 (research sub-agent neutral analysis) showed each tool is best-in-class for its specific artifact (Dockerfile / GHA syntax / GHA security), Trivy `config` (already adopted per AgDR-0140) covers HCL + Dockerfile misconfig at the security layer post-tfsec sunset, OPA + Conftest umbrella would re-implement ~90% of the coverage at the cost of adopting Rego DSL (widely criticized learning curve), and we have no Kubernetes adoption to justify OPA Gatekeeper which is OPA's natural home — defer OPA to K8s adoption trip wire. 0 tokens.

> **Forgejo applicability — actionlint false positives.** actionlint targets **GitHub** Actions syntax. On Forgejo Actions (the paved-road CI per AgDR-0107) two rule classes fire as false positives: (1) the full-URL action ref (`uses:` with the full `github.com/owner/repo@ref` form rather than the bare `owner/repo@ref`) — required on Forgejo to resolve GitHub-hosted actions from a non-default registry — is rejected by actionlint as "invalid format"; (2) `actions/{upload,download}-artifact@v3` flagged "runner too old" is a GitHub-runner deprecation, not applicable to the Forgejo runner. A Forgejo consumer must therefore configure actionlint to suppress these (e.g. `-ignore` patterns / config) before gating, so the gate surfaces the **real** findings (shellcheck issues, `${{ }}` script-injection) rather than drowning in Forgejo-syntax noise. hadolint + zizmor are forge-agnostic and unaffected.

### 1. Install

```bash
# Hadolint via Docker (preferred - reproducible)
docker pull hadolint/hadolint:latest

# actionlint via go install OR Docker
docker pull rhysd/actionlint:latest

# zizmor via cargo OR pre-built binary OR Docker
# Astral-built static binary preferred (single download, no toolchain)
```

### 2. Single CI workflow

```yaml
#.forgejo/workflows/config-lint.yml
name: Config lint (fitness functions per AgDR-0156 + AgDR-0028)
on:
 pull_request:
 push: { branches: [main] }

jobs:
 hadolint:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: hadolint/hadolint-action@v3
 with:
 dockerfile: '**/Dockerfile'
 recursive: true
 failure-threshold: warning
 format: sarif
 output-file: hadolint.sarif
 - uses: github/codeql-action/upload-sarif@v3
 with: { sarif_file: hadolint.sarif }

 actionlint:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - run: |
 bash <(curl https://raw.githubusercontent.com/rhysd/actionlint/main/scripts/download-actionlint.bash)
./actionlint -shellcheck=$(which shellcheck)

 zizmor:
 runs-on: ubuntu-latest
 permissions: { security-events: write }
 steps:
 - uses: actions/checkout@v4
 - uses: zizmorcore/zizmor-action@v0
 with:
 persona: pedantic
 format: sarif
 inputs:.forgejo/workflows/
 - uses: github/codeql-action/upload-sarif@v3
 with: { sarif_file: zizmor.sarif }

 caddy-validate:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - run: |
 docker run --rm -v $PWD/deploy/caddy:/etc/caddy caddy:latest \
 caddy validate --config /etc/caddy/Caddyfile
```

### 3. Locally-runnable command (per AgDR-0156 §4)

```json
// package.json
{
 "scripts": {
 "fitness:config-lint": "tsx scripts/fitness/run-config-lint.ts"
 }
}
```

`scripts/fitness/run-config-lint.ts` orchestrates Docker invocations of Hadolint + actionlint + zizmor + caddy validate locally.

### 4. Hadolint baseline

```yaml
#.hadolint.yaml
failure-threshold: warning

# Security + reproducibility = error severity
override:
 error:
 - DL3007 # Pin base image with specific tag
 - DL3008 # Pin apt package versions
 - DL3025 # Use JSON form for CMD
 - DL3018 # Pin apk package versions
 - DL4006 # SHELL with pipefail before RUN with pipe
 info:
 - DL3015 # Use --no-install-recommends (cosmetic)

trustedRegistries:
 - docker.io
 - ghcr.io
```

### 5. zizmor pedantic persona

```yaml
#.github/zizmor.yml
persona: pedantic

rules:
 unpinned-uses:
 severity: error # AgDR-0134 SLSA L3 commit-SHA enforcement
 template-injection:
 severity: error # CVE risk
```

### 6. Cross-references

- **AgDR-0140 Trivy** (extension forthcoming this batch): `trivy config` covers HCL + Dockerfile misconfig post-tfsec sunset; this AgDR-0028 adds Dockerfile/GHA-specific specialized linting on top
- **AgDR-0134 SLSA L3** supply chain: zizmor `unpinned-uses` is the mechanical enforcement of GHA commit-SHA pinning requirement
- **AgDR-0156 §6** (extension forthcoming this batch): OPA+Conftest REJECTED for current scope with reopen criteria
- **AgDR-0155 PR review process**: config-lint workflow status check required for merge

### 7. Trip wires

- **OPA + Conftest reopen** when (a) K8s adopted (OPA Gatekeeper applies as admission webhook) OR (b) custom Dockerfile/HCL/GHA rules accumulate beyond ~10 org-specific rules exceeding Hadolint/Trivy/zizmor expressivity
- **Postgres conf validation**: out of scope for config-linting trio — handled by AgDR-0132 CIS hardening (postgresql.conf.cis.tmpl Ansible template)
- **K8s YAML validation**: defer to OPA Gatekeeper / Kyverno when K8s adopted
- **Tilt/Skaffold/Helm**: out of scope; reopen if dev-loop tooling adopted
- **Rego learning** for one-off custom rule: prefer adding the rule to specialized tool first; only adopt OPA/Conftest if cumulative custom rule count justifies

## Consequences

### Cost

Hadolint GPL-3.0-or-later + actionlint MIT + zizmor MIT + caddy validate (built-in) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- OPA + Conftest umbrella adopted prematurely without K8s justification
- Hadolint failure-threshold below `warning` (info noise drowns signal)
- actionlint without shellcheck integration (loses half the value)
- zizmor with default persona instead of `pedantic` for B2B SaaS security context
- Forgejo Actions `uses: action@v1` tag pin instead of commit-SHA (zizmor `unpinned-uses` should fail)
- Bespoke shell-script linting re-implementing Hadolint
- Checkov adopted alongside Trivy `config` (duplicate coverage)
- Sentinel (BSL/IBM-owned) any time
- Multiple Dockerfile linters (Hadolint is canonical; pick one)

### Token budget

McKinley innovation tokens spent: **0**. All 3 tools = canonical specialized choices in their respective niches with broad industry adoption ; rejecting OPA+Conftest = boring choice when specialized coverage suffices.

## Baseline & Deviations

**Baseline:** [Hadolint — Dockerfile linter](https://github.com/hadolint/hadolint) + [actionlint — Forgejo Actions YAML linter](https://github.com/rhysd/actionlint) + [zizmor — Forgejo Actions security scanner](https://github.com/zizmorcore/zizmor) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260419175937/https://github.com/hadolint/hadolint
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Hadolint failure threshold | Hadolint default `info` threshold | `warning` threshold; security + reproducibility rules (DL3007 pin base image, DL3008 pin apt versions, DL3025 JSON form CMD, DL3018 pin apk, DL4006 SHELL pipefail) overridden to `error`; cosmetic rules (DL3015 `--no-install-recommends`) to `info` | `info` floor is too noisy; security/reproducibility rules elevated to hard blockers; cosmetic rules suppressed to preserve signal |
| zizmor persona | zizmor default persona is "regular" | `pedantic` persona | Pedantic catches PERSISTENT_CREDENTIALS + BOT_CONDITIONS that default skips; appropriate for B2B SaaS security context |
| actionlint shellcheck integration | actionlint can optionally pass `run:` blocks to shellcheck | Mandatory shellcheck integration (`-shellcheck=$(which shellcheck)`); CI image MUST include shellcheck binary | Without shellcheck, half of actionlint's value (RUN-block shell analysis) is lost |
| Workflow location | Hadolint/actionlint/zizmor lint any workflow path | Lint `.forgejo/workflows/*.yml` per AgDR-0107 canonical path (with `.github/workflows/` fallback during transition) | Aligns with Forgejo rewrite-over per AgDR-0012 + AgDR-0107 |
| Tool scope boundaries | Each tool ships its own rules; community wraps via meta-tools | Single workflow `.forgejo/workflows/config-lint.yml` runs Hadolint + actionlint + zizmor + `caddy validate` sequentially; locally-runnable via `pnpm fitness:config-lint` per AgDR-0156 §4 | Aligned with fitness functions umbrella (AgDR-0156); fail-CI behaviour matches PR review status check (AgDR-0155) |
| SHA-pinning enforcement | zizmor `unpinned-uses` rule available; default severity varies | `unpinned-uses` severity = `error`; `template-injection` severity = `error` | Mechanically enforces AgDR-0134 SLSA L3 commit-SHA pinning requirement; template-injection is CVE-class risk |

## Artifacts

- CI workflow: `.forgejo/workflows/config-lint.yml`
- Local fitness command: `scripts/fitness/run-config-lint.ts` + `package.json` script
- Hadolint config: `.hadolint.yaml`
- zizmor config: `.github/zizmor.yml`
- actionlint config: implicit (no config needed for default rules)
- Cross-references: AgDR-0140 (Trivy complement), AgDR-0134 (SLSA SHA-pinning), AgDR-0155 (PR review status check), AgDR-0156 (fitness function umbrella + trip wire)

External sources:

- [Hadolint — Dockerfile linter (Haskell, GPL-3.0-or-later)](https://github.com/hadolint/hadolint)
- [actionlint — Forgejo Actions YAML linter (Go, MIT)](https://github.com/rhysd/actionlint)
- [zizmor — Forgejo Actions security scanner (Rust, MIT)](https://github.com/zizmorcore/zizmor)
- [Caddy — `caddy validate` command](https://caddyserver.com/docs/command-line#caddy-validate)
- [Trivy `config` (post-tfsec)](https://trivy.dev/latest/docs/coverage/iac/)
- [tfsec → Trivy migration](https://aquasecurity.github.io/tfsec/v1.28.1/)
- [HashiCorp Sentinel BSL license change](https://www.hashicorp.com/blog/hashicorp-adopts-business-source-license)
- [CNCF — Securing GitHub Actions CI dependencies (May 2026, recipe applies to Forgejo Actions)](https://www.cncf.io/blog/2026/05/04/securing-github-actions-ci-dependencies-recipe-card/)
- [Permit.io — "no one wants to write Rego" (Rego learning curve)](https://www.permit.io/blog/no-one-wants-to-write-rego)
- [OPA — Open Policy Agent (CNCF Graduated, kept as trip-wire reference)](https://www.openpolicyagent.org/)

## Implementation notes

- **actionlint** lints `.forgejo/workflows/*.yml`. Forgejo Actions YAML is GitHub-Actions-compatible (~85-95% per AgDR-0107) so actionlint applies natively.
- **zizmor** lints the same workflows; the 10 weakness classes (template injection, unpinned action references, excessive permissions, secret leakage) apply identically because the YAML model + `uses: org/action@sha` invocation + `${{ github.event.* }}` template syntax match the GitHub Actions ecosystem. zizmor v1.x supports any GitHub-Actions-compatible YAML — Forgejo qualifies.
- **SHA-pinning enforcement via zizmor `unpinned-uses`** mechanically enforces [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md) SLSA L3 commit-SHA pinning — `uses: org/action@<40-char-sha>` required.
- **Hadolint** is platform-agnostic; runs on Forgejo Actions identically.
