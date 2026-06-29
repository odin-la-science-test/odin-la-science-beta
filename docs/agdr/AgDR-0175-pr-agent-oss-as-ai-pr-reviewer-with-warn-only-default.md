---
id: AgDR-0175
timestamp: 2026-05-07T16:00:00Z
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
    config: templates/ci/.forgejo/workflows/build.yml
    sha256: f4460203392b782b45d7b6b5cee21321daa5cca862645d402511e0b2a203329c
---

# PR-Agent (Qodo OSS, Apache-2.0) as the AI Pull Request reviewer with warn-only default

> In the context of a paved-road needing automated PR review for AI-authored code, where PR-Agent is OSS AI PR reviewer with multi-provider support, I decided PR-Agent OSS with warn-only default, to achieve AI PR review without merge-blocking false positives, accepting PR-Agent's prompt-injection surface.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **PR-Agent (Qodo) Apache-2.0 OSS** | Apache-2.0 + ~6k stars; official GH Action; LiteLLM-compatible (consume AgDR-0174); built-in `/review` `/improve` `/describe` `/ask` `/test` stable since 2024; BYO-LLM-key (zero SaaS) | Adopter-tier signal still emerging at reference shops; FP fatigue requires warn-only mitigation |
| Claude Code GitHub Action (Anthropic, MIT) | Anthropic-official; managed quality | Single-vendor coupling; less mature than PR-Agent in 2026; deferred as trip wire |
| CodeRabbit | Polished SaaS; large adoption claims | Paid $24/dev/mo annual = $240/mo for 10 devs; vendor lock-in vs OSS PR-Agent on same model backend |
| Greptile | SaaS | Pricing pivot 2026-03 ("$30/seat + $1/PR after 50") + community pushback = vendor risk |
| Qodo Cloud Pro (Qodo SaaS) | Same vendor as PR-Agent OSS | $19/user/mo for what OSS self-hosted covers |
| GitHub Copilot Code Review | In-GitHub native | Bundled Copilot paid; 2026-06-01 billing change to consume Actions minutes |
| DIY opencode in CI | Reuse existing AI agent | Interactive-first not headless GH App; reinvents PR-Agent plumbing for no advantage |
| Cursor BugBot | If Cursor IDE adopted | Paved road uses opencode (AgDR-0157) — irrelevant |
| No AI PR reviewer | Maximum simplicity | Loses consistency layer across humans + AI agents committing; opencode self-review is opt-in not enforced |

## Decision

Adopt the following AI PR reviewer setup (paved road v1) **because** PR-Agent is the only OSS Apache-2.0 GH Action that natively consumes the AgDR-0174 LiteLLM endpoint with built-in PR commenting commands, and warn-only default is the position documentable from primary FP fatigue research (cubic.dev / atomicrobot / Bryan Finster / Martin Fowler) — hard merge-block is a per-team operational decision with no published source supporting it as paved-road default:

1. **Tool: PR-Agent (Qodo, Apache-2.0 OSS)** — `Codium-ai/pr-agent` GitHub Action.
2. **Trigger: every Pull Request** opened/synchronize.
3. **Default mode: warn-only** — comments posted to PR, no merge block. Per-team can tighten to merge gate after sustained signal-to-noise tuning (operational choice, not paved-road).
4. **Built-in commands enabled**: `/review` (auto on PR open), `/improve`, `/describe`, `/ask`, `/test` (manual via PR comment).
5. **Model backend**: consume AgDR-0173 decision log "best price/quality ratio" tier pick (NOT pinned here; auto-tracks model rotations).
6. **Provider routing**: PR-Agent points at AgDR-0174 LiteLLM endpoint (`http://litellm:4000/v1` internal or `https://llm.example.com/v1` via Caddy) — gets EU residency + audit + spend tracking for free. <!-- # agdr-skip-url-check -->
7. **Defense-in-depth ordering**: AI PR review = **2nd line**. 1st line = TS-strict + ESLint+sonarjs (AgDR-0027) + Semgrep CE (AgDR-0138) + Vitest (AgDR-0112) + Playwright (AgDR-0115). AI does not replace deterministic enforcement.
8. **opencode (AgDR-0157)** kept separate as local interactive dev tool — NOT replaced, NOT routed through PR-Agent path.
9. **Trip wires documented**:
 - **Claude Code GitHub Action** if Anthropic-only path becomes operationally preferred.
 - **Per-team merge-block** tightening if signal-to-noise sustained >60% actioned-comment rate (Martian-style metric).
 - **Drop AI PR reviewer entirely** if FP fatigue persists despite tuning.

## Consequences

### Forgejo Actions workflow

```yaml
#.forgejo/workflows/pr-agent.yml
name: AI PR review (PR-Agent)
on:
 pull_request:
 types: [opened, reopened, synchronize]
 issue_comment:
 types: [created]

jobs:
 pr_agent:
 runs-on: ubuntu-latest
 permissions:
 contents: read
 issues: write
 pull-requests: write
 steps:
 - name: PR-Agent
 uses: Codium-ai/pr-agent@v0.27
 env:
 OPENAI.KEY: ${{ secrets.LITELLM_VIRTUAL_KEY }}
 OPENAI.API_BASE: ${{ secrets.LITELLM_BASE_URL }} # e.g. https://llm.example.com/v1 <!-- # agdr-skip-url-check -->
 CONFIG.MODEL: ${{ vars.PR_AGENT_MODEL }} # tracked from AgDR-0173 decision log
 GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### `pr_agent.toml` (warn-only)

```toml
[config]
publish_output = true
ignore_pr_target_branches = []

