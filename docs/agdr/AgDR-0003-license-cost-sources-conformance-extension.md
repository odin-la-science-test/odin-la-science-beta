---
id: AgDR-0003
timestamp: 2026-05-06T03:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-15
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Third local AgDR extension: license + cost + web-sources conformance

> In the context of a paved-road AgDR corpus where 'free to use' and 'web-sourced reasoning' are non-negotiable but unenforced, I decided to add `license` / `license_osi` / `cost_model` frontmatter + `## Artifacts` ≥3 URLs rule enforced by the hook, to achieve mechanical license/cost traceability and structural pressure against training-data-only reasoning, accepting URL count as a coarse signal.

## Context

- **Free-of-charge requirement is a paved-road non-negotiable**: every tool chosen must be usable without subscription fees in our self-hosted B2B SaaS posture. Today this is discussed in prose inside each AgDR (« AGPL-3.0 », « FSL non-OSI », « 16-32 GB RAM minimum ») but never expressed as a structured, hook-checkable field — so a future AgDR could quietly slip a paid-only tool through.
- **OSI-approved is the cleanest objective bar against rug-pulls**: every recent license drama (HashiCorp 2023 → BSL, Sentry 2024 → FSL, Elastic 2021 → SSPL/Elastic License v2, MongoDB 2018 → SSPL) came from former-OSS vendors leaving OSI to block cloud competitors. A `license_osi: true/false` field surfaces this risk per decision instead of burying it in prose.
- **Web sources discipline**: the agent producing AgDRs is a language model whose training data has a cutoff and may be stale or wrong on tool comparisons (versions, license changes, project status, EOL announcements). Forcing the `## Artifacts` section to cite real, linkable URLs creates a structural disincentive against decisions resting on training-data claims alone. This rule does not measure source quality (an agent could pad with weak links) but it does prevent the trivial failure mode of zero citations.
- **Existing 38 AgDRs ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) through [AgDR-0127](AgDR-0127-tempo-as-tracing-backend.md))** were written before this extension — adoption requires either grand-fathering them (bypass) or a one-shot migration. The migration is cheap (~30-60 min mechanical) and far more valuable than a permanent grand-father exception that fragments the conformance contract.
- **Vendoring posture from [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) is preserved**: this extension lives only in the local hook + local templates, the upstream `me2resh/agent-decision-record` files remain reference. If upstream ever ships a similar field, we re-vendor and drop the local diff.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined before deciding to synthesise license + cost + ≥3-web-sources discipline:

