---
id: AgDR-0004
timestamp: 2026-05-06T11:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: meta-policy
user_validated_date: 2026-05-06
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Fourth local AgDR extension: boring_choice + innovation token counter

> In the context of a paved-road where agent and user oscillated between modern and boring picks without framework, I decided Dan McKinley's Choose Boring Technology as a `boring_choice` enum + WARN at McKinley's 3-token budget, to achieve mechanical visibility of innovation-token spend and Choose-Boring discipline for SOC2, accepting occasional classification ambiguity.

## Context

- **Paved-road existing local AgDR extensions** (per [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) + [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md)):
 1. `language: en` field (mandatory)
 2. Blocking pre-commit conformance hook ([scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts))
 3. `license`, `license_osi`, `cost_model` frontmatter + `## Artifacts` ≥3 web-sources rule
- **The empirical observation that triggered this extension**: during paved-road buildout (53 AgDRs to date), the agent and user oscillated between modern and boring picks without a framework, occasionally picking modern by taste and only retrospectively realizing the Dan McKinley discipline existed. The Lingui vs i18next decision in particular surfaced the framework gap.
- **Choose Boring Technology principle** (Dan McKinley, 2015, [mcfunley.com/choose-boring-technology](https://mcfunley.com/choose-boring-technology)):
 - *"Adding the technology is easy, living with it is hard"* — operational cost dwarfs build-time convenience
 - *"Every company gets about three innovation tokens. You can spend these however you want, but the supply is fixed for a long while."* — budget is **company-wide and long-term**, not per-project or per-year
 - "Boring" defined as: technology whose **capabilities and failure modes are well understood**
 - Explicit exceptions: (a) core mission alignment (the tech IS your product), (b) documented incumbent failure, (c) earned tokens after stability/maturity
- **2024-2026 refinements** to the framework:
 - **Glyph "Against Innovation Tokens" (July 2024, [blog.glyph.im](https://blog.glyph.im/2024/07/against-innovation-tokens.html))**: introduces "**boundary tokens**" — the real cost lives at boundaries between ecosystems (Ruby + Haskell + Python), not in any single tool. Maximize consistency *within* an ecosystem; ration only ecosystem crossings. Key principle: **forced-move when incumbent is decaying ≠ innovation token spend** (e.g. Valkey-for-Redis after license drama is not a token).
 - **Charity Majors (May 2023, [charity.wtf](https://charity.wtf/2023/05/01/choose-boring-technology-culture/))**: extends the principle to organizational culture — formal structures should be boring/inherited, only informal culture should be novel. Implication: paved-road conventions should be boring (not invented).
 - **Brethorst "Choose Boring Technology, Revisited" (July 2025, [brethorsting.com](https://www.brethorsting.com/blog/2025/07/choose-boring-technology,-revisited/))**: AI-era update — *"the AI becomes a force multiplier for technologies you already understand, rather than a crutch for technologies you don't"*. Limit unknowns to one per project. **Critical for our paved road since we develop with Claude Code.**
 - **Gergely Orosz "What's Old Is New Again" (June 2024, [shiftmag.dev](https://shiftmag.dev/developer-careers-gergely-orosz-3512/))**: confirms broader 2024-2026 industry "vibes shift" back to boring tech post-ZIRP.
- **The 4-criteria framework for legitimate "modern" exceptions** (synthesis from sourced research):
 1. **Documented incumbent failure** — write 3 paragraphs of concrete pain, not gut feeling
 2. **Within-ecosystem move, not boundary crossing** (Glyph 2024)
 3. **Active vs decaying check** — if incumbent is archived/relicensed/single-vendor, the fork or successor with credible governance IS the new boring (forced-move, not token spend)
 4. **Verifiability under AI assistance** (Brethorst 2025) — limit to 1 unknown per project
- **Application to the user's archetype**: B2B SaaS + B2B SaaS paved road template + 24-month SOC2 + AI agents = the **most boring-biased archetype possible**. Three multipliers stack:
 - Solo = no senior to debug exotic failure modes
 - Paved road template = each token spent is paid N times across future projects (not amortized — multiplied)
 - SOC2 = auditors prefer well-known stacks, novelty creates audit drag
- **Why mechanical enforcement (hook field) instead of just convention**:
 - The previous AgDR-0003 extension demonstrated that mechanical enforcement (license_osi, cost_model fields with hook validation) prevents drift — same principle applies here
 - Without the field, future AgDRs can silently accumulate modern picks without explicit accounting
 - With the field, each AgDR forces an explicit choice + the hook surfaces total token spend at commit time
 - SOC2 audit defensibility: showing "we tracked our innovation budget across 50+ decisions and stayed at 4 tokens" is much more defensible than "we picked tools as we went"
- **Why WARN not FAIL on overspend**: McKinley says budget is "fixed for a long while" but not absolute. Companies past stability earn additional tokens. WARNing preserves operator agency to consciously overspend with friction. FAILing would be too rigid for the framework's spirit.
- **Why retroactive bulk classification of 53 existing AgDRs requires per-AgDR sub-agent verification**: classifying each as boring/modern/forced-move requires (a) knowing what the incumbent boring choice was at decision time, (b) verifying decay status of incumbent, (c) avoiding retroactive bias toward "we picked modern → must classify as modern". Sub-agent per AgDR (or batched) provides independent verification with sourced reasoning.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Add `boring_choice` field + token counter to hook (this AgDR)** | Mechanical enforcement of Choose Boring discipline; visible token spend across all AgDRs; explicit friction at commit when budget exceeded; SOC2 audit defensible; consistent with AgDR-0003's enforcement pattern | One more field per AgDR; classification ambiguity (boring vs forced-move sometimes debatable); requires retroactive bulk migration of 53 existing AgDRs |
| Add token counter as comment header only (no enforcement) | Lightest weight | No mechanical visibility; will drift like any unenforced convention |
| FAIL hook on token > 3 (not WARN) | Strictest discipline | Too rigid — McKinley says budget is "fixed for a long while" not absolute; you can earn more tokens after maturity; would block legitimate exceptions |
| Per-project token budget (3 per project) | Enforces discipline per individual SaaS | Misreads McKinley — budget is company-wide long-term, not per-project |
| Per-year token budget (3 per year) | Periodic reset prevents permanent lock | Not McKinley's framing; arbitrary |
| Annual review of token spend (no automated enforcement) | Lightweight, periodic discipline | Drifts between reviews; no commit-time friction |
| Different enum (just `boring | modern`, no `forced-move`) | Simpler binary | Glyph 2024 explicitly identifies forced-move as distinct from innovation token; conflating them mis-categorizes Valkey/WAL-G/SeaweedFS as token spends |

## Decision

Chosen: **add `boring_choice` enum field + conditional `boring_exception_reason` + token counter to the conformance hook**, with retroactive bulk classification of all 53 existing AgDRs via per-AgDR sub-agent verification, because (1) **mechanical enforcement aligns with the AgDR system's design philosophy** — the previous extensions ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) `language: en`, [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) license/cost/sources) all demonstrated that hook validation prevents drift better than convention; (2) **the 4-value enum** (`boring | modern | forced-move | not-applicable`) accurately captures the framework: `boring` = no token, `modern` = 1 token (per McKinley's "innovation token" definition), `forced-move` = no token (per Glyph 2024 "decaying incumbent → fork is new boring"), `not-applicable` = meta/policy AgDR with no software tool; (3) **`boring_exception_reason` required when `modern`** mirrors `cost_exception_reason` pattern from [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) and forces the McKinley "three paragraphs of pain" justification at decision time, not retroactively; (4) **WARN-not-FAIL on token > 3** preserves operator agency (McKinley says budget is "fixed for a long while" not absolute — soft ceiling, not hard cap); (5) **retroactive bulk classification with sub-agent verification per-AgDR** avoids retroactive bias and produces defensible audit trail showing the framework was applied consistently from now backward; (6) **alternative options eliminated**: comment-only-no-enforcement drifts; FAIL-on-overspend too rigid for framework spirit; per-project/per-year budgets misread McKinley; annual-review-only loses commit-time friction; binary `boring|modern` enum mis-classifies forced-moves; (7) **trade-offs accepted**: classification ambiguity exists for borderline cases (e.g. Zustand "modern in 2023, becoming boring in 2025-2026") — paved-road convention is to lean toward `boring` when an incumbent is being displaced AND the displacer has reached >50% adoption per measurable metrics (npm dl, satisfaction surveys, etc.), and to consult sub-agent research when ambiguous.

This AgDR fixes the **fourth local extension to upstream AgDR**. Detailed semantics (enum values, validation rules, token counting algorithm, WARN message format) are captured in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) and [docs/agdr/agdr-template.md](agdr-template.md) updates committed alongside this AgDR.

## Consequences

- **One new required frontmatter field** in every AgDR (existing and future):
 - `boring_choice`: enum `boring | modern | forced-move | not-applicable`
- **One conditional frontmatter field**:
 - `boring_exception_reason`: required iff `boring_choice: modern`. Short justification (≥1 paragraph, ideally the McKinley "3 paragraphs of pain" framing) of why a non-incumbent choice is justified.
- **Hook updates** in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts):
 - Rule 3 (required fields) extended with `boring_choice`
 - New rule 14 (`boring_choice` enum check, 4 values)
 - New rule 15 (conditional `boring_exception_reason` required iff `boring_choice: modern`)
 - New rule 16 (token counter): scan all `docs/agdr/AgDR-*.md` files with `status: executed` and not `status: superseded`, count those with `boring_choice: modern`, **WARN at commit if count > 3** (with explicit message naming the AgDRs that contribute to the count)
- **Templates updated** ([docs/agdr/agdr-template.md](agdr-template.md), [docs/agdr/agdr-template-short.md](agdr-template-short.md)) with the new field + decision criteria documented in the Field Reference section.
- **Retroactive bulk classification** of all 53 existing AgDRs via sub-agent verification (5 parallel sub-agents, each handling ~10-13 AgDRs):
 - Each sub-agent receives the AgDR title + tool name + decision context
 - Each sub-agent researches what the boring incumbent was at decision time
 - Each sub-agent classifies as `boring`/`modern`/`forced-move`/`not-applicable` with sourced justification
 - Aggregated results applied to existing AgDR frontmatter via bulk script (similar to AgDR-0003 migration)
 - Final token count surfaced for user review
- **Token spend discussion**: after bulk classification, the user and operator review the total token spend, identify if the budget is exceeded, and decide whether to (a) supersede some modern AgDRs to boring alternatives to reduce spend, (b) accept the current spend as conscious decisions, or (c) adjust the budget threshold for paved-road context (e.g. 4-5 instead of 3 if justified).
- **Going forward**: every new AgDR explicitly classifies its `boring_choice`. Modern picks require `boring_exception_reason` documenting the McKinley 4-criteria framework satisfaction (incumbent failure documented, within-ecosystem, active-not-decaying, AI-verifiable). Hook surfaces token spend at commit, providing visible friction.
- **Re-evaluation triggers** for this extension:
 - Upstream `me2resh/agent-decision-record` adds equivalent boring/modern field → drop local extension and re-vendor
 - The 4-value enum proves insufficient (e.g. new framework introduces 5th category) → add value
 - Token counter WARN proves too noisy or too lax → tighten/loosen threshold
 - McKinley's framework is meaningfully revised by the author or successor → update accordingly
- **Migration path** if superseded: revert hook diff (3 rules) + remove the field from all 53 AgDRs (mechanical reverse of bulk migration script).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Meta-extension AgDR that *creates* a local baseline (the `boring_choice` enum + innovation token counter framework) rather than aligning to a vendor or canonical spec. The synthesized inputs (McKinley 2015 "Choose Boring Technology", Glyph 2024 "Against Innovation Tokens" boundary-token refinement, Charity Majors 2023 culture extension, Brethorst 2025 AI-era update, Gergely Orosz 2024 vibes-shift confirmation) are essays and patterns rather than configurations to align against; no upstream specifies an "innovation token frontmatter field" or "3-token soft budget enforcement hook" that this AgDR could match or deviate from. Per AgDR-0005 §N/A pattern, meta-extension AgDRs that establish their own local baseline are explicitly classified `Alignment: N/A`.

## Artifacts

- This AgDR
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — extended hook with boring_choice + token counter rules
- [docs/agdr/agdr-template.md](agdr-template.md) — updated full template with new field
- [docs/agdr/agdr-template-short.md](agdr-template-short.md) — updated short template
- Predecessor extensions: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) (extensions 1+2), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (extension 3)
- Dan McKinley — "Choose Boring Technology" (2015 essay): <https://mcfunley.com/choose-boring-technology>
- Dan McKinley — "Choose Boring Technology" (talk version): <https://boringtechnology.club>
- Glyph — "Against Innovation Tokens" (July 2024 — boundary tokens refinement): <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Charity Majors — "Choose Boring Culture" (May 2023): <https://charity.wtf/2023/05/01/choose-boring-technology-culture/>
- Aaron Brethorst — "Choose Boring Technology, Revisited" (July 2025 — AI-era update): <https://www.brethorsting.com/blog/2025/07/choose-boring-technology,-revisited/>
- Refactoring.fm — "How to Choose Between Boring and Hype": <https://refactoring.fm/p/how-to-choose-between-boring-and>
- Gergely Orosz — "What's Old Is New Again" (June 2024 vibes shift confirmation): <https://shiftmag.dev/developer-careers-gergely-orosz-3512/>
- Will Larson — Engineering Strategy: <https://lethain.com/engineering-strategy/>
- HN — "Choose Boring Technology and LLMs": <https://news.ycombinator.com/item?id=42086289>
- Stripe + Ruby case study (boring winner): <https://newsletter.pragmaticengineer.com/p/stripe>
- Discord + Elixir case study (justified modern winner): <https://discord.com/blog/how-discord-scaled-elixir-to-5-000-000-concurrent-users>
- Counter-perspective: <https://mgks.dev/blog/2026-03-13-llms-don-t-actually-push-you-toward-boring-technology/>
