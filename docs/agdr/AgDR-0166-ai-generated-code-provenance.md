---
id: AgDR-0166
timestamp: 2026-05-13T19:05:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/AGENTS.md
    sha256: 79671ee0a3af25ec5c0bd9048c6c91a048bb38620945ae78b9aa608b6b96d433
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/git-hooks/check-agent-trailer.ts
---

# AI-generated code provenance: `Co-Authored-By` trailer convention + commit-msg validation

> In the context of a Conventional Commits paved-road using AI agents to author commits, facing the need to trace AI-authored code in git history, I decided a Co-Authored-By trailer convention + commit-msg hook validation, to achieve mechanical AI-authored code provenance in git log, accepting trailer convention depends on agent honor.

## Context

- The paved road already enforces a strong commit-attribution baseline at the **human** layer: SSH signing via [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md), Conventional Commits via [AgDR-0014](AgDR-0014-conventional-commits-adoption.md), branch protection requiring signed commits via [AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md). The missing piece is the **AI authorship overlay**: when an agent writes a commit (often pushed by the human's identity per the SSH-key contract), the human-attribution layer is intact but there is no record that the content was AI-generated.
- The AgDR-0159 double filter outcome:

 | Mitigation | Filter outcome |
 |---|---|
 | Commit signing | **Rejected — rule 10**: general, [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) |
 | Conventional commits format | **Rejected — rule 10**: general, [AgDR-0014](AgDR-0014-conventional-commits-adoption.md) |
 | License inventory / SBOM | **Rejected — rule 10**: general, [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) + [AgDR-0110](AgDR-0110-renovate-as-dependency-update-tool.md) + [AgDR-0032](AgDR-0032-knip-as-dead-code-and-unused-deps-detector.md) |
 | PR review process (human) | **Rejected — rule 10**: general, [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) |
 | AI PR review (PR-Agent) | **Rejected — rule 9**: mechanical, [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) |
 | Training-data provenance (model-side) | **Rejected — rule 10**: provider concern, [AgDR-0174](AgDR-0174-anthropic-direct-and-openrouter-with-litellm-proxy-as-llm-provider-stack.md) |
 | **AI authorship trailer in commits** | **Kept** — AI-specific (only AI-authored commits need an AI marker), mechanically validatable in format-when-supplied |
 | **Trailer-driven PR labelling** | **Kept** — AI-specific extension of [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) |

- The Anthropic Claude / Claude Code published pattern (documented in Claude Code best practices and visible in this paved road's own historical commits) is `Co-Authored-By: Claude <noreply@anthropic.com>`. The paved road adopts the **shape** (same Git trailer mechanism, same Co-Authored-By keyword, same `noreply@<sentinel-domain>` pattern) while using `paved-road.local` as the sentinel so the fitness function can mechanically distinguish AI attribution from real human co-authorship.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **`Co-Authored-By` trailer + format validation + behavioural rule + PR label (chosen)** | Reuses Git's documented trailer mechanism (boring 2026 standard); same shape as Anthropic Claude Code published pattern; surfaced natively in `git log`, GitHub, Forgejo, `git interpret-trailers`; PR-Agent label extension is trivial | Cannot mechanically inject — agent must comply with behavioural rule; trailer convention's sentinel domain is paved-road-local, not yet a cross-tool standard |
| No attribution mechanism | Zero ceremony | Loses audit trail; blocks future regulatory traceability; contradicts NIST §2.10 IP guidance |
| Bespoke metadata file (e.g. `.ai-attribution.json` per commit) | Tailored | Invents parallel system; not surfaced in `git log`; tooling-isolated; contradicts boring-choice |
| `git notes` | Doesn't pollute commit message | `git notes` poorly surfaced in GitHub / Forgejo UIs; reviewer can't see attribution at log time |
| Special commit author identity (`AI Agent <noreply@…>`) | Visible everywhere | Conflicts with [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) SSH signing posture (key belongs to the human who pushed) — breaks the Verified badge contract |
| Inline-comment marker (`// AI-generated`) at code site | Granular per-line | Inline noise; doesn't survive refactors; explicit ETH 2602.11988 anti-pattern (over-instruction); out of scope of a commit-level decision |

## Decision — concrete artefacts

Adopted because the Y-statement above identifies the Git `Co-Authored-By` trailer as the universal 2026 mechanism (Git native + GitHub recognised + Anthropic-precedent) and the only attribution form compatible with AgDR-0017 SSH-signing (commit author = human, AI attribution via trailer metadata).

### A. Trailer schema

```
Co-Authored-By: <agent-id> <noreply@paved-road.local>
```

- `<agent-id>` matches `/^[a-z][a-z0-9-]*(-\d+(\.\d+)*)?$/` (lowercase slug optionally followed by `-<version>`).
- Examples: `opencode-0.10.5`, `claude-code-1.2.3`, `claude-opus-4-7`, `cursor-2.4`.
- Email is the literal `noreply@paved-road.local` — the sentinel discriminator. Real human co-authors use their real `name@company.tld` and are NOT affected by this AgDR's validation.

### B. Tier-2 fitness function

[`scripts/git-hooks/check-agent-trailer.ts`](../../scripts/git-hooks/check-agent-trailer.ts) — invoked as `commit-msg` hook by husky ([AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md)):

- Validates every `Co-Authored-By:` trailer with `@paved-road.local` domain against the agent-id regex.
- Rejects duplicate trailers with the same agent-id.
- Does NOT require any trailer to be present (presence is the behavioural rule, not the hook mandate).
- Real human Co-Authored-By trailers (any other domain) are ignored.

### C. Behavioural rule

Added as bullet 6 of the existing `## Behavioural guardrails` section in [`templates/AGENTS.md`](../../templates/AGENTS.md) — does NOT add a new H2 (section count stays at 9, soft warn unchanged).

### D. PR-Agent label extension

Follow-up runbook to be authored alongside the sub-agent policy ([AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)), extending PR-Agent ([AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)) configuration to apply an `ai-authored` label to PRs whose commits contain the `@paved-road.local`-domain trailer.

## Consequences

- Every AI-authored commit on a paved-road project carries a machine-readable attribution that survives `git log`, GitHub / Forgejo UIs, and PR-Agent parsing.
- **Mechanical validation only.** The hook validates format-when-supplied; it does NOT enforce presence. Per [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 the presence-enforcement is the behavioural rule in `AGENTS.md` — probabilistic, not deterministic.
- **No conflict with [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) SSH signing.** The commit `author` and `committer` identities remain the human developer's SSH-key-backed identity; the GitHub Verified badge continues to apply. The trailer is metadata that augments, not replaces, the signed identity.
- **No inline AI markers.** Inline `// AI-generated` comments at code sites are explicitly forbidden (ETH 2602.11988 over-instruction anti-pattern; doesn't survive refactors).
- **Cross-tool portability is partial.** The `Co-Authored-By` mechanism is universal (Git, GitHub, GitLab, Forgejo all recognise it). The `paved-road.local` sentinel domain is paved-road-local — a project migrating off the paved road would either keep using this domain (no friction) or replace with its own sentinel.

### Trip wires

- **Reopen** if a cross-tool standard for AI authorship metadata emerges (e.g. an AGENTS.md-like spec from the Linux Foundation Agentic AI Foundation, or an OCI artifact convention) — migrate from paved-road-local sentinel to the standard.
- **Reopen** if `Co-Authored-By` trailer support is deprecated by Git or by Forgejo / GitHub (unlikely — universal 2026 mechanism).
- **Reopen** if regulatory traceability requirements emerge that mandate a different attribution form (cryptographic signature, OCI-like manifest, etc.) — extend or replace the trailer with the regulated format.

### Token budget

McKinley innovation tokens spent: **0**. The `Co-Authored-By` Git trailer is the universal 2026 mechanism (Git native, GitHub-recognised since 2018, Forgejo-recognised, Anthropic-adopted, GitHub Copilot-adopted). The paved-road sentinel domain is a one-line discriminator added on top.

## Baseline & Deviations

**Baseline:** [Git interpret-trailers documentation](https://git-scm.com/docs/git-interpret-trailers) + [GitHub Co-Authored-By documentation](https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors) + [Anthropic Claude Code best practices](https://code.claude.com/docs/en/best-practices) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20260506165141/https://git-scm.com/docs/git-interpret-trailers
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- `Co-Authored-By:` trailer name and syntax (`<name> <<email>>`) match the Git `interpret-trailers` documentation verbatim.
- GitHub's published recognition rules (multiple authors via trailer at end of message) match the implementation.
- The Anthropic Claude Code pattern (`Co-Authored-By: Claude <noreply@anthropic.com>`) sets the same-shape precedent; the paved road substitutes the sentinel domain.

## Artifacts

- [scripts/git-hooks/check-agent-trailer.ts](../../scripts/git-hooks/check-agent-trailer.ts) — Tier-2 fitness function (Node 22+, TypeScript strict, validates trailer format and uniqueness)
- [templates/AGENTS.md](../../templates/AGENTS.md) — bullet 6 of `## Behavioural guardrails` carries the behavioural rule (Tier-2 verification config — documents the rule that the script complements)
- Git interpret-trailers documentation: <https://git-scm.com/docs/git-interpret-trailers>
- GitHub Co-Authored-By documentation: <https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors>
- Anthropic Claude Code best practices (pattern source): <https://code.claude.com/docs/en/best-practices>
- GitHub Copilot coding agent attribution (signal of broader 2026 convention): <https://docs.github.com/en/copilot/using-github-copilot/coding-agent>
- NIST AI 600-1 §2.10 Intellectual Property: <https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf> <!-- # agdr-skip-url-check -->
- ETH Zurich AGENTS.md study (over-instruction evidence for forbidding inline markers): <https://arxiv.org/abs/2602.11988>
- Cross-references: [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md), [AgDR-0014](AgDR-0014-conventional-commits-adoption.md), [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md), [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md), [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md), [AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md).