- **SPDX License List** (<https://spdx.org/licenses/>) — canonical license-identifier registry adopted for the `license:` field; incomplete for newer non-OSS licenses (FSL, BSL, Elastic License v2, SSPL) which we encode as literal strings.
- **Open Source Initiative (OSI) approved-license list** (<https://opensource.org/licenses/>) — authoritative OSI-approval bar; cleanly distinguishes ex-OSS rug-pull licenses; adopted for the `license_osi:` field.
- **VEX (CSAF / OpenVEX / CycloneDX VEX)** (<https://www.cisa.gov/news-events/news/vulnerability-exploitability-exchange-vex>) — lightweight standardized format for security exception tracking; CVE-scoped (wrong scope for license/cost decisions). <!-- # agdr-skip-url-check -->
- **NIST SP 800-218 SSDF** (<https://csrc.nist.gov/Projects/ssdf>) — Secure Software Development Framework includes license-attribution guidance; framework-level, not record-level.

Verdict: SPDX + OSI are adopted vocabularies; the `cost_model` enum and ≥3-web-sources rule are synthesis — no transverse standard exists for "license + cost-posture + minimum-citation" enforcement at AgDR granularity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Add license + cost + sources fields, enforce via the existing hook** | Mechanical guarantee per AgDR; license posture and cost posture become first-class metadata; surfaces rug-pull risk explicitly; ≥3 URLs structurally discourages training-data-only reasoning; backwards-migration is cheap (38 files, mechanical) | One-shot migration of 38 existing files; URL count is coarse (doesn't measure quality); `cost_model` enum requires occasional updates if new business models appear |
| Discuss license/cost in prose only, no enforcement (status quo) | Zero migration; no schema rigidity | A future AgDR can silently choose a paid or non-OSI tool with no mechanical detection; "where are the sources?" stays a manual review concern; rug-pull risk surfaces only if reviewer happens to ask |
| Add license + cost only (no source-count rule) | Lighter migration; no padding-risk on URL count | Loses the structural anti-training-data signal — half the user's request unaddressed |
| Add a free-form `sources:` YAML list in frontmatter instead of body URL count | Structured, parseable | YAML lists in frontmatter are awkward to author and maintain; duplicates the existing `## Artifacts` section; net friction higher than benefit |
| Build a richer license model (SPDX validation, copyleft tagging, dual-license parsing) | Maximum precision | Over-engineering for current need; hook complexity explodes; SPDX is itself incomplete (FSL, BSL absent) |

## Decision

Chosen: **Add license + cost + sources fields, enforce via the existing hook**, because (1) the user's stated requirement (« libre d'utilisation sans frais », « sources web non training data », « tt ca évidement protégé par le hook conformité ») maps one-to-one onto these three additions; (2) **frontmatter fields are the right granularity** for license/cost — they are short, structured, and queryable across the AgDR index without parsing prose; (3) the `cost_exception_reason` conditional field gracefully handles legitimate exceptions (GitHub free tier, GitHub Actions free tier, etc.) without forcing them into a binary that would either reject them or hide them; (4) **a `≥3 distinct URLs` rule in `## Artifacts` is a coarse but cheap signal** — it catches the trivial failure mode of zero citations without pretending to assess source quality; padding remains possible but visible at review; (5) **OSI is the cleanest objective bar** against the recent rug-pull pattern (HashiCorp / Sentry / Elastic / Mongo) and `license_osi: true/false` makes the risk per-decision explicit; (6) **migration of 38 existing AgDRs is cheap** and far better than a permanent grand-father exception that fragments the conformance contract; (7) the alternative (discuss in prose, no enforcement) leaves the door open to future drift exactly where the user has expressed strongest intent — unacceptable for a paved road built on mechanical guarantees.

This AgDR defines the **second + third local extensions** to upstream AgDR (license/cost transparency + web-sources discipline). Detailed rule semantics (cost_model enum values, conditional fields, URL count threshold) are captured in [docs/agdr/agdr-template.md](agdr-template.md) and enforced in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts).

## Consequences

- **Three new required frontmatter fields** in every AgDR (existing and future):
 - `license`: SPDX identifier of the chosen tool's license (e.g. `MIT`, `Apache-2.0`, `AGPL-3.0`, `MPL-2.0`, `PostgreSQL`, `BSD-2-Clause`, `GPL-2.0-only`, `GPL-3.0-or-later`), or `Proprietary` for non-OSS tools, or `not-applicable` for meta/policy decisions with no software tool.
 - `license_osi`: `true` if license is OSI-approved (https://opensource.org/licenses/), `false` otherwise (SSPL, BSL, FSL, Elastic License v2, Commons Clause, Proprietary), or `not-applicable`.
 - `cost_model`: enum `free-self-host` | `free-saas-tier` | `freemium-gated` | `paid-only` | `not-applicable`.
- **One conditional frontmatter field**:
 - `cost_exception_reason`: required iff `cost_model` ∈ {`freemium-gated`, `paid-only`}. Short justification of why a paid tool is acceptable on the paved road.
- **Body rule** added to the conformance hook:
 - `## Artifacts` section must cite **≥3 distinct external URLs** (counted by the hook via `grep -oE 'https?://...' | sort -u | wc -l`).
- **Hook updates** in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts):
 - Rules 3 (required fields) extended with `license`, `license_osi`, `cost_model`.
 - New rules 6, 7, 8 (license_osi enum check, cost_model enum check, conditional `cost_exception_reason`).
 - New rule 13 (Artifacts URL count ≥3).
 - Existing rules 1-9 from the prior version renumbered to 1-5 + 9-12, semantics unchanged.
- **Templates updated** ([docs/agdr/agdr-template.md](agdr-template.md), [docs/agdr/agdr-template-short.md](agdr-template-short.md)) with the new fields and the body rule.
- **38 pre-existing AgDRs migrated** in a one-shot bulk update (mechanical insertion of the three frontmatter lines per file using a small awk script; manual addition of missing URLs to AgDR-0001 through AgDR-0012 which had < 3 sources). Migration is committed atomically with the hook update so no AgDR is briefly non-conformant.
- **Limits acknowledged** (and not papered over):
 - URL count is a coarse signal: it catches zero-citation laziness, not subtle padding with weak links. Review remains the substantive quality gate.
 - SPDX is incomplete: FSL, BSL, and similar new licenses are not in SPDX yet; the `license` field accepts any string, so we can write `FSL-1.1-Apache-2.0` literally.
 - Multi-license tools (e.g. dual-licensed runtime + Apache-2.0 SDK) can use `+` syntax: `license: AGPL-3.0 + Apache-2.0 (SDK)`.
- **Re-evaluation triggers**:
 - Upstream `me2resh/agent-decision-record` adds equivalent license/cost fields → drop the local extension and re-vendor the upstream version
 - Hook proves too noisy or too easily padded → tighten URL-quality heuristic (e.g. require domain diversity, exclude self-references) or drop the URL count rule
 - Cost-model enum proves insufficient (e.g. usage-billed cloud services, BYOL self-host commercial) → add enum values
- **Migration path** if superseded: revert the local hook diff and the three frontmatter lines per AgDR (mechanical reverse of the migration script).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Meta/policy AgDR creating its own local baseline standard. This decision extends the upstream `me2resh/agent-decision-record` template with three new required frontmatter fields (`license`, `license_osi`, `cost_model`), one conditional field (`cost_exception_reason`), and a body rule (Artifacts ≥3 URLs) enforced by the local conformance hook. There is no upstream vendor or canonical-spec baseline to align against: upstream AgDR does not ship license/cost fields, SPDX is a license-identifier registry (not a configuration of an enforcement tool), and OSI publishes a license list (not a policy framework). The closest external references (SPDX identifiers, OSI license list) are encoding standards we cite trivially, not tools whose defaults we deviate from. The AgDR is the baseline.

## Artifacts

- This AgDR
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — extended hook
- [docs/agdr/agdr-template.md](agdr-template.md) — updated full template
- [docs/agdr/agdr-template-short.md](agdr-template-short.md) — updated short template
- Predecessor extension: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md)
- Open Source Initiative — canonical OSI license list: <https://opensource.org/licenses/>
- SPDX License List (SPDX identifiers reference): <https://spdx.org/licenses/>
- Sentry FSL announcement (illustrative non-OSI rug-pull pattern, 2024): <https://blog.sentry.io/introducing-the-functional-source-license-freedom-without-free-riding/>
- HashiCorp BSL announcement (2023, illustrative): <https://www.hashicorp.com/blog/hashicorp-adopts-business-source-license>
- Elastic License v2 / SSPL (2021, illustrative): <https://www.elastic.co/blog/why-license-change-aws>
- Y-statement format reference: <https://medium.com/olzzio/y-statements-10eb07b5a177>
