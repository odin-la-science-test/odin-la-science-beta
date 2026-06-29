---
id: AgDR-0012
timestamp: 2026-05-09T21:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: modern
boring_exception_reason: "Self-hosting any forge instead of the industry-default managed GitHub spends 1 McKinley innovation token (per this AgDR's §Token budget and Y-statement), so the boring_choice is `modern`, not `boring`. Documented incumbent failure: GitHub Free for orgs returns HTTP 403 on the branch-protection API (verified live via `gh api`), structurally breaking the enforcement AgDR-0131/0133/0137/0138/0153 assume; GitHub Team would clear that but at proprietary-SaaS clash with AgDR-0003 + US CLOUD Act / Schrems risk + compounding vendor lock-in. Within-ecosystem: Forgejo is a Git forge with ~85-95% GitHub Actions YAML compatibility — no CI paradigm crossing, no boundary token. Active-not-decaying: Forgejo is the actively-maintained Codeberg e.V. non-profit fork with 130k+ users on Codeberg proving scale. AI-verifiable: standard Git + GHA-compatible YAML the agent already understands. Token paid for by philosophical coherence with AgDR-0003 (free-self-host) + OVH/EU sovereignty + anti-vendor-lock-in + cohesion with every other OVH-self-hosted paved-road service; within McKinley's ≤3 budget."
synthesis_kind: standard-adoption
user_validated_date: 2026-06-11
user_validated_by: Gabriel
operational_surface:
  - tool: forgejo
    locator: "REST /repos/{owner}/{repo}/issues?state=open and /pulls?state=open"
    inspect: "open issues (aged / unassigned) and stale or conflicting PRs"
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/forgejo/compose.yml
    sha256: d212f850a35d8a0fea3b9ea02360b3cf95994e77990641f0ca2c767cab2cb6d7
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'forgejo/forgejo' }
---

# Forgejo (Codeberg e.V., GPL-3.0) self-hosted on OVH as VCS hosting platform, with 4-layer backup architecture; GitHub Team / GitLab CE / GitLab.com / Gitea / SourceForge / Bitbucket / SourceHut rejected

> In the context of a paved-road with OVH-self-hosted infrastructure and EU sovereignty, I decided Forgejo on OVH with 4-layer backup, to achieve coherence with the self-hosted stack, accepting 1 McKinley token and ~2-5h/month ops.

## Options Considered

### Self-hosted FOSS

| Option | Pros | Cons |
|--------|------|------|
| **Forgejo (Codeberg e.V., GPL-3.0)** | Codeberg e.V. non-profit governance (anti-capture by design); ~2 GB RAM single binary; ~85-95% GHA YAML compat; branch protection + CODEOWNERS native + free; Renovate `platform: forgejo` first-class; PR-Agent supported via dedicated image; 130k+ users on Codeberg proving scale | 1 McKinley token (vs managed GitHub default); SLSA L3 keyless requires self-hosted Fulcio (workaround: cosign with OVH Secret Manager key = SLSA L3 valid) |
| Gitea (MIT) | ~99% technically equivalent to Forgejo | Gitea Ltd. for-profit governance handover 2022 triggered Forgejo community fork — values-incompatible |
| GitLab CE (MIT) | Full DevOps platform in one tool | Heavy 4-8 GB RAM; **GitLab CI YAML incompatible with GHA** = total CI rewrite; CODEOWNERS enforcement Premium $19/user/mo; GitLab Inc. for-profit |
| OneDev | Single JAR, integrated CI/Kanban | Small community, less battle-tested, weak Renovate/PR-Agent integration |
| Phorge (Phabricator fork) | Mature code review tool | Differential paradigm NOT PR-based; incompatible with paved road |
| Pagure (Red Hat) | Used by Fedora | Niche outside Red Hat ecosystem |
| Allura (SourceForge stack) | Apache | Virtually un-self-hosted in practice |
| cgit / gitweb | Mature, minimal | Read-only viewers, not full forges |
| Radicle (P2P) | True decentralization | Experimental; no central server pattern; not production-grade B2B SaaS |

### Managed SaaS

