# AgDR Template

> **Vendored** from [me2resh/agent-decision-record](https://github.com/me2resh/agent-decision-record) `agdr-template.md` at commit `3186bc9` (2026-02-08).
> **Local extensions** (only diff vs upstream — see [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md), [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md), [AgDR-0177](AgDR-0177-synthesis-kind-extension.md)):
> 1. `language: en` is a required frontmatter field.
> 2. **License + cost transparency**: `license`, `license_osi`, `cost_model` are required frontmatter fields. `cost_model` ∈ {`free-self-host`, `free-saas-tier`, `freemium-gated`, `paid-only`, `not-applicable`}; the two paid values require a `cost_exception_reason` field.
> 3. **Web-sources discipline**: the `## Artifacts` section must cite at least **3 distinct external URLs** (forces decisions to rest on linkable web sources, not agent training-data claims).
> 4. **Choose Boring Technology discipline** (Dan McKinley 2015 + 2024-2026 refinements): `boring_choice` is a required frontmatter field ∈ {`boring`, `modern`, `forced-move`, `not-applicable`}. `modern` requires `boring_exception_reason` (McKinley "three paragraphs of pain"). Hook WARNs if total `modern` count across executed AgDRs exceeds **3 innovation tokens** (McKinley budget — soft ceiling not hard cap).
> 5. **Baseline alignment discipline**: a required `## Baseline & Deviations` body section declares the authoritative baseline (vendor docs / canonical spec / RFC) + `Accessed:` date + `Alignment:` enum ∈ {`Full`, `Partial`, `N/A`}. `Full` requires ≥3 enumerated `Verified aspects`; `Partial` requires a `Deviations` table with all cells filled; `N/A` requires a `Justification` paragraph (≥20 chars). Hook WARNs when `Accessed:` is > 6 months old.
> 6. **Architectural Fitness Function discipline — per-decision `verifications:` list** (per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md)): a required `verifications:` frontmatter field holds **one or more** fitness functions (Ford: a characteristic is protected by *many* fitness functions, not one), each classified by three closed vocabularies — `subject` ∈ {`template`, `code`, `deployment`, `runtime`, `process`} × `mechanism` ∈ {`hash-pin`, `script`, `linter`, `test`, `metric`, `monitor`, `checklist`, `runbook`} × `invocation` ∈ {`automated`, `manual`} — plus the mechanism's artefact field (`hash-pin`→`config:` (+`sha256:` under `templates/**`); `script`/`linter`/`test`/`metric`/`monitor`→`script:` or `tool:` (+`expect:` for `deployment`/`runtime`); `checklist`→`checklist:`; `runbook`→`runbook:`). A decision with nothing verifiable declares `verifications: []` **explicitly** (an absent key is a hook failure). Follow-through for `mechanism ∈ {checklist, runbook}` (audit-log files + Prometheus staleness metric + R45) per [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md). Full spec in [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) §1–§5.
> 7. **Citation source quality discipline** (per [AgDR-0176](AgDR-0176-citation-source-quality-extension.md)): the `## Baseline & Deviations` section MUST include `Archived:` (Internet Archive Wayback snapshot URL) + `SourceTier:` (enum ∈ {`vendor-docs`, `vendor-blog`, `peer-reviewed`, `standards-body`, `community-repo`, `independent-press`, `personal-blog`}) sub-fields when `Baseline:` is not `[None applicable](N/A)`. Cited URLs (Baseline + Artifacts) MUST NOT appear in `fragments/citation-quality/ai-farm-denylist.txt`.
> 8. **Synthesis classification + user-validation discipline** (per [AgDR-0177](AgDR-0177-synthesis-kind-extension.md)): `synthesis_kind` is a required frontmatter field ∈ {`standard-adoption`, `forced-synthesis`, `meta-policy`} (no `full-invention` value). `forced-synthesis` requires a `## Standard search evidence` body section listing ≥3 named standards examined and rejected. `user_validated_date` (YYYY-MM-DD) + `user_validated_by` (name) frontmatter fields are required when ANY of: `synthesis_kind ∈ {forced-synthesis, meta-policy}`, `boring_choice: modern`, `cost_model ∈ {paid-only, freemium-gated}` — structural reminder that the user explicitly validated the decision (honor system; AGENTS.md forbids self-validation by AI). Hook BLOCKs `boring_choice: not-applicable` + `synthesis_kind: standard-adoption` as a contradictory combination.
> 9. **Operational-surface discipline — `operational_surface:` field** (per [AgDR-0215](AgDR-0215-operational-surface-frontmatter-and-sre-inventory.md)): a required frontmatter field, value `false` OR a list of `{ tool, locator, inspect }` entries (`tool` = open lowercase-kebab slug; `locator` = where to look — dashboard UID / project slug / LogQL query / Forgejo REST path; `inspect` = the triage question). This is **not** a `verifications:` entry — it declares the live operational surface a human/agent goes to *triage* (dashboards, error trackers, log queries, issue/CI/dep queues), aggregated into `docs/sre/operational-surfaces.md` (the `/sweep` inventory) by `scripts/fitness/gen-operational-surfaces.ts`. An absent key is a hook failure (R52, forcing-function for coverage). Reserve `subject: runtime` + `mechanism: monitor/metric` in `verifications:` for genuine runtime *fitness functions* (SLOs / golden signals), not tool-adoption.
> 10. Conformance is enforced by [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts).

