---
id: AgDR-0018
timestamp: 2026-05-09T23:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MPL-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/CODEOWNERS
    sha256: 32776496065126c11f2e9a91117f80e6be50ae31b167644aeecd5110ef82f181
---

# `CODEOWNERS` file + Forgejo branch protection rules managed as IaC via Terraform Forgejo provider; click-ops / Ansible-direct-API / no-enforcement rejected

> In the context of a Forgejo paved-road needing CODEOWNERS + branch protection as code where the Forgejo Terraform provider lets us declare both as IaC, I decided to manage CODEOWNERS + branch protection as IaC via Terraform/OpenTofu, to achieve auditable repo governance and replication across consumer projects, accepting Terraform Forgejo provider maturity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`CODEOWNERS` file + Terraform Forgejo provider IaC** | Native CODEOWNERS syntax (industry-standard since GitHub 2017); Terraform plan/apply/state model = drift detection + audit trail + batch policy updates; transitive on AgDR-0101 OpenTofu; 0 tokens | Community-maintained provider (mitigated by alternate Gitea provider path) |
| Click-ops in Forgejo Settings UI | Zero new tooling | No audit trail; no drift detection; no batch updates; no new-repo inheritance; clash AgDR-0101 + AgDR-0156 |
| Ansible direct-API calls to Forgejo | Reuses AgDR-0102 Ansible | Configuration management ≠ declarative state; drift detection requires custom tasks; less native than Terraform; trip wire fallback only |
| GitHub CODEOWNERS + GitHub branch protection IaC | Was the previous path (pre-AgDR-0012-rewrite) | Clash AgDR-0012 — paved road is on Forgejo |
| No enforcement (PR review discipline only) | Zero infra | Fails AgDR-0156 verifier coverage, AgDR-0017 signing chain, AgDR-0155 review auto-assignment, AgDR-0016 main protection |
| Per-project bespoke shell scripts via Forgejo API | Total control | Reinvents Terraform; high maintenance debt across N paved-road projects |
| GitLab-style `.gitlab/CODEOWNERS` | Different convention | Clash AgDR-0012 — Forgejo not GitLab |

## Decision

Adopt **`CODEOWNERS` file (Forgejo native syntax, root-of-repo) + Terraform Forgejo provider** as the canonical mechanism for managing repo governance (CODEOWNERS + branch protection rules) as IaC on the paved road, **because**:

1. CODEOWNERS file format is the industry-standard vocabulary inherited from GitHub 2017 and adopted identically by Forgejo / GitLab / Bitbucket / Azure DevOps — universal recognition by humans and AI agents.
2. The Terraform Forgejo provider satisfies AgDR-0101 OpenTofu IaC philosophy — plan/apply/state model provides drift detection, audit trail (every change reviewed via PR like any other infrastructure change), and batch-update path when policy changes paved-road-wide.
3. Scope split — CODEOWNERS is per-repo content (code-organisation-specific), branch protection rules are paved-road-wide policy baseline (declared once in OpenTofu module, applied uniformly).
4. Zero new boundary token — transitive on AgDR-0101 already-committed OpenTofu.
5. Trip-wire path to Ansible-direct-API documented if Forgejo provider lapses, preserving the architecture's resilience.

Operational configuration (concrete CODEOWNERS syntax per repo, Terraform resource definitions for branch protection rules, admin-token storage in OVH Secret Manager per AgDR-0105, team membership management, webhook setup for PR-Agent + Renovate, repo-level settings, multi-repo orchestration patterns) belongs in `deploy/forgejo/repo-governance.tf` + per-repo `CODEOWNERS` files and is **out of scope for this AgDR**.

## Consequences

### Two-layer scope split

| Layer | What lives where | AgDR |
|---|---|---|
| Per-repo CODEOWNERS content | `CODEOWNERS` file at root of each paved-road repo | this AgDR |
| Paved-road-wide branch protection baseline | `deploy/forgejo/repo-governance.tf` (OpenTofu) | AgDR-0101 + this AgDR |

### Paved-road branch protection baseline

Declared once in OpenTofu module, applied uniformly to every paved-road repo:

- **Pull request required** before merging to `main` (per AgDR-0016)
- **Status checks required** before merging — the Tier-1/Tier-2 fitness function CI gates (per AgDR-0156 + AgDR-0028 + AgDR-0029 + AgDR-0117 + AgDR-0118 + AgDR-0023 + AgDR-0030 + AgDR-0032 + AgDR-0034 + AgDR-0033)
- **Branch up to date** before merging
- **CODEOWNERS approval required** where `CODEOWNERS` file present
- **Signed commits required** (per AgDR-0017)
- **Force-push to `main` forbidden**
- **Deletion of `main` forbidden**
- **Linear history required** (cohesion with squash-merge per AgDR-0016)

