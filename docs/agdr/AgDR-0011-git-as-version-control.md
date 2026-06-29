---
id: AgDR-0011
timestamp: 2026-05-05T13:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-2.0-only
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Git as the version control system

> In the context of a paved-road where every code convention assumes a VCS, I decided to use Git, to achieve alignment with the universal industry standard and full compatibility with paved-road tooling, accepting that this formalizes the obvious default.

## Context

- Every other paved-road decision so far (AgDR conformance pre-commit hook, GitHub hosting, branch-based or trunk-based workflows, CI/CD triggers) presupposes a working VCS.
- The reference project OLS already uses Git.
- A formal AgDR exists not because the choice is contested, but so the "why" is recorded once and downstream decisions (hosting, branching, signed commits, etc.) can reference it instead of re-litigating.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Git | Industry de-facto standard; powers GitHub/GitLab/Bitbucket/Codeberg; massive tooling, hosting, IDE, and AI-agent integration; distributed; mature beyond debate | Steep learning curve for non-trivial workflows (rebase, reflog, recovering from mistakes) |
| Mercurial (hg) | Cleaner UX in some areas; still used at scale by Meta internally | Tiny ecosystem outside Meta; minimal hosting options; nearly zero AI-agent / IDE integration today |
| Fossil | Self-contained (issue tracker + wiki + VCS in one binary); SQLite-style robustness | Niche; almost no hiring pool, no hosted offering at scale |
| Pijul | Patch-theory-based, conceptually elegant for merging | Still pre-1.0 in practice; effectively no ecosystem |

## Decision

Chosen: **Git**, because it is the de-facto industry standard with no realistic competitor for a SaaS paved road in 2026: every CI provider, every hosting platform, every IDE, every AI coding agent (including Claude Code), and every onboarding developer assume it. The "downside" of Git's UX complexity is compensated by the maturity of its tooling and by the AI agent's ability to handle non-trivial workflows on the user's behalf. Picking anything else would introduce friction at every other layer of the paved road for a benefit that does not exist for our use case.

## Consequences

- All paved-road repositories are Git repositories — no other VCS supported.
- Downstream AgDRs (hosting, branching strategy, signed commits, hooks, release workflow) build on this assumption.
- The AgDR conformance pre-commit hook from [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) relies on Git's hook mechanism — any future migration away from Git would invalidate that machinery.

## Baseline & Deviations

**Baseline:** [Git documentation (git-scm.com)](https://git-scm.com/doc) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260505051112/https://git-scm.com/doc
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **VCS engine:** Adopt Git as the canonical distributed VCS (git-scm `gitcore-tutorial` / `gittutorial`), no Mercurial / Fossil / Pijul coexistence.
- **Hook mechanism:** Use Git's native client-side hook mechanism (`.git/hooks/pre-commit`) for the AgDR conformance gate per [AgDR-0001](AgDR-0001-adopt-extended-agdr.md); no third-party hook framework as a wrapper.
- **Line endings convention:** `.gitattributes` enforces `eol=lf` (per `gitattributes(5)` reference) for cross-platform fidelity of vendored shell scripts.
- **Distributed model preserved:** Every developer clone is a full repo backup per Git's distributed property — relied upon in [AgDR-0012](AgDR-0012-forgejo-self-hosted-on-ovh-as-vcs-hosting.md) Layer 5 durability.

## Artifacts

- This AgDR
- Git official site: <https://git-scm.com>
- Stack Overflow Developer Survey 2024 (Git is used by 93%+ of professional devs): <https://survey.stackoverflow.co/2024/technology#1-version-control-systems>
- Pro Git book (free, second edition, by Scott Chacon and Ben Straub): <https://git-scm.com/book/en/v2>