Use this template when documenting AI agent decisions.

## Full Template

```markdown
---
id: AgDR-{NNNN}
timestamp: {YYYY-MM-DDTHH:MM:SSZ}
agent: {agent-name}
model: {model-id}
session: {session-id-if-available}
trigger: {user-prompt | hook | automation}
status: {proposed | executed | superseded}
supersedes: {AgDR-XXXX if replacing another}
language: en
license: {SPDX-id-or-"Proprietary"-or-"not-applicable"}
license_osi: {true | false | not-applicable}
cost_model: {free-self-host | free-saas-tier | freemium-gated | paid-only | not-applicable}
cost_exception_reason: {required-iff-cost_model-is-freemium-gated-or-paid-only}
boring_choice: {boring | modern | forced-move | not-applicable}
boring_exception_reason: {required-iff-boring_choice-is-modern, McKinley "3 paragraphs of pain"}
synthesis_kind: {standard-adoption | forced-synthesis | meta-policy} # per AgDR-0177
user_validated_date: {YYYY-MM-DD} # required-iff R44 trigger fires (see AgDR-0177)
user_validated_by: {name} # required-iff R44 trigger fires (see AgDR-0177)
operational_surface: false # AgDR-0215 — REQUIRED. `false` if this decision exposes no inspectable surface, OR a list of { tool, locator, inspect } (see below). NOT a verification — the live surface a human/agent triages in /sweep.
  # When this AgDR adopts a tool with an inspectable operational surface, replace `false` with:
  # - tool: { lowercase-kebab slug — open vocabulary, e.g. grafana/glitchtip/forgejo/renovate }
  #   locator: { where to look — dashboard UID / project slug / LogQL query / Forgejo REST path }
  #   inspect: { the triage question — what to look for }
verifications: # AgDR-0156 — one or more fitness functions (subject × mechanism × invocation); `verifications: []` ONLY when nothing is mechanically or humanly verifiable
  # subject ∈ {template | code | deployment | runtime | process}
  # mechanism ∈ {hash-pin | script | linter | test | metric | monitor | checklist | runbook}
  # invocation ∈ {automated | manual}  (default: automated for mechanical mechanisms; manual for checklist/runbook)
  # required artefact field per mechanism:
  #   hash-pin → config:  (+ sha256: 64-hex digest ONLY when config: is under templates/**)
  #   script | linter | test | metric | monitor → script: OR tool:  (+ expect: for subject deployment/runtime)
  #   checklist → checklist:   |   runbook → runbook:
  - subject: { template | code | deployment | runtime | process }
    mechanism: { hash-pin | script | linter | test | metric | monitor | checklist | runbook }
    invocation: { automated | manual }
    config: { path/to/canonical/config } # hash-pin
    # sha256: { 64-hex }       # only when config: is under templates/**
    # script: { path }         # script/linter/test/metric/monitor
    # tool: { named-verifier }  # alternative to script:
    # expect: { value }        # subject deployment/runtime
    # checklist: { path }      # checklist
    # runbook: { path }        # runbook
---

# {Short descriptive title}

> In the context of {situation/context}, facing {concern/problem}, I decided {decision} to achieve {goal/benefit}, accepting {tradeoff/downside}.

## Context

{2-4 bullet points of decision-relevant context only}

- What problem are we solving?
- What constraints exist?
- What's the current state?

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Option A | Pro 1, Pro 2 | Con 1, Con 2 |
| Option B | Pro 1, Pro 2 | Con 1, Con 2 |
| Option C | Pro 1, Pro 2 | Con 1, Con 2 |

## Decision

Chosen: **{Option}**, because {justification with specific reasoning}.

## Consequences

- {Positive consequence 1}
- {Positive consequence 2}
- {Negative consequence / tradeoff}

## Baseline & Deviations

**Baseline:** [name of authoritative source](URL) — **Accessed:** YYYY-MM-DD
**Archived:** https://web.archive.org/web/{TIMESTAMP}/{URL}
**SourceTier:** {vendor-docs | vendor-blog | peer-reviewed | standards-body | community-repo | independent-press | personal-blog}
**Alignment:** {Full | Partial | N/A}

<!-- Archived: + SourceTier: are required iff Baseline is not [None applicable](N/A). See AgDR-0176. -->

<!-- If Alignment: Full -->
**Verified aspects:**
- {aspect 1 — e.g. installation method matches vendor "Production deployment" §2.1}
- {aspect 2}
- {aspect 3 — minimum 3 distinct items required}

<!-- If Alignment: Partial -->
**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
|... |... |... |... |

<!-- If Alignment: N/A -->
**Justification:** {≥1 paragraph — e.g. "Internal paved-road convention with no vendor baseline applicable", "Meta/policy AgDR with no software tool", "Tool unmaintained, no current authoritative documentation exists"}

## Artifacts

- {Link to PR, commit, or related code}
- {Link to related AgDRs}
- {>=3 distinct external URLs total — official docs, comparative sources, references for eliminated options}
```

