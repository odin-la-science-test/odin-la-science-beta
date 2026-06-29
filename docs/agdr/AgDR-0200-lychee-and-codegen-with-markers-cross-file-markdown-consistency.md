---
id: AgDR-0200
timestamp: 2026-05-28T23:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-lychee-and-codegen-with-markers-cross-file-markdown-consistency.sh
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/gen-agdr-index.ts
---

# Lychee + codegen-with-markers as the markdown cross-file consistency stack — link integrity + source-of-truth derived sections

> In the context of a paved-road with growing markdown docs (AgDRs, READMEs, CONVENTIONS, Diátaxis), facing cross-file drift on rename (broken links + stale derived-doc lists), I decided lychee for link integrity + codegen-with-markers for derived sections, to achieve mechanical CI consistency, accepting one-time regenerator scripts per managed list.

## Context

- Existing markdown-quality stack ([AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) markdownlint + cspell) verifies **intra-file** syntax and spelling but does not detect **cross-file** drift: a `[link](./other.md#section)` to a renamed file/anchor, or a hand-maintained list in `README.md` that references commands/configs defined in another source file.
- [AgDR-0029](AgDR-0029-jscpd-as-cross-file-copy-paste-detector.md) (jscpd) detects copy-paste duplication, not divergence-after-rename. [AgDR-0181](AgDR-0181-config-drift-detection-ansible-check-diff.md) covers infra config drift, not markdown.
- Two distinct sub-problems under "cross-file markdown consistency":
  1. **Broken-link drift** — a markdown link `[text](./path#anchor)` that no longer resolves because the target file moved or the heading was renamed. Catchable by a link checker that resolves relative paths and validates anchors.
  2. **Stale-derived-section drift** — a README/docs section that *describes* something defined elsewhere (e.g., listing CLI commands defined in `.opencode/commands/*.md`, listing AgDR IDs from `docs/agdr/`). When the source changes the derived section is not updated unless someone notices. Not catchable by a link checker — no link to chase. Catchable only if the derived section is **regenerated from the source** with the regenerator output diffed against the committed file.
