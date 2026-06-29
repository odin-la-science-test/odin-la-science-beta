---
id: AgDR-0215
timestamp: 2026-05-30T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: meta-policy
user_validated_date: 2026-05-30
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/gen-operational-surfaces.ts
---

# `operational_surface` frontmatter field + SRE operational-surfaces inventory

> In the context of observability/process tools exposing surfaces a human/agent must periodically inspect, facing no machine-readable where-to-look inventory, I decided a mandatory `operational_surface:` field (`false` | list) aggregated into docs/sre/operational-surfaces.md, to achieve a non-driftable /sweep inventory, accepting a one-time corpus backfill.

## Context

- The paved road adopts a stack of tools that expose **operational surfaces** an agent or human goes to *inspect* periodically: Grafana (dashboards + alerts, [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)), GlitchTip (error tracker), Loki (logs, [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)), Forgejo (issues / PRs / CI, [AgDR-0012](AgDR-0012-forgejo-self-hosted-on-ovh-as-vcs-hosting.md)), Renovate, Pact broker, Unleash flags.
- **The category problem this AgDR resolves.** The `verifications:` block ([AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md)) answers *"what confirms THIS decision is respected?"* — a fitness function. Adopting Grafana is **the subject** of [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md), verified by a script/hash-pin ("Grafana is deployed & single-pane"), **not** by `mechanism: monitor`. "Where do I go look at the live system / the dev process" is a **distinct concept** from "what proves an AgDR holds". Tagging tool-adoption AgDRs with `monitor` would be a category error. (`subject: runtime` + `mechanism: monitor/metric` remain reserved for genuine *runtime fitness functions* — SLOs / golden signals — of which the corpus currently declares zero; populating those is separate, deferred work, not this AgDR.)
- **The gap.** There is no machine-readable inventory of these surfaces. The `/sweep` skill carried a frozen, hand-written `gh`/GitHub-multi-repo dimension list that predates Forgejo ([AgDR-0214](AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md)) and most of the obs stack — it drifts silently and misses newly-adopted surfaces.
- **Precedent that makes this boring, not novel.** `governs:` frontmatter → `GOVERNANCE-INDEX.md` ([AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md)) already establishes the exact pattern: a structural pointer declared in each AgDR's frontmatter, inverted by a generator into an index doc, kept consistent by codegen-with-markers ([AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md)). "Which AgDR governs this code path" and "which surface do I inspect for this concern" are the same derived-index problem.
- **Why mandatory (not optional like `governs:`).** The user's primary requirement is *coverage* — never silently miss a surface on adoption. A required field with no default forces a conscious `false`-or-list answer on every AgDR (the forcing function); an optional field only aggregates what someone remembered to tag, which is the same drift risk as a hand-list. The forcing function is the feature; it costs a one-time backfill of the existing corpus (mechanical, defaulting `false`).
- **Why a field, not a curated doc.** A curated doc re-drifts and has no coverage guarantee; co-locating the surface pointer with the adopting decision (the `governs:` locality argument) plus codegen means the generated inventory can never diverge from the corpus, and capture happens at `/decide` time.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Mandatory `operational_surface:` (`false` \| list) + codegen-aggregated SRE doc (this AgDR)** | True coverage forcing-function; locality (pointer lives with the adopting decision); non-driftable via codegen; reuses the blessed `governs:`→GOVERNANCE-INDEX pattern; capture at `/decide` time | One-time backfill of ~228 `false` entries; "which AgDR needs a non-`false` value" stays convention not hard-lint |
| Optional field only (strict `governs:` parity) | Lightest; no backfill | No coverage guarantee — only aggregates what was remembered; re-introduces silent-miss drift |
| Curated `docs/sre/operational-surfaces.md`, links to AgDRs | Zero machinery; immediate | Re-drifts; no coverage guarantee; surface pointer lives away from the decision |
| Reuse `verifications:` with `subject: runtime` / `mechanism: monitor` | No new field | **Category error** — the surface is not a fitness function of the adopting AgDR; pollutes the runtime-SLO slot |

## Decision

Chosen: **a mandatory `operational_surface:` frontmatter field whose value is `false` or a list of `{tool, locator, inspect}` entries, aggregated by `gen-operational-surfaces.ts` into `docs/sre/operational-surfaces.md` (codegen-with-markers), consumed by `/sweep`** — because (1) it gives the user's required **coverage forcing-function** that no optional field or curated doc can; (2) it **reuses the `governs:`→GOVERNANCE-INDEX pattern** ([AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) / [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md)) verbatim — boring, zero innovation token; (3) it keeps the surface pointer **local to the adopting decision** and **captured at `/decide` time**; (4) it **does not touch `verifications:`** — avoiding the category error of treating an inspectable surface as a fitness function of the adopting AgDR. Alternatives eliminated: optional-only loses the coverage guarantee; the curated doc re-drifts; the `verifications:`-overload conflates two distinct concepts. Trade-off accepted: a one-time mechanical backfill of the corpus to `operational_surface: false`, and the residual that classifying *which* AgDR warrants a non-`false` value remains authoring convention (the stable `locator` pointers — dashboard UID, LogQL, REST path — make this acceptable).