[pr_reviewer]
require_score_review = false
require_tests_review = true
require_security_review = true
num_code_suggestions = 4
inline_code_comments = true

[pr_code_suggestions]
num_code_suggestions = 6

# Warn-only: never set any "fail_on_*" flags. PR-Agent posts comments; merge gating left to repo branch protection rules (which do NOT require PR-Agent passing).
```

### Audit log integration

PR-Agent comments are public PR artifacts; metadata (model used, token count, suggestion outcomes accepted/rejected) forwarded to AgDR-0136 audit pipeline via webhook on PR close.

### Token budget

McKinley innovation tokens spent: **0**. Apache-2.0 OSS GH Action; consumes already-paid AgDR-0174 stack; no new boundary token, no new vendor relationship, no new infra.

## Baseline & Deviations

**Baseline:** [PR-Agent — Installation (GitHub Action)](https://qodo-merge-docs.qodo.ai/installation/github/) + [PR-Agent — Changing the model (LiteLLM)](https://qodo-merge-docs.qodo.ai/usage-guide/changing_a_model/) + [PR-Agent — Commands reference](https://qodo-merge-docs.qodo.ai/tools/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260304152613/https://qodo-merge-docs.qodo.ai/installation/github/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Merge gating | PR-Agent docs show example workflows with comments but do not prescribe a stance; many community examples enable failure modes | Warn-only by default — comments posted, no `fail_on_*` flags, branch protection does not require PR-Agent | False-positive-fatigue research (cubic.dev, atomicrobot, Bryan Finster, Fowler) shows AI PR-review FP rate makes hard gating actively harmful as paved-road default |
| Model pinning | PR-Agent config takes a single `model:` value typically pinned per repo | Model tracked via AgDR-0173 decision log (`vars.PR_AGENT_MODEL`); not pinned in this AgDR | Per `feedback_methodology_agdr_for_fast_changing_landscapes` — model rotates faster than AgDR cadence |
| Provider routing | Many PR-Agent examples wire model API keys directly (Anthropic, OpenAI) | Routes through AgDR-0174 LiteLLM endpoint (`OPENAI.API_BASE`) | EU residency + audit + spend tracking + provider failover for free |
| Deployment platform | Codium-ai/pr-agent GH Action targets GitHub | Forgejo-app variant (`codiumai/pr-agent:0.30-gitea-app`) with Forgejo Actions per AgDR-0107 / AgDR-0012 | Forgejo self-hosted migration; warn-only stance and command set preserved |

## Artifacts

- Workflow: `.forgejo/workflows/pr-agent.yml`
- Config: `.github/pr_agent.toml`
- Runbook: `docs/runbooks/pr-agent.md` (rule tuning, FP triage, merge-block decision criteria for teams)

External sources:

- [PR-Agent GitHub repo (Apache-2.0)](https://github.com/qodo-ai/pr-agent)
- [PR-Agent — Changing the model](https://qodo-merge-docs.qodo.ai/usage-guide/changing_a_model/)
- [PR-Agent — GitHub Action installation](https://qodo-merge-docs.qodo.ai/installation/github/)
- [PR-Agent — Commands reference](https://qodo-merge-docs.qodo.ai/tools/)
- [cubic.dev — The False Positive Problem (AI PR review)](https://www.cubic.dev/blog/the-false-positive-problem-why-most-ai-code-reviewers-fail-and-how-cubic-solved-it)
- [atomicrobot — AI review fatigue](https://atomicrobot.com/blog/ai-review-fatigue/)
- [Bryan Finster — AI broke your code review](https://bryanfinster.substack.com/p/ai-broke-your-code-review-heres-how)
- [DeepSource — every AI review vendor benchmarks itself and wins](https://deepsource.com/blog/ai-code-review-benchmarks)
- [arXiv — Does AI Code Review Lead to Code Changes? GitHub Actions case study](https://arxiv.org/html/2508.18771v1)
- [Greptile pricing pivot 2026-03](https://www.agent-wars.com/news/2026-05-01-greptile-per-review-pricing)
- [GitHub Copilot Code Review billing change 2026-06-01](https://github.blog/changelog/2026-04-27-github-copilot-code-review-will-start-consuming-github-actions-minutes-on-june-1-2026/)

## Deployment notes

- **Image**: `codiumai/pr-agent:0.30-gitea-app` (Qodo's dedicated Gitea/Forgejo build per [github.com/qodo-ai/pr-agent/issues/1657](https://github.com/qodo-ai/pr-agent/issues/1657)). <!-- # agdr-skip-url-check -->
- **Trigger**: Forgejo webhook → PR-Agent container running on OVH (Docker Compose per AgDR-0100).
- **Auth**: fine-scoped Forgejo PAT with `write:issue` + `read:repository` scopes (stored in OVH Secret Manager per AgDR-0105, rotated 90 days).
- **Provider routing**: `http://litellm:4000/v1` per AgDR-0174. <!-- # agdr-skip-url-check -->
- **Commands**: `/review` `/improve` `/describe` `/ask` `/test`.
- **Workflow integration**: Forgejo Actions job per AgDR-0107 in `.forgejo/workflows/pr-agent.yml` invokes the container via Docker run; warn-only mode preserved.