- Lychee ([lycheeverse/lychee](https://github.com/lycheeverse/lychee), Rust, dual Apache-2.0/MIT, v0.24.2 May 2026, 3.6k stars, actively maintained) is the canonical link-integrity tool of the markdown ecosystem in 2026: natively supports markdown + HTML; `--include-fragments=full` validates that `[text](./file.md#section)` resolves to a heading slug that actually exists in `file.md`; `--offline` skips external URLs (deterministic, fast pre-commit); separate official GitHub Action `lycheeverse/lychee-action`.
- The codegen-with-markers pattern (insert auto-regenerated content into a markdown file bounded by HTML-comment markers, regenerate from source, fail CI if regenerated output differs from committed file) is the established community convention: `terraform-docs` ([terraform-docs/terraform-docs](https://github.com/terraform-docs/terraform-docs), MIT, v0.24.0 May 2026, 4.8k stars) uses `<!-- BEGIN_TF_DOCS -->…<!-- END_TF_DOCS -->`; `doctoc` ([thlorenz/doctoc](https://github.com/thlorenz/doctoc), MIT, v2.4.1 April 2026, 4.4k stars) uses `<!-- START doctoc -->…<!-- END doctoc -->`. Both 4k+ stars, both actively maintained, both ship a pre-commit hook recipe, both converge on the same architecture: HTML-comment markers + regenerator script + regenerate-and-diff in CI.
- Jest snapshot testing was considered for case (2) and **explicitly rejected**: the official Jest docs state *"Snapshots help to figure out whether the output of the modules covered by tests is changed, rather than giving guidance to design the code in the first place"* and *"For documentation validation against a source-of-truth, explicit assertions are more appropriate than snapshot comparisons"* ([jestjs.io/docs/snapshot-testing](https://jestjs.io/docs/snapshot-testing)). Snapshots detect *unintended changes* against a captured prior state; what we need is *agreement with a different source-of-truth file*, which is an explicit assertion, not a snapshot.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — lychee (link integrity) + codegen-with-markers (derived sections) (chosen)** | Both adopt established canonical tools (lychee 3.6k★ / terraform-docs 4.8k★ / doctoc 4.4k★, all MIT/Apache, all actively maintained); Tier-2 mechanical fitness fits [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md); lychee offline mode runs in pre-commit without external HTTP dependency; codegen marker convention is identical across the 2 reference projects (HTML comments); CI assertion is a single `git diff --exit-code` after regen; 0 McKinley innovation tokens | Codegen requires one regenerator script per managed list (one-time setup); lychee external-link checks in CI need scheduled cron + cache to avoid rate-limit flakiness (move out of pre-commit) |
| B — `markdown-link-check` (Node) + Jest snapshot tests for derived sections | Node-only stack matches existing TS paved-road | `markdown-link-check` not actively maintained relative to lychee; **Jest itself rejects snapshot for this use case** (citation above) — using it anyway would be a non-boring deviation from the tool's own guidance |
| C — Do nothing, rely on PR review | Zero infra | Drift accumulates silently across ~200 AgDRs + READMEs + CONVENTIONS; matches the "Trust the developer + PR review" anti-option [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) §Options dismisses |
| D — Bespoke markdown AST consistency checker (e.g., unified/remark visitor) | Full control; could combine link + section in one pass | Re-invents lychee + codegen-with-markers; ongoing maintenance burden on a custom tool with zero ecosystem; 1+ McKinley tokens; fails "use the boring tool" test |

## Decision

Chosen: **Option A — lychee for link integrity + codegen-with-markers for source-of-truth derived sections**, because:

1. **Two sub-problems, two boring tools.** Broken-link drift and stale-derived-section drift are mechanically distinct ; the boring tool for each is canonical in 2026 (lychee for the first, the terraform-docs/doctoc HTML-comment-marker pattern for the second). Combining them in a single AgDR matches the [AgDR-0028](AgDR-0028-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.md) (3-tool config-linting trio) and [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) (2-tool docs-quality duo) precedent of one AgDR per problem category, not per tool.
2. **Lychee is the unambiguous 2026 boring choice for link checking**: 3.6k stars, dual Apache-2.0/MIT, v0.24.2 May 2026 (active), official GitHub Action, native markdown + fragment validation. The Node alternative `markdown-link-check` has lower maintenance velocity and no equivalent fragment validation mode. 0 tokens.
3. **Codegen-with-markers is convergent across the two reference projects** (terraform-docs `<!-- BEGIN_TF_DOCS -->` and doctoc `<!-- START doctoc -->`): same architecture, same HTML-comment bracketing, same pre-commit hook integration, same regenerate-and-diff CI assertion. Convergence at this scale (4k+ stars × 2 projects × 4+ years × identical pattern) is the definition of a boring industry standard.
4. **Jest snapshot is explicitly rejected upstream** ([jestjs.io/docs/snapshot-testing](https://jestjs.io/docs/snapshot-testing) — direct citation in Context). Using snapshot for cross-file SSOT would be a non-boring deviation from the snapshot tool's own documented intended use.
5. **Pre-commit / CI split matches lychee's offline/online modes natively.** Pre-commit hook runs `lychee --offline` on staged `.md` files (deterministic, no HTTP, fast). Scheduled CI cron runs `lychee --include-fragments=full` over all `.md` + external URLs (with `--cache` and `--accept` tuning for HTTP rate-limit tolerance). This split is documented as canonical in the lychee docs and removes external-URL flakiness from the developer feedback loop.
6. **Tier-2 mechanical** ([AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) classification): both lychee and the codegen-and-diff assertion are pattern-detection over text returning 0/1 ; `verification_script` exposes a single fitness function entry-point that the paved-road CLI wires into `pnpm fitness:check`.
7. **Verifier-to-AgDR coverage extends [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md)'s table**: AgDR-0033 verified intra-file syntax + spelling on AgDRs / READMEs / Diátaxis docs / CONVENTIONS. AgDR-0200 adds cross-file link integrity + derived-section freshness across the same surface — these two AgDRs jointly cover the markdown-quality lane (syntax + spelling + links + cross-file consistency) without overlap.
8. **0 McKinley innovation tokens.** All three tools (lychee, terraform-docs as reference, doctoc as reference) are MIT/Apache, free, established. The CI plumbing (pre-commit hook + scheduled cron + GitHub Action) reuses the existing AgDR-0013 husky / lint-staged / GH Actions stack with no new infrastructure.

## Consequences

### Tier-2 fitness function (per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md))

- `verification_script: scripts/fitness/run-lychee-and-codegen-with-markers-cross-file-markdown-consistency.sh` — wired into `pnpm fitness:check`, composing:
  - `lychee --offline --include-fragments=full --no-progress` on the markdown surface (`docs/**/*.md`, `**/README.md`, `**/CONVENTIONS.md`, etc.)
  - For each registered codegen target (in `scripts/codegen/*.sh`): run the regenerator → `git diff --exit-code <target file>` → non-zero on drift.

### Pre-commit and scheduled CI integration

- **Pre-commit (lint-staged extension per [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md))**: `lychee --offline --include-fragments=full` on staged `.md` files. Offline mode keeps the hook deterministic and sub-second.
- **Scheduled CI cron (weekly)**: `lychee --include-fragments=full --cache --accept 200,206,429` on the full markdown surface + external URLs, with `--exclude` for domains known to misbehave under bot checks. Cache stored in CI cache layer to amortise external-link cost. Non-blocking warning issue auto-opened on findings (does not block the merge queue — external links go stale for reasons outside repo control).
- **GitHub Action**: official `lycheeverse/lychee-action@v2` for the cron job ; pre-commit binary install via the AgDR-150 devcontainer/mise tool definition.

### Codegen target convention

- Section bracketing follows the convergent reference convention (terraform-docs + doctoc):
  ```markdown
  <!-- BEGIN auto-generated: <section-name> -->
  ... regenerator output ...
  <!-- END auto-generated: <section-name> -->
  ```
- Each codegen target ships a regenerator script under `scripts/codegen/regenerate-<section-name>.{sh|ts}` that reads its declared source-of-truth and rewrites the bounded section in-place in the target markdown file.
- A registry file `scripts/codegen/targets.txt` lists `<regenerator-script> <target-file>` pairs ; the fitness script iterates over the registry.
- New codegen targets are added by appending to the registry, not by modifying the fitness script.

### Verifier-to-AgDR coverage (extends [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md))

| Prior AgDR | How AgDR-0200 verifies it |
|---|---|
| [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) (AgDR cross-references like `[AgDR-0033](...md)`) | lychee validates the relative path resolves and the file exists |
| [AgDR-0144](AgDR-0144-diataxis-as-documentation-structure-framework.md) (Diátaxis docs) | lychee fragment validation across tutorials/how-to/reference/explanation cross-refs |
| [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md) (Starlight external docs) | lychee on Starlight markdown sources |
| [AgDR-0147](AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md) (C4 + AgDR architecture docs) | lychee on the cross-reference graph the C4 docs maintain to AgDRs |
| (any future) CLI commands listed in a README that come from `.opencode/commands/*.md` | codegen-with-markers regenerates the listed-commands section ; CI diff fails on drift |

### Trip wires documented

- **Reopen if lychee maintenance lapses** (e.g., no release for 12+ months, security advisory unaddressed, project archived). Fallback: `markdown-link-check` (Node, slower velocity but still maintained) or `markdown-link-extractor` + custom validator.
- **Reopen if the codegen regenerator catalog grows past ~10 targets** — at that scale a registry-based approach with shared library code may be warranted (today, file-per-target is boring).
- **Reopen if external-link CI cron generates more noise than signal** (rate limits, transient 503s, bot challenges) — possible response: drop external URLs from cron entirely and keep cron offline-only.
- **Reopen if Jest snapshot doctrine changes** in a future Jest major version that explicitly endorses cross-file SSOT comparison — re-evaluate Option B.
- **Reopen if MDX adoption** (currently rejected per [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) trip wires) lands and the codegen markers don't survive MDX parsing — switch to MDX-aware markers or remark plugin chain.

### Token budget

McKinley innovation tokens spent: **0**. Lychee + codegen-with-markers (terraform-docs/doctoc pattern) are all canonical 4-year-mature MIT/Apache OSS with 3.6k–4.8k stars, run inside the existing [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) lint-staged + GH Actions stack ; no novel infrastructure introduced.

## Baseline & Deviations

**Baseline:** [lychee documentation (lychee.cli.rs)](https://lychee.cli.rs/) + [terraform-docs README (HTML-comment marker convention)](https://github.com/terraform-docs/terraform-docs) + [doctoc README (HTML-comment marker convention)](https://github.com/thlorenz/doctoc) + [Jest snapshot docs (rejection rationale)](https://jestjs.io/docs/snapshot-testing) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260522230142/https://lychee.cli.rs/
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**

- **Lychee `--offline` mode for pre-commit**: docs document `--offline` as the canonical fast-path mode that "only check local files and block network requests" — adopted verbatim for the pre-commit hook.
- **Lychee `--include-fragments=full` for anchor validation**: docs document the modes `none`/`anchor-only`/`text-only`/`full` ; `full` selected because cross-file `[text](./other.md#anchor)` is the load-bearing reference shape across the AgDR corpus.
- **Lychee official GitHub Action `lycheeverse/lychee-action`**: docs document this as the canonical CI integration — adopted verbatim for the scheduled cron job.
- **HTML-comment bounded auto-generated sections**: both terraform-docs (`<!-- BEGIN_TF_DOCS -->...<!-- END_TF_DOCS -->`) and doctoc (`<!-- START doctoc -->...<!-- END doctoc -->`) converge on identical bracketing semantics ; adopted as a generic `<!-- BEGIN auto-generated: <name> -->...<!-- END auto-generated: <name> -->` template.
- **Regenerate-and-diff CI assertion**: both terraform-docs and doctoc document the pre-commit / CI workflow as regenerate-then-`git diff` ; adopted as the fitness function shape.
- **Jest snapshot rejected explicitly**: Jest docs themselves state snapshot is not the right tool for cross-source-of-truth assertions ; rejection is grounded in the upstream tool's own documented intended use, not invented opinion.

## Artifacts

- Lychee config template (to be added): `templates/monorepo-base/lychee.toml`
- Codegen target registry template (to be added): `templates/monorepo-base/scripts/codegen/targets.txt`
- Verification script (to be added per Tier-2 cluster authoring): `scripts/fitness/run-lychee-and-codegen-with-markers-cross-file-markdown-consistency.sh`

External sources:

- [Lychee — official site & docs (lychee.cli.rs)](https://lychee.cli.rs/) — vendor-docs / community-repo SourceTier
- [Lychee — GitHub `lycheeverse/lychee`](https://github.com/lycheeverse/lychee) — community-repo (3.6k★, Apache-2.0/MIT dual)
- [Lychee Action — GitHub `lycheeverse/lychee-action`](https://github.com/lycheeverse/lychee-action) — community-repo (official CI integration)
- [terraform-docs — GitHub `terraform-docs/terraform-docs`](https://github.com/terraform-docs/terraform-docs) — community-repo (4.8k★, MIT) — reference pattern for HTML-comment-marker codegen
- [doctoc — GitHub `thlorenz/doctoc`](https://github.com/thlorenz/doctoc) — community-repo (4.4k★, MIT) — reference pattern for HTML-comment-marker codegen
- [Jest — Snapshot Testing](https://jestjs.io/docs/snapshot-testing) — vendor-docs — explicit rejection rationale for Option B
- [Write the Docs — Docs as Code](https://www.writethedocs.org/guide/docs-as-code/) — standards-body (canonical docs-as-code community methodology)
- Related decisions: [AgDR-0033](AgDR-0033-markdownlint-cli2-and-cspell-as-docs-quality-stack.md) (intra-file syntax+spelling — companion lane), [AgDR-0029](AgDR-0029-jscpd-as-cross-file-copy-paste-detector.md) (cross-file duplication — sibling fitness function), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (Tier-2 mechanical classification umbrella), [AgDR-0028](AgDR-0028-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.md) (precedent for multi-tool single-AgDR grouping), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (the pre-commit hook host).