Detailed semantics (field shape, enum of `tool`, conformance rule, generator markers) live in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts), [scripts/fitness/gen-operational-surfaces.ts](../../scripts/fitness/gen-operational-surfaces.ts) and the `/decide` template, committed alongside this AgDR.

## Consequences

- **One new required frontmatter field** in every AgDR (existing and future):
  - `operational_surface`: `false`, **or** a YAML list of entries `{ tool, locator, inspect }` where `tool` = a lowercase-kebab slug naming the adopted tool (**open vocabulary** — the generated `operational-surfaces.md` IS the enumeration; the rule checks slug shape, not membership, so adopting a new tool needs no conformance edit), `locator` = the concrete pointer (dashboard UID / project slug / LogQL query / Forgejo REST path), `inspect` = the triage question (what to look for).
- **New conformance rule** (R52) in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts): field present (BLOCK if absent), value is `false` or a non-empty list where each entry has a slug-shaped `tool` + `locator` + `inspect`. Implemented as a dedicated list parser (NOT added to `REQUIRED_FM_FIELDS`, whose `!fm[field]` scalar check would false-fail the list form's empty scalar value).
- **New generator** [scripts/fitness/gen-operational-surfaces.ts](../../scripts/fitness/gen-operational-surfaces.ts): inverts every non-`false` `operational_surface:` into `docs/sre/operational-surfaces.md` between `<!-- BEGIN_OPERATIONAL_SURFACES -->` / `<!-- END_OPERATIONAL_SURFACES -->`; `--write` regenerates, bare run is the staleness gate (per AgDR-0200). Mirrored into `templates/monorepo-base/`.
- **One-time backfill**: `operational_surface: false` on every AgDR that exposes no surface (~228 paved + consumer LOCAL AgDRs).
- **Populate** the observable AgDRs (Grafana / GlitchTip / Loki / Forgejo / Renovate / Pact / Unleash) with their surface entries.
- **Template + skill updates**: the `/decide` template and `decide` SKILL.md frontmatter reference list the new required field; `project-words.txt` whitelists new tool slugs.
- **`/sweep` rework**: reads the generated `operational-surfaces.md` instead of its frozen list, and targets Forgejo via `tea` ([AgDR-0214](AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md)) instead of `gh`; its dimension structure is otherwise preserved.
- **Not in scope**: declaring runtime SLO / golden-signal fitness functions (`subject: runtime`, `mechanism: monitor/metric`) — that is separate, deferred work; this AgDR only inventories inspectable surfaces.
- **Re-evaluation triggers**: upstream adds an equivalent field → drop the local extension; the `tool` enum proves insufficient → add a value; the inventory grows past the point where a curated section is unmanageable → already covered (it is generated).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-30
**Alignment:** N/A

**Justification:** Meta-policy AgDR that *creates* a local baseline (the `operational_surface` field + SRE inventory generator) rather than aligning to a vendor or canonical spec. Its inputs — Neal Ford's fitness-function taxonomy, Google SRE's golden-signals "what to monitor" guidance, the codegen-with-markers convention (terraform-docs / doctoc), and the in-repo `governs:`→GOVERNANCE-INDEX pattern — are patterns and prior art rather than a configuration to match or deviate from. Per the AgDR-0004 / AgDR-0005 meta-extension precedent, an AgDR that establishes its own local baseline is classified `Alignment: N/A`.

## Artifacts

- This AgDR
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — new R52 rule + `REQUIRED_FM_FIELDS` extension
- [scripts/fitness/gen-operational-surfaces.ts](../../scripts/fitness/gen-operational-surfaces.ts) — the surface-inventory generator
- Pattern precedents in-repo: [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) (`governs:`→GOVERNANCE-INDEX), [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md) (codegen-with-markers), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) (verification taxonomy)
- Google SRE — Monitoring Distributed Systems (the four golden signals / "what to monitor"): <https://sre.google/sre-book/monitoring-distributed-systems/>
- Tom Wilkie — The RED Method (request-rate / errors / duration for services): <https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/>
- terraform-docs — codegen-with-markers reference implementation: <https://github.com/terraform-docs/terraform-docs>
- thlorenz/doctoc — second codegen-with-markers reference: <https://github.com/thlorenz/doctoc>
- Neal Ford et al. — fitness functions (Building Evolutionary Architectures): <https://www.thoughtworks.com/insights/books/building-evolutionary-architectures>