| Option | Pros | Cons |
|--------|------|------|
| GitHub Free for orgs (status quo before rewrite) | Free | **BLOCKS branch protection on private org repos (HTTP 403 verified live)** — structurally broken for paved road |
| GitHub Team ($4/user/mo) | Functional; GitHub ecosystem | Proprietary SaaS clash AgDR-0003; US CLOUD Act + Schrems III risk; vendor lock-in compounding; recent supply-chain incidents (tj-actions CVE-2025-30066) |
| GitHub Enterprise Cloud ($21/user/mo) | EU data residency option | ~85-630 €/mo; same MS lock-in |
| GitHub Enterprise Server (on-prem $21/user/mo) | On-prem + EU control | Paid, MS lock-in on license |
| GitLab.com Free | Hosted GitLab features free | **5-user cap per top-level private group** = fragile |
| GitLab.com Premium ($29/user/mo) | Full features | ~116 €/mo at 4 actives; SaaS US-hosted |
| Bitbucket Cloud Free | Free | 5-user cap |
| Bitbucket Cloud Standard / Premium | Atlassian ecosystem | Paid; US-hosted; weaker EU residency |
| Bitbucket Data Center | On-prem | $2,300/yr minimum 25-user pack |
| Azure DevOps | EU residency selectable | MS lock-in (same family as GitHub) |
| Codeberg (hosted Forgejo) | Non-profit EU FOSS-only hosting | ToS forbids private commercial use |
| SourceHut | Pure FOSS, EU-friendly | Email-patch workflow NOT PR-based — incompatible with paved road CI/AI-review pattern |
| SourceForge | Legacy hosted forge | Declining; DevShare adware history; underlying Allura stack unused |
| Perforce Helix Core | Enterprise monorepo VCS | Proprietary VCS, NOT Git — off-paradigm |

## Decision

Adopt **Forgejo (Codeberg e.V., GPL-3.0+) self-hosted on OVH** as the canonical VCS hosting platform, with the **4-layer backup architecture** described below, **because**:

1. It is the boring 2026 default for "GitHub-replacement self-hosted forge with GHA-compatible CI" per multi-source neutral research.
2. It is the ONLY option that simultaneously satisfies (a) free-self-host preference AgDR-0003, (b) OVH/EU sovereignty per project memory + AgDR-0089 + AgDR-0090 +..., (c) anti-vendor-lock-in, (d) non-profit governance (Codeberg e.V. structurally anti-capture), (e) Renovate + PR-Agent compatibility, (f) GitHub Actions YAML compatibility (no CI rewrite), and (g) reasonable operational cost (~2 GB RAM single binary, ~2-5h/mo ops on infrastructure team already running 10+ OVH services).
3. The previous AgDR-0012 selection (GitHub Free) is **structurally broken** for paved road v1 — verified live via `gh api` that GitHub Free for orgs returns HTTP 403 on branch-protection API, invalidating enforcement assumed by AgDR-0131/0133/0137/0138/0153.
4. The 4-layer backup architecture provides materially MORE durability than GitHub-alone (independent copies across vendors + jurisdictions + storage types + git's native distributed property), addressing the user's "aucun risque de perte" requirement.
5. The migration cost is real (~50-70h cascade across ~25 GitHub-touching AgDRs) but is paid down in build phase and would only grow more expensive if deferred — lock-in compounds daily.

Operational configuration (Forgejo deployment topology, Postgres connection, Caddy reverse proxy, OVH bucket setup, mirror webhook script, runner pool size, OIDC SSO config, repo-level settings) belongs in `deploy/forgejo/` (OpenTofu modules per AgDR-0101 + Ansible per AgDR-0102) and is **out of scope for this AgDR**.

## Consequences

### Backup architecture (the durability question)

The user's explicit durability requirement ("aucun risque de perte") is satisfied by **4 independent layers + git's native distributed property**:

| Layer | What is backed up | Tool | Storage | Frequency | Cohesion AgDR |
|---|---|---|---|---|---|
| 1. Primary | Git repos + Forgejo data | local filesystem on Forgejo VPS | OVH VPS NVMe | live | (this AgDR) |
| 2. Snapshot | Full VPS state encrypted | **restic** | **OVH Object Storage cross-region** | hourly incremental, daily full | AgDR-0089 |
| 3. Metadata PITR | Forgejo Postgres (issues / PRs / users / hooks / settings) | **WAL-G + pg_back** | OVH Object Storage | WAL streaming + daily logical | AgDR-0087 + AgDR-0088 |
| 4. Offsite mirror | Git repos read-only | **post-push webhook → `git push --mirror`** | **GitHub personal `Ness712` (Free)** | per push, real-time | (this AgDR — operational detail) |
| Implicit 5. | Full repo history | git clone per developer | Each developer's laptop / agent workstation | per `git pull` | Git native property |

**RTO target**: <2 hours full restore (per AgDR-0153). **RPO target**: <5 minutes (per WAL streaming). **DR drill** quarterly per AgDR-0153 — drill restores VPS from restic + Postgres from WAL-G, verifies `git fsck` integrity on every repo.

The offsite GitHub mirror is a **read-only safety net** — it is NOT used for collaboration, NOT used for CI, NOT used for issues/PRs. It exists ONLY as cross-vendor / cross-jurisdiction durability hedge in case the primary OVH stack experiences a catastrophic failure that exceeds restic + WAL-G recovery (e.g., simultaneous OVH datacenter loss).

### Companion AgDRs (forge-coupled implementations)

The following AgDRs document the forge-coupled implementation details that flow from this VCS choice:

- **AgDR-0107** (CI/CD platform) — Forgejo Actions + self-hosted runners on OVH
- **AgDR-0106** (container registry) — Forgejo Container Registry
- **AgDR-0108** (release automation) — Forgejo Actions compatibility
- **AgDR-0110** (Renovate) — `platform: forgejo` in renovate.json
- **AgDR-0175** (PR-Agent) — `codiumai/pr-agent:0.30-gitea-app` image + Forgejo webhook
- **AgDR-0134** (SLSA L3 + SBOM) — cosign with keyed OVH Secret Manager signing instead of Fulcio keyless
- **AgDR-0028** (actionlint / zizmor) — Forgejo Actions YAML lint compatibility
- **AgDR-0017** (SSH commit signing) — Forgejo "Signed" badge equivalent of GitHub Verified
- **AgDR-0016** (Trunk-based mainline) — branching pattern is platform-agnostic
- **~120 cross-ref-only AgDRs** — reference Forgejo Actions via AgDR-0107

### Community standards files

Forgejo provides equivalent community-profile checks via repo settings. The canonical set of files is:

| File | Path | Required content (unchanged) |
|---|---|---|
| `README.md` | repo root | Project overview, quick-start, links to docs |
| `LICENSE` | repo root | OSI-recognized identifier per AgDR-0003 + SPDX (per conformance hook R18) |
| `CODE_OF_CONDUCT.md` | repo root | **Contributor Covenant v2.1** |
| `CONTRIBUTING.md` | repo root | How to contribute, link to AgDRs, link to PR review process (AgDR-0155), Conventional Commits (AgDR-0014) |
| `SECURITY.md` | repo root | Per AgDR-0131 ASVS umbrella |
| `.forgejo/pull_request_template.md` (note Forgejo path) | per AgDR-0155 | What/Why/How/Test-plan template |
| `.forgejo/issue_template/bug_report.md` | per repo | Bug report template |
| `.forgejo/issue_template/feature_request.md` | per repo | Feature request template |
| `CODEOWNERS` (Forgejo recognises root-level by default) | per AgDR-0155 | Path-based reviewer auto-assignment |

**Contributor Covenant v2.1 still MANDATORY** as Code of Conduct.

### Tier-1 fitness function (per AgDR-0156)

Verification path = `deploy/forgejo/` IaC module. The module's existence + correct backup-architecture configuration is the mechanical verifier. Tier 1 because the absence of the IaC module = the absence of the architecture entirely.

### Trip wires documented

- **Reopen Gitea** ONLY if Forgejo governance materially degrades (Codeberg e.V. dissolved, hostile capture attempt, license change) — drop-in migration via shared codebase ancestry.
- **Reopen GitHub Team** ONLY if a critical EU customer RFP demands GitHub-hosted code AND Forgejo operational cost exceeds GitHub Team seat cost over 24-month projection.
- **Reopen GitLab CE** ONLY if team scales past ~50 devs AND single-binary forge constraints become limiting AND the GitLab CI rewrite cost becomes lower than retaining Forgejo limits.
- **Reopen full self-hosted Sigstore (Fulcio + Rekor)** if keyless OIDC signing UX becomes required by SLSA L3 audit — cosign-with-OVH-Secret-Manager-key suffices as SLSA L3 attestation today.
- **Reopen GitHub mirror destination** to either an org account or a second vendor (GitLab.com Free perso, Codeberg) if Microsoft bans the `Ness712` personal account, OR if a vendor-independence hedge is desired (current: single-vendor MS for the offsite mirror).
- **Reopen if Forgejo Actions YAML compat regresses materially** below ~80% with GitHub Actions ecosystem.

### Token budget

McKinley innovation tokens spent: **1**. Forgejo IS the boring 2026 default for FOSS/EU-sovereignty-aligned TS monorepos per neutral research consensus, BUT self-hosting any forge instead of using the industry-default managed GitHub does spend a structural innovation token. Paid for by: philosophical coherence with AgDR-0003 + EU sovereignty + anti-vendor-lock-in + cohesion with every other OVH-self-hosted service in the paved road. Within McKinley's recommended budget of ≤3 modern choices.

## Baseline & Deviations

**Baseline:** [Forgejo Admin Guide — Installation, Backup & Restore](https://forgejo.org/docs/latest/admin/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260507064804/https://forgejo.org/docs/latest/admin/
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Backup strategy | Forgejo admin guide documents `forgejo dump` as the canonical single-tool backup mechanism for a Forgejo instance | 4-layer architecture (Forgejo FS + restic cross-region + Postgres WAL-G/pg_back + GitHub mirror) on top of any `forgejo dump` snapshots | Multi-layer + cross-vendor + cross-jurisdiction durability is required by user "aucun risque de perte" constraint; `forgejo dump` alone is single-vendor / single-jurisdiction |
| Database backend | SQLite is the documented default for small instances; Postgres listed as one supported option | Postgres mandatory per [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) | Postgres is the paved-road database; WAL-G PITR for Forgejo metadata reuses the same operational stack as every other paved-road service |
| SLSA signing for Forgejo Actions builds | Forgejo Actions docs do not prescribe a signing model | Cosign with keyed signing, key stored in OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) | Keyless OIDC requires self-hosted Fulcio (extra moving piece); keyed cosign produces equally valid SLSA L3 attestations per [AgDR-0134](AgDR-0134-supply-chain-integrity-slsa-l3-sbom-cyclonedx.md) |
| Hosting topology | Forgejo docs are deployment-agnostic (bare-metal, Docker, Kubernetes) | Docker Compose on OVH VPS via OpenTofu + Ansible per [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) / [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) / [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md) | Cohesion with every other paved-road service self-hosted on the same OVH stack |
| Offsite mirror | Not part of Forgejo's documented setup | Automatic post-push `git push --mirror` to GitHub personal account `Ness712` | Cross-vendor + cross-jurisdiction safety net beyond restic cross-region; read-only hedge, not a collaboration target |

## Artifacts

- IaC module: `deploy/forgejo/` (OpenTofu per AgDR-0101 + Ansible per AgDR-0102)
- Docker Compose service: `deploy/forgejo/docker-compose.yml` (per AgDR-0100)
- Caddy reverse proxy: `deploy/forgejo/Caddyfile` snippet (per AgDR-0103)
- Postgres role + database for Forgejo (per AgDR-0083) — backed up via AgDR-0087 + AgDR-0088
- restic backup config: `deploy/forgejo/restic-include.txt` (per AgDR-0089)
- Mirror webhook: `deploy/forgejo/post-push-mirror.sh` invoking `git push --mirror git@github.com:Ness712/<repo>-mirror.git`
- DR runbook section: `docs/runbooks/dr-forgejo.md` (per AgDR-0153)
- Community standards files in every repo per the "Community standards files" section above
- Cross-references: AgDR-0103 + 0028 + 0030 + 0031 + 0033 + 0040 + 0041 + 0042 + 0049 + 0130 — Forgejo deployment inherits every existing OVH self-host pattern

External sources:

- [Forgejo homepage](https://forgejo.org/)
- [Forgejo governance charter (anti-capture by design)](https://codeberg.org/forgejo/governance)
- [Forgejo compared to Gitea](https://forgejo.org/compare-to-gitea/)
- [Forgejo Actions blog (GitHub Actions YAML compatibility)](https://forgejo.org/2023-02-27-forgejo-actions/)
- [Forgejo project — license and overview (GPL-3.0+ since v8)](https://en.wikipedia.org/wiki/Forgejo)
- [Codeberg e.V. organization](https://codeberg.org/Codeberg/org)
- [Codeberg public Forgejo instance (~130k+ users — operational scale evidence)](https://codeberg.org/)
- [Renovate Forgejo platform module](https://docs.renovatebot.com/modules/platform/)
- [Qodo PR-Agent (Gitea/Forgejo platform support)](https://github.com/qodo-ai/pr-agent)
- [Forgejo VPS resource requirements 2026](https://selfhostvps.com/en/forgejo-vps-requirements/)
- [tj-actions/changed-files supply-chain compromise CVE-2025-30066 (March 2025)](https://www.stepsecurity.io/blog/harden-runner-detection-tj-actions-changed-files-action-is-compromised)
- [US CLOUD Act 18 U.S.C. §2713 (extraterritorial subpoena risk for US-hosted code)](https://www.justice.gov/criminal/cloud-act-resources)
- [EDPB — European Data Protection Board (Data Privacy Framework supervisory opinions)](https://www.edpb.europa.eu/)
- [noyb — European Center for Digital Rights (Schrems-led NOYB, EU-US data transfer challenges)](https://noyb.eu/)
- [GitHub Free for orgs pricing (Free tier limitations on private repos)](https://github.com/pricing)
- [Migration writeup — hloth.dev "200 projects to Forgejo in 6 days"](https://blog.hloth.dev/migrating-to-forgejo/)
- [Migration writeup — maximlucas.dev (August 2025)](https://blog.maximlucas.dev/posts/2025-08-27-migrating-from-github-to-forgejo/)
- [Dan McKinley — Choose Boring Technology (framework grounding this decision)](https://boringtechnology.club/)