### Tier-1 fitness function (per AgDR-0156)

Verification path = `deploy/forgejo/repo-governance.tf` exists + Terraform plan returns zero drift. Tier 1 because absence of the IaC module = absence of the governance baseline entirely; mechanically verified by `tofu plan -detailed-exitcode` in CI.

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

| Prior AgDR | How AgDR-0018 verifies / supports it |
|---|---|
| AgDR-0016 (trunk-based mainline) | force-push + main-delete protection enforces it mechanically |
| AgDR-0155 (PR review process) | CODEOWNERS auto-assigns reviewers; PR required before merge |
| AgDR-0023 (boundary enforcement) | status checks required = `eslint-plugin-boundaries` + `dependency-cruiser` block merge on violation |
| AgDR-0017 (SSH commit signing) | "Require signed commits" rule applied as IaC, not click-ops |
| AgDR-0156 + AgDR-0028 + AgDR-0029 + AgDR-0117 + AgDR-0118 + AgDR-0030 + AgDR-0032 + AgDR-0034 + AgDR-0033 | required status checks compose the whole verifier chain |

### Team scaling transition

Current 4-active-developer team uses **individual-user CODEOWNERS entries** because the org has no formal teams yet. When active contributor count exceeds ~7 (per AgDR-0155 review-load distribution), transition to **Forgejo teams** per discipline:

- `@org/frontend` for `apps/web/**` paths
- `@org/backend` for `apps/api/**` paths
- `@org/devops` for `deploy/**` paths
- `@org/docs` for `docs/**` paths

The transition is a CODEOWNERS file edit + Forgejo team-creation Terraform resource — no AgDR revision needed.

### Trip wires documented

- **Reopen Ansible-direct-API as primary** if Terraform Forgejo provider maintenance lapses (>6 months no commits).
- **Reopen Terraform Gitea provider** as alternate path if Forgejo provider becomes incompatible with current Forgejo version (Forgejo's Gitea 1.22 API compat is the safety net).
- **Reopen team-based CODEOWNERS** migration when active contributor count exceeds ~7 (individual users → Forgejo teams).
- **Reopen "Require CODEOWNERS approval"** rule scope (e.g., make it advisory vs blocking) if false-positive blocking rate exceeds AgDR-0155 SLA tolerance.

### Token budget

McKinley innovation tokens spent: **0**. CODEOWNERS is industry-standard since 2017; Terraform Forgejo provider is transitive on AgDR-0101 OpenTofu; same governance philosophy as the rest of the IaC-managed OVH paved-road infrastructure.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-15
**Alignment:** N/A

**Justification:** Original Baseline URL (a vendor docs page) has no Wayback snapshot and resolves 404 (link rot since AgDR was written). Pending URL fix; marked N/A in the interim per AgDR-0005 limits.

## Artifacts

- Per-repo: `CODEOWNERS` file at root (or `.forgejo/CODEOWNERS`) with path → reviewer mappings
- Paved-road OpenTofu module: `deploy/forgejo/repo-governance.tf` (branch protection baseline + repo bootstrap + team management)
- Admin token: stored in OVH Secret Manager per AgDR-0105 (`secret/forgejo/admin-token`), consumed by Terraform via the Vault-KV2-compatible provider data source
- CI workflow: `.forgejo/workflows/tofu-plan.yml` running `tofu plan -detailed-exitcode` to detect drift
- Cross-references: AgDR-0012 (Forgejo VCS), AgDR-0101 (OpenTofu IaC), AgDR-0102 (Ansible trip-wire fallback), AgDR-0016 (trunk-based mainline), AgDR-0155 (PR review + CODEOWNERS), AgDR-0156 (fitness functions umbrella), AgDR-0017 (signed commits enforcement)

External sources:

- [Forgejo CODEOWNERS documentation (source: codeberg.org/forgejo/docs)](https://codeberg.org/forgejo/docs/src/branch/main/docs/user/code-owners.md)
- [Forgejo protected tags / branch protection documentation](https://codeberg.org/forgejo/docs/src/branch/main/docs/user/protected-tags.md)
- [`integrations/terraform-provider-forgejo` (community Terraform provider, MPL-2.0)](https://gitlab.com/integrations/terraform-provider-forgejo)
- [`terraform-provider-gitea` (alternate path via Forgejo's Gitea 1.22 API compat)](https://gitea.com/gitea/terraform-provider-gitea)
- [OpenTofu — Terraform-compatible provider protocol](https://opentofu.org/docs/)
- [GitHub CODEOWNERS (originating spec, 2017 — universal syntax)](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)
- [Dan McKinley — Choose Boring Technology](https://boringtechnology.club/)