## Short Template

For simpler decisions:

```markdown
---
id: AgDR-{NNNN}
timestamp: {YYYY-MM-DDTHH:MM:SSZ}
agent: {agent-name}
model: {model-id}
trigger: {trigger}
status: executed
language: en
license: {SPDX-id-or-"not-applicable"}
license_osi: {true | false | not-applicable}
cost_model: {free-self-host | free-saas-tier | freemium-gated | paid-only | not-applicable}
boring_choice: {boring | modern | forced-move | not-applicable}     # AgDR-0004
synthesis_kind: {standard-adoption | forced-synthesis | meta-policy} # AgDR-0177
user_validated_date: {YYYY-MM-DD} # required-iff R44 trigger (synthesis/meta/modern/paid)
user_validated_by: {name}         # required-iff R44 trigger
operational_surface: false        # AgDR-0215 — REQUIRED. `false` or a list of { tool, locator, inspect }
verifications:                    # AgDR-0156 — ≥1 fitness function, or `[]` if nothing verifiable
  - subject: { code }             # subject ∈ {template|code|deployment|runtime|process}
    mechanism: { hash-pin }       # mechanism ∈ {hash-pin|script|linter|test|metric|monitor|checklist|runbook}
    invocation: { automated }     # invocation ∈ {automated|manual}
    config: { path }              # artefact field depends on mechanism (see agdr-template-short.md)
---

# {Title}

> In the context of {context}, facing {concern}, I decided {decision} to achieve {goal}, accepting {tradeoff}.

## Options Considered
| Option | Pros | Cons |
|--------|------|------|
| A |... |... |
| B |... |... |

## Decision
Chosen: **{Option}**, because {justification}.

## Baseline & Deviations
**Baseline:** [authoritative source](URL) — **Accessed:** YYYY-MM-DD
**Alignment:** {Full | Partial | N/A}
{plus Verified aspects list / Deviations table / Justification paragraph per Alignment value — see full template}

## Artifacts
- {>=3 distinct external URLs}
```

## Field Reference

### Metadata Fields

| Field | Required | Description |
|-------|----------|-------------|
| `id` | Yes | Format: `AgDR-NNNN` (zero-padded, e.g., `AgDR-0001`) |
| `timestamp` | Yes | ISO-8601 format with timezone: `2026-01-30T18:45:00Z` |
| `agent` | Yes | Identifier for the AI agent: `claude-code`, `copilot`, `cursor`, `windsurf` |
| `model` | Yes | Specific model used: `claude-opus-4-5-20251101`, `gpt-4-turbo` |
| `session` | No | Session identifier if available (for traceability) |
| `trigger` | Yes | What initiated: `user-prompt`, `hook`, `automation` |
| `status` | Yes | Current state: `proposed`, `executed`, `superseded`, `deprecated` |
| `supersedes` | No | ID of AgDR this replaces (if any) |
| `language` | Yes | **(local extension)** Must equal `en`. |
| `license` | Yes | **(local extension)** SPDX identifier of the chosen tool's license, e.g. `MIT`, `Apache-2.0`, `AGPL-3.0`, `MPL-2.0`, `BSD-2-Clause`. Use `Proprietary` for non-OSS, `not-applicable` for meta/policy decisions with no software tool. Multi-license tools may use `+` (e.g. `AGPL-3.0 + Apache-2.0 (SDK)`). |
| `license_osi` | Yes | **(local extension)** `true` if license is OSI-approved (https://opensource.org/licenses/), `false` if not (SSPL, BSL, FSL, Elastic License v2, Commons Clause, proprietary, etc.), `not-applicable` for meta decisions. |
| `cost_model` | Yes | **(local extension)** Enum: `free-self-host` (OSS we run, no fees), `free-saas-tier` (SaaS with sufficient free tier), `freemium-gated` (free tier insufficient — requires `cost_exception_reason`), `paid-only` (no free option — requires `cost_exception_reason`), `not-applicable`. |
| `cost_exception_reason` | Conditional | **(local extension)** Required iff `cost_model` ∈ {`freemium-gated`, `paid-only`}. Short justification of why a paid tool is acceptable for the paved road. |
| `boring_choice` | Yes | **(local extension)** Choose Boring Technology classification ∈ {`boring`, `modern`, `forced-move`, `not-applicable`}. `boring` = incumbent dominant well-understood choice (no innovation token cost). `modern` = non-incumbent choice for DX/perf/taste reasons (1 innovation token, total budget = 3 per Dan McKinley). `forced-move` = incumbent decaying (license drama / archived / dying) → fork or successor with credible governance is the new boring (no token cost, per Glyph 2024). `not-applicable` = meta/policy decision with no software tool. |
| `boring_exception_reason` | Conditional | **(local extension)** Required iff `boring_choice: modern`. McKinley's "three paragraphs of pain" justification — write down the documented incumbent failure that justifies spending an innovation token on the modern choice. |
| `synthesis_kind` | Yes | **(local extension — AgDR-0177)** Classification of the AgDR's posture relative to existing standards ∈ {`standard-adoption` (adopts a named standard tel quel), `forced-synthesis` (no transverse standard fits — synthesises with vocabulary borrowed from named standards; requires `## Standard search evidence` body section with ≥3 standards examined), `meta-policy` (pure internal convention, no pretention to a standard)}. No `full-invention` value — forces honest classification. Hook BLOCKs `boring_choice: not-applicable` + `synthesis_kind: standard-adoption` (contradictory: adopting a named standard IS choosing a tool/artefact). |
| `user_validated_date` | Conditional | **(local extension — AgDR-0177)** Required iff ANY of: `synthesis_kind ∈ {forced-synthesis, meta-policy}`, `boring_choice: modern`, `cost_model ∈ {paid-only, freemium-gated}`. ISO-8601 date `YYYY-MM-DD` when the user explicitly validated the decision. AGENTS.md instructs AI agents to ask the user before setting this field; the hook BLOCKs absence with a stop-message instructing the agent to ask. Honor system — structural reminder, not crypto. |
| `user_validated_by` | Conditional | **(local extension — AgDR-0177)** Required iff `user_validated_date` is required (same triggers). Free-form name of the user who validated. |
| `operational_surface` | Yes | **(local extension — AgDR-0215)** `false`, OR a list of `{ tool, locator, inspect }` entries declaring the inspectable operational surface(s) this decision exposes (`tool` = open lowercase-kebab slug; `locator` = where to look; `inspect` = the triage question). Aggregated into `docs/sre/operational-surfaces.md` (the `/sweep` inventory) — NOT a verification. Absent = hook failure (R52). |

### Baseline & Deviations Section (local extension — AgDR-0005)

Required body section in every AgDR. Captures whether our configuration aligns with the authoritative upstream baseline (vendor docs / canonical spec / RFC) and lists deviations explicitly.

| Sub-field | Required | Description |
|-----------|----------|-------------|
| `Baseline:` | Yes | Markdown link `[name](URL)` to the authoritative source. Use the most specific URL available (e.g. vendor's "Production deployment" page, not the project homepage). For `Alignment: N/A`, this field may be omitted or set to `[None applicable](N/A)`. |
| `Accessed:` | Yes | ISO-8601 date `YYYY-MM-DD` when the baseline was last verified. Hook WARNs (not BLOCK) when > 6 months old. |
| `Alignment:` | Yes | Enum ∈ {`Full`, `Partial`, `N/A`}. `Full` = config matches vendor recommendations; `Partial` = intentional deviations exist; `N/A` = no authoritative baseline applies (meta/policy, internal convention, unmaintained tool). |
| `Verified aspects:` | Conditional | Required iff `Alignment: Full`. Bulleted list of ≥3 distinct aspects checked against the baseline (e.g. installation method, default config, recommended flags, hardening section). |
| `Deviations:` | Conditional | Required iff `Alignment: Partial`. Markdown table with columns `Aspect | Baseline recommendation | Our choice | Rationale`. All cells must be filled. |
| `Justification:` | Conditional | Required iff `Alignment: N/A`. Paragraph (≥20 chars) explaining why no baseline applies. |
| `Archived:` | Conditional | **(local extension — AgDR-0176)** Required iff `Baseline:` ≠ `[None applicable](N/A)`. Internet Archive Wayback snapshot URL matching `https://web.archive.org/web/[0-9]+/.*`. Captured at `Accessed:` time via `curl -sI https://web.archive.org/save/<URL>` (read `Content-Location:` response header). Fixes the cited content's bytes against future link rot. |
| `SourceTier:` | Conditional | **(local extension — AgDR-0176)** Required iff `Baseline:` ≠ `[None applicable](N/A)`. Enum ∈ {`vendor-docs`, `vendor-blog`, `peer-reviewed`, `standards-body`, `community-repo`, `independent-press`, `personal-blog`}. Hook WARNs when `personal-blog` is used on a `tier: 1` AgDR. The same enum applies to URLs cited in `## Artifacts` (informally — no per-URL field, but reviewers should sanity-check). Cited domains MUST NOT appear in [fragments/citation-quality/ai-farm-denylist.txt](../../fragments/citation-quality/ai-farm-denylist.txt). |

### Standard Search Evidence Section (local extension — AgDR-0177)

Required body section ONLY when `synthesis_kind: forced-synthesis`. Documents which transverse standards were examined and rejected as "doesn't fit at this granularity" before deciding to synthesise locally. Forces evidence of search.

```markdown
## Standard search evidence

(Required by R43 because this AgDR is itself `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesise:

- **{Standard name}** (URL) — reason for rejection at this granularity
- **{Standard name}** (URL) — reason for rejection
- **{Standard name}** (URL) — reason for rejection (minimum 3 named standards)

Verdict: {synthesis is forced; vocabulary borrowed from X, Y, Z; paved-road-specific minimum format invented}.
```

Hook BLOCKs `forced-synthesis` without this section or with < 3 named standards listed.

### Status Values

| Status | Meaning |
|--------|---------|
| `proposed` | Decision documented but not yet implemented |
| `executed` | Decision made and implemented |
| `superseded` | Replaced by a newer AgDR (link in `supersedes`) |
| `deprecated` | No longer valid, not replaced |

### Trigger Values

| Trigger | When Used |
|---------|-----------|
| `user-prompt` | User explicitly asked to make a decision |
| `hook` | Pre-commit or CI hook detected a decision |
| `automation` | Automated pipeline triggered the decision |
| `self-initiated` | Agent proactively documented during coding |

## Naming Convention

File name format: `AgDR-{NNNN}-{slug}.md`

- `NNNN`: Zero-padded number (0001, 0002,...)
- `slug`: Lowercase, hyphenated summary (max 50 chars)

Examples:
- `AgDR-0001-use-vitest-for-testing.md`
- `AgDR-0002-jwt-for-authentication.md`
- `AgDR-0044-postgres-over-mysql.md`

## The Y-Statement

The Y-statement is a one-line summary that captures the essence of the decision:

```
In the context of [situation],
facing [concern],
I decided [decision]
to achieve [goal],
accepting [tradeoff].
```

### Examples

**Good:**
> In the context of a React Native app, facing slow list rendering with 1000+ items, I decided to use FlashList to achieve 60fps scrolling, accepting the learning curve of a new API.

**Too vague:**
> In the context of our app, facing performance issues, I decided to use a better library to achieve better performance, accepting some tradeoffs.

## Tips for Writing Good AgDRs

1. **Be specific** - "3x faster" beats "much faster"
2. **List real options** - Don't create strawman alternatives
3. **Justify with evidence** - Benchmarks, docs, team experience — and **cite them as URLs in `## Artifacts`** (≥3 distinct external URLs required)
4. **Own the tradeoffs** - Every decision has downsides
5. **Keep it brief** - If it's too long, the decision might be too big
6. **Link artifacts** - Connect to PRs, commits, issues, and external sources
7. **Web sources, not training data** - The agent must rely on linkable web sources for tool comparisons (official docs, 2025-2026 comparative articles, project repos), not on potentially-stale training-data knowledge.
