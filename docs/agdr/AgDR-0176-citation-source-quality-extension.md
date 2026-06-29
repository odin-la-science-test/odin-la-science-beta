---
id: AgDR-0176
timestamp: 2026-05-14T18:00:00Z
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

# Seventh local AgDR extension: Citation source quality — Archived URL + SourceTier on every Baseline citation

> In the context of an AgDR corpus citing web sources, facing a 14% AI-farm citation rate and a sub-agent URL mis-claim observed May 2026, I decided to add `Archived:` (Wayback) + `SourceTier:` sub-fields plus an AI-farm denylist enforced by the hook, to achieve mechanical link-rot resistance and AI-farm exclusion, accepting honor-system limits and ~10-15h corpus backfill.

## Context

- **Paved-road existing local AgDR extensions** (per [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md)):
 1. `language: en` field (mandatory) + blocking conformance hook
 2. `license` + `license_osi` + `cost_model` frontmatter + `## Artifacts` ≥3 web-sources rule
 3. `boring_choice` enum + innovation token counter
 4. `## Baseline & Deviations` section with `Baseline:` URL + `Accessed:` date + `Alignment:` enum
- **The empirical observations that triggered this extension** (gathered over two multi-agent research passes in May 2026):
 - **14% AI-farm citation rate**: of 14 URLs cited by sub-agents in one pass, 2 were AI-content-farm articles with hallmarks of synthetic generation (template structure, generic single-name authorship, future-dated slugs containing "ai-news", composite buzzword titles, marketing framing). Caught only because a later WebFetch verification round was performed; would have shipped into AgDR drafts otherwise.
 - **1 sub-agent mis-claim (both directions)**: an earlier intra-paved-road research sub-agent claimed `https://github.com/aquasecurity/trivy/discussions/9418` was a 404 hallucinated URL. A subsequent WebFetch verification pass confirmed the URL is **live** (opened 2025-09-01 by `wagde-orca`, maintainer `DmitriyLewen` confirms the Ubuntu kernel-CVE detection gap). The false-hallucination claim laundered through two AgDR drafts before WebFetch arbitration caught it. Failure mode: a sub-agent verdict on URL-existence is itself an LLM claim that can be wrong in either direction — only WebFetch is ground truth. This AgDR's `Archived:` discipline encodes ground-truth capture (Wayback snapshot pinned at `Accessed:` time) precisely to break this telephone-game.
 - **1 inverted claim** (counter-example): `https://jwkenney.github.io/auditing-configuration-drift/` was cited as endorsing the `ansible-playbook --check --diff` cron pattern; WebFetch revealed the post explicitly **rejects** the pattern as "too brittle to be useful". The URL was real, the claim was wrong.
- **The sourced research finding**: no dev-friendly transverse standard exists for "citation source quality at AgDR scale". Conceptual matches identified:
 - **Bluebook + perma.cc**: legal-citation standard; Harvard Law Review mandates perma.cc archiving since 2013; court-admissible signed PDF archives. Paid tier required for organisations; format is verbose; **overkill for dev tooling**.
 - **Wikipedia WP:CITE `archive-url` + `archive-date`** ([en.wikipedia.org/wiki/Wikipedia:Citing_sources](https://en.wikipedia.org/wiki/Wikipedia:Citing_sources)): mandatory for external links; IABot ([en.wikipedia.org/wiki/User:InternetArchiveBot](https://en.wikipedia.org/wiki/User:InternetArchiveBot)) automatically archives all external links to the Internet Archive. Plus WP:RSP (Reliable Sources Perennial — [en.wikipedia.org/wiki/Wikipedia:Reliable_sources/Perennial_sources](https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources/Perennial_sources)) classifies common sources into tiers. **Strongest conceptual match**, vocabulary directly borrowable.
 - **CSL / BibTeX**: academic citation format with ~12 mandatory fields (author, title, publisher, edition, DOI, accessed-date, archive-url, …). Comprehensive but heavy.
 - **CycloneDX `purl@version` + `hashes[]`** + Sigstore signatures: supply-chain grade for software artefacts. Wrong scope for text citations.
 - **Internet Archive Save Page Now** ([web.archive.org/save/](https://web.archive.org/save/)): free, no auth required, HTTP GET archives the URL and returns a snapshot pointer in the `Content-Location:` response header. The de-facto archiving backend used by Wikipedia IABot, perma.cc fallback, Bluebook archive-it. **The right primitive at the right cost**.
- **Vocabulary convergence**: across the matched standards the recognized tier vocabulary borrows from Wikipedia WP:RSP categories (`generally-reliable`, `mixed-reliability`, `generally-unreliable`, `deprecated`, `blacklisted`) translated for AgDR scope: **`vendor-docs`** (official documentation of a tool/service we cite), **`vendor-blog`** (official blog posts from the same vendor — usable but biased), **`peer-reviewed`** (arXiv, conference proceedings, journal articles), **`standards-body`** (NIST, ISO, IETF RFC, W3C, OWASP, CNCF), **`community-repo`** (GitHub README, official project docs of an independent OSS project), **`independent-press`** (Help Net Security, The Register, El Reg, InfoQ — when used as engineering evidence not opinion), **`personal-blog`** (single-author blog without org backing — case-by-case, WARN on tier:1 AgDRs).
- **Why mechanical enforcement (hook) instead of just convention**: the four prior extensions ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) `language: en`, [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) sources, [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) `boring_choice`, [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) Baseline) all demonstrated that mechanical enforcement prevents drift better than convention. Without a hook, a future AgDR can silently cite an AI-farm URL without ever consulting Wikipedia WP:RSP or running the Wayback archive.
- **What this extension does NOT guarantee** (honest scope statement):
 - It does **not** verify that the cited URL was real *at the moment of the snapshot*. If an AI-farm site exists at `Accessed:` time and the deny-list has not yet been updated, the snapshot dutifully archives AI-generated content. The deny-list catches **observed** farms, not novel ones.
 - It does **not** verify the *substance* of the cited claim. A snapshot of `jwkenney.github.io/auditing-configuration-drift/` fixes the bytes the author rejected; the AgDR author can still mis-cite it as endorsement. Substantive correctness remains a human review burden.
 - It does **not** verify that `SourceTier` is honestly tagged. A determined liar can tag `personal-blog` as `vendor-docs`. The hook raises the cost of dishonesty (forces explicit tagging), not the ceiling.
- **Why retroactive bulk backfill of all ~175 AgDRs**: per the user's stated rigor preference and the three existing precedents ([AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) backfilled 38 AgDRs; [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) backfilled 53; [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) backfilled 155). Selective backfill would leave silent gaps indistinguishable from oversights. The work is scripted: `curl https://web.archive.org/save/<URL>` per cited Baseline, parse the domain for SourceTier auto-suggestion, human review on ambiguous tier assignments.
- **Build-phase context** ([feedback_agdr_build_phase_rewrite_over](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_agdr_build_phase_rewrite_over.md)): rewrite-over (direct file mutation) is acceptable during paved-road buildout; supersede chains are reserved for post-prod evolution.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesise:

- **Bluebook + perma.cc** (<https://perma.cc>) — legal-citation standard; Harvard Law Review mandates perma.cc since 2013; court-admissible signed PDF archives. Paid tier required for organisations; format is verbose; overkill for dev tooling.
- **Wikipedia WP:CITE `archive-url` + `archive-date`** (<https://en.wikipedia.org/wiki/Wikipedia:Citing_sources>) — mandatory for external links; IABot auto-archives. Plus WP:RSP source-reliability tiers (<https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources/Perennial_sources>). Strongest conceptual match — vocabulary directly borrowed.
- **CSL / BibTeX** (<https://citationstyles.org>) — academic citation format with ~12 mandatory fields. Comprehensive but heavyweight; out of proportion at AgDR scale.
- **CycloneDX `purl@version` + `hashes[]`** (<https://cyclonedx.org>) — supply-chain grade for software artefacts. Wrong scope for text citations.
- **Internet Archive Save Page Now** (<https://web.archive.org/save/>) — free archiving API, the de-facto backend used by Wikipedia IABot + perma.cc fallback. Primitive borrowed for `Archived:` capture.

Verdict: no transverse standard exists at AgDR scale for "citation source quality". Synthesis is forced; vocabulary is borrowed from Wikipedia WP:CITE (`archive-url`) + WP:RSP (source-tier enum) + Internet Archive Save Page Now (archiving primitive).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Add `Archived:` (Wayback) + `SourceTier:` (WP:RSP-derived enum) to the existing Baseline & Deviations section + deny-list file + enforce via hook (chosen)** | Vocabulary 100% borrowed from Wikipedia WP:CITE + WP:RSP + Internet Archive Save Page Now; minimum format (2 sub-fields + 1 deny-list file); catches the two empirically-observed failure modes (link rot, AI-farm laundering); follows the prior four extensions' enforcement pattern; deny-list grows by observation, not by speculation | ~175-AgDR backfill (~10-15h scripted); deny-list is human-maintained (no auto-discovery); cannot detect novel AI-farm domains until first observation; cannot verify substance of citations |
| Adopt verbatim Bluebook + perma.cc | Court-admissible; gold-standard | Paid tier; legal-citation verbosity; massive overshoot for dev tooling |
| Adopt full Wikipedia WP:CITE schema (author + publisher + work + date + archive-url + archive-date + url-status + access-date) | Free, mature, ~30y of refinement | 6+ sub-fields per citation; heavy for AgDR authors; most fields not useful at AgDR scale |
| Adopt CSL/BibTeX | Comprehensive academic standard | 12 mandatory fields; XML/YAML schema; out of proportion for paved-road AgDR scale |
| Add only `Archived:` (no SourceTier, no deny-list) | Minimum diff; closes link rot only | Leaves AI-farm laundering open (snapshot of AI-farm = preserved AI-farm); the empirically-observed 14% rate goes unmitigated |
| Add only deny-list (no `Archived:`, no `SourceTier:`) | Lowest friction | Leaves link rot open; only catches *known* bad domains; no positive signal of source quality |
| Optional / WARN-only (not BLOCK) | Lowest author friction | Same lazy-claim drift mode the prior four extensions demonstrated is defeated only by mandatory enforcement |
| Auto-detect AI-farm via heuristics (URL pattern, future-dated slug, template content) | No manual deny-list maintenance | False positives unacceptable on tier:1 AgDRs; would invent classification rules; violates [feedback_no_heuristic_verification](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_no_heuristic_verification.md) |
| Use a third-party citation-quality SaaS (e.g. Scrapinghub, archive.today commercial, perma.cc paid) | Off-the-shelf, maintained | Cost; vendor lock-in; SaaS dependency on a meta-tool that should be local |

## Decision

Chosen: **add `Archived:` + `SourceTier:` sub-fields to the `## Baseline & Deviations` section + maintain `fragments/citation-quality/ai-farm-denylist.txt` + enforce via the existing conformance hook + retroactive bulk backfill of all ~175 pre-existing AgDRs**, because (1) **mechanical enforcement is the only pattern that has prevented drift across the prior four extensions** — convention-only options have repeatedly underperformed; (2) **the two new fields are minimum-necessary** — `Archived:` alone closes link rot but leaves AI-farm laundering open, deny-list alone catches known bad domains but leaves link rot open, the empirical evidence requires both; (3) **vocabulary is 100% borrowed**: `Archived:` from Wikipedia WP:CITE `archive-url` (used by IABot on every Wikipedia external link), `SourceTier:` enum from Wikipedia WP:RSP categories (translated for AgDR scope), `web.archive.org/save/` API from Internet Archive Save Page Now (the de-facto archiving backend used by Wikipedia + perma.cc fallback); (4) **the deny-list is human-maintained by observation** — it grows as new AI-farms are caught at review or by sub-agent verification rounds, never by speculative pattern-matching that would invent and false-positive; (5) **bulk backfill matches the precedent set by [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) / [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) / [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md)** — 38, 53, and 155 AgDRs respectively were backfilled, leaving no silent gaps; (6) **the alternatives are eliminated**: Bluebook/perma.cc is paid + overkill; full WP:CITE schema is heavy; CSL/BibTeX is academic-overkill; partial adoption (Archived-only or deny-list-only) misses one half of the observed failure modes; optional/WARN drifts; auto-detect-AI-farm invents rules and violates [feedback_no_heuristic_verification](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_no_heuristic_verification.md); SaaS lock-in is wrong scope; (7) **trade-offs accepted**: the section is a discipline mechanism not a content-truth guarantee (snapshot fixes bytes, not facts); deny-list catches observed farms not novel ones; SourceTier honesty depends on the author. Substantive verification remains a human review burden, identical to [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) §"Limits acknowledged".

This AgDR defines the **seventh local extension to upstream AgDR**. Detailed semantics (sub-field grammar, hook validation rules, deny-list format) are captured in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts), [docs/agdr/agdr-template.md](agdr-template.md), and [fragments/citation-quality/ai-farm-denylist.txt](../../fragments/citation-quality/ai-farm-denylist.txt).

## Consequences

- **Two new required sub-fields** in every AgDR's `## Baseline & Deviations` section, with the following grammar:

 ```markdown
 ## Baseline & Deviations

 **Baseline:** [name of authoritative source](URL) — **Accessed:** YYYY-MM-DD
 **Archived:** https://web.archive.org/web/<TIMESTAMP>/<URL>
 **SourceTier:** {vendor-docs | vendor-blog | peer-reviewed | standards-body | community-repo | independent-press | personal-blog}
 **Alignment:** {Full | Partial | N/A}

 <!-- rest of section per AgDR-0005 grammar -->
 ```

 - When `Baseline:` is `[None applicable](N/A)` (i.e. `Alignment: N/A` meta/policy AgDR), `Archived:` and `SourceTier:` are not required.
 - `Archived:` is captured by the AgDR author or hook helper script via `curl -sI "https://web.archive.org/save/<URL>"` and reading the `Content-Location:` response header, which contains the canonical snapshot path. The snapshot is captured **at `Accessed:` time**, not retroactively at backfill time (backfill captures snapshots at backfill time; this is an honest "best available" archive, not a fabricated historical one).

- **Hook updates** in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — **shipped** (R33-R40 implemented and active; backfill of the existing AgDR corpus completed first, then the hook activated, per the atomic-migration pattern of [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) / [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) / [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md)). Note: R36 + R38 + R39 + R40 apply **repo-wide** (not just `docs/agdr/`), since AI agents write URLs in code comments, READMEs, scripts, and configs — same hallucination + AI-farm risk applies everywhere. R33-R35 + R37 remain AgDR-scoped (they are about the `## Baseline & Deviations` section format).
 - **R33 (BLOCKING) — `Archived:` presence**: every AgDR with `Baseline:` ≠ `[None applicable](N/A)` MUST have an `Archived:` field. BLOCK on absence.
 - **R34 (BLOCKING) — `Archived:` format**: the `Archived:` URL MUST match the pattern `https://web.archive.org/web/[0-9]+/.*`. BLOCK on malformed URL.
 - **R35 (BLOCKING) — `SourceTier:` presence + enum**: every AgDR with `Baseline:` ≠ `[None applicable](N/A)` MUST have a `SourceTier:` field set to one of the 7 enum values. BLOCK on absence or invalid value.
 - **R36 (BLOCKING) — AI-farm deny-list, repo-wide**: the domain of EVERY URL appearing in ANY committed file (not just AgDRs — also `*.md`, `*.ts`, `*.js`, `*.py`, `*.sh`, `*.yml`, `*.json`, `Makefile`, etc. — basically any text file in the repo) MUST NOT appear in `fragments/citation-quality/ai-farm-denylist.txt`. URL extraction matches `https?://[^\s)\]\}"'>` ]+`. BLOCK on any match. Rationale: AI agents write URLs in code comments, README files, commit messages, scripts, config files — not just AgDRs — and the same AI-farm + hallucination risk applies everywhere.
 - **R37 (WARN) — personal-blog on tier:1**: if `SourceTier: personal-blog` and AgDR `tier: 1`, emit WARN at commit time with message `AgDR <id>: personal-blog source on tier:1 — consider corroborating with vendor-docs / standards-body / peer-reviewed`. (AgDR-scoped — R37 applies only to `docs/agdr/*.md` because `SourceTier:` is an AgDR field.)
 - **R38 (BLOCKING) — every URL must resolve, repo-wide**: at commit time, the hook performs an HTTP HEAD request on EVERY URL appearing in ANY changed text file (same extraction regex and file scope as R36). Each must return final HTTP 2xx after following redirects (max 5 hops, max 10s per URL). BLOCK on 4xx, 5xx, or DNS resolution failure. Behaviour on network unreachable / total timeout: emit WARN (not BLOCK) so offline commits remain possible — the missed verification is caught at next online commit when the cache (R39) is consulted. Rationale: any AI-written URL anywhere in the repo can be hallucinated (e.g. fabricated GitHub issue numbers in code comments, false Stack Overflow links in README, non-existent npm package URLs in package.json `repository` field) — repo-wide HEAD verification catches them all.
 - **R39 (cache) — 30-day URL status cache**: the hook maintains `fragments/citation-quality/url-status.cache` (gitignored) recording `<URL>\t<status>\t<verified_iso_date>` per URL. R36 + R38 consult the cache first; only re-verify URLs whose `verified_iso_date` is > 30 days old or absent from cache. New URLs added in a commit are ALWAYS re-verified (cache miss). Cache file is per-developer-machine, not committed. Cache is shared across all files (an URL verified in `README.md` does not need re-verification when it later appears in an AgDR — same URL = same cache entry).
 - **R40 (file scope opt-out)**: certain file types are excluded from R36 + R38 to avoid false positives on intentionally-broken-or-example URLs: lock files (`pnpm-lock.yaml`, `package-lock.json`, `Cargo.lock`), build artefact files (`dist/**`, `build/**`, `node_modules/**`, `.git/**`), files matching `**/*.min.js`, and lines containing the magic comment `# agdr-skip-url-check` or `// agdr-skip-url-check`. The skip comment is the documented escape hatch for URLs that intentionally do not resolve (e.g. `http://example.com` in tutorial code, RFC-reserved test URLs).

- **Scope of enforcement — paved-road repo AND every consumer project**: per [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) the future `spr` CLI ([Phase I.F](../../objectif.md)) bootstraps consumer projects (OLS and future B2B SaaS projects) from this paved-road template. The conformance hook + deny-list file + URL cache scaffolding are part of what `spr init` installs into the consumer project's `.git/hooks/` and `fragments/citation-quality/`. Therefore R33–R40 apply to:
 - **(a) this paved-road repo** (~175 AgDRs, templates, scripts, docs) — direct adoption
 - **(b) every consumer project bootstrapped via `spr init`** (the paved-road CLI installs the hook locally) — same R36 + R38 + R39 + R40 enforcement on the consumer's own commits, with the consumer optionally maintaining its own `AgDR-LOCAL-*.md` files (per [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md)) and contributing AI-farm domain observations back to the paved-road `ai-farm-denylist.txt` via PR
 - **Deny-list synchronisation**: the consumer project's `fragments/citation-quality/ai-farm-denylist.txt` is mirrored from the paved-road template at `spr sync` time ([Phase I.G](../../objectif.md)). Consumer-side additions (locally-observed AI-farms not yet in the paved-road list) are kept in a separate `fragments/citation-quality/ai-farm-denylist.local.txt` (consumer-specific, not synced upstream automatically) — both files are consulted by R36
 - This makes the URL discipline a property of the paved-road *posture*, not just of this template repo: any code, AgDR, README, comment, script, or config file written by an AI agent in any project that adopted the paved-road triggers R36 + R38 + R39 + R40 at commit time.

- **New file** `fragments/citation-quality/ai-farm-denylist.txt` — one domain per line, `#`-prefixed comments allowed. Initial content based on empirical observations from May 2026 multi-agent research passes:

 ```
 # Domains identified as AI content farms during May 2026 paved-road research passes.
 # Add new entries on observation; never on speculation.
 # Format: bare domain (no scheme, no path), one per line.
 markaicode.com
 mayhemcode.com
 earezki.com         # Specifically the /ai-news/ subtree; whole-domain block for now
 dikehomme.com
 suprmind.ai
 ef-map.com
 context7mcp.com
 claudefa.st
 explainx.ai
 decisioncrafters.com
 oneuptime.com       # Consistent future-dated slug pattern, treated as AI-generated
 ```

- **Templates updated**: [docs/agdr/agdr-template.md](agdr-template.md) — local-extensions list goes from 5 to 6; new sub-field grammar in the Baseline & Deviations example; Field Reference table receives `Archived:` and `SourceTier:` rows.

- **Retroactive bulk backfill** of all ~175 pre-existing AgDRs in a single scripted pass:
 - For each AgDR file: extract the `Baseline:` URL (when not `[None applicable](N/A)`); `curl https://web.archive.org/save/<URL>` to trigger archival; capture the returned snapshot path; auto-suggest `SourceTier:` by domain (e.g. `grafana.com/docs/*` → `vendor-docs`, `arxiv.org/*` → `peer-reviewed`, `*.github.io/*` → `personal-blog` unless org-owned); human review on the auto-suggestions (~30s per AgDR); commit in batches.
 - **Hook activation order**: backfill commits first, hook rules R33–R37 flip from advisory to BLOCK only after the full corpus is conformant. Same atomic-migration pattern as [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) / [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) / [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md).

- **Going forward**: every new AgDR captures `Archived:` + `SourceTier:` at write-time. The pre-commit hook helper offers `pnpm agdr:archive <URL>` to fetch and format the snapshot path. URLs cited in `## Artifacts` are also checked against the deny-list (R36).

- **Limits acknowledged** (and not papered over):
 - **Snapshot ≠ truth**: `Archived:` fixes the bytes at `Accessed:` time but does not verify the content was accurate or the claim is supported. Inverted citations (`jwkenney` rejected `--check --diff` while being cited as endorsement) remain a human review burden.
 - **R38 verifies existence, not substance**: HTTP 200 means "URL resolves" — it does NOT mean "the cited content supports the claim". A live URL pointing to AI-generated content passes R38 but should be caught by R36 deny-list once the domain is observed. Substantive entailment verification (does the source actually support the AgDR's claim?) remains a human review burden, deliberately deferred per [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) §Re-evaluation triggers (Citations API + Claude-as-judge CI verifier deferred until SOC2 ask or PR-rate threshold).
 - **Deny-list lags reality**: AI-farms are observed and then added. Novel farms slip through until first detection. The list grows by review pressure, not by speculative pattern matching (deliberate choice per [feedback_no_heuristic_verification](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_no_heuristic_verification.md)).
 - **SourceTier honesty depends on the author**: the hook checks enum membership, not whether `vendor-docs` is the truthful tag for the cited URL. A lazy mis-tag passes the hook.
 - **Internet Archive availability**: if `web.archive.org` is down at write-time, `pnpm agdr:archive` fails and the hook BLOCKs — known trade-off (the Internet Archive has had multi-day outages, e.g. October 2024). Fallback: use archive.today as a secondary capture target if Wayback is unavailable; not in scope for the first hook implementation.

- **Re-evaluation triggers** for this extension:
 - Upstream `me2resh/agent-decision-record` adds equivalent archive/source-tier fields → drop the local extension and re-vendor.
 - The 7-value SourceTier enum proves insufficient (e.g. a new category like `government-publication` or `vendor-RFC-draft`) → add value.
 - The deny-list grows past ~100 entries → reconsider whether a positive-allow-list of trusted domains would be cheaper to maintain.
 - Wayback capture fails systematically (>5% of attempts) → add archive.today fallback or evaluate moving to perma.cc.
 - A SOC2 audit returns "citation evidence insufficient" → upgrade `Archived:` to include content hash (SHA-256 of the snapshot body) per CycloneDX hash discipline.

- **Migration path** if superseded: revert the hook diff (R33–R37) + remove the `Archived:` + `SourceTier:` lines from all AgDRs (mechanical reverse of the backfill script). The deny-list file may remain as a historical record without enforcement.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-14
**Archived:** N/A
**SourceTier:** N/A
**Alignment:** N/A

**Justification:** Meta/policy AgDR creating its own local citation-quality discipline. The sourced research (Context section) confirmed that no dev-friendly transverse standard exists for "citation source quality at AgDR scale" — the closest formal templates (Bluebook + perma.cc, Wikipedia WP:CITE + WP:RSP, CSL/BibTeX, CycloneDX) are either compliance-heavy and paid (Bluebook), encyclopedia-scoped with too many sub-fields (WP:CITE), academic and overkill (CSL/BibTeX), or wrong-scope (CycloneDX for software artefacts). This AgDR therefore *establishes* the local discipline that subsequent AgDRs will follow (`Archived:` Wayback + `SourceTier:` enum + deny-list), borrowing vocabulary (`archive-url`, source-reliability tiering) from Wikipedia and using the Internet Archive Save Page Now API as the boring archiving primitive — exactly the same "vocabulary borrowed from named standards, minimum format invented because no off-the-shelf standard fits at this granularity" posture as [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md) §"Baseline & Deviations".

## Artifacts

- This AgDR
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — conformance hook (to be extended with R33–R37)
- [docs/agdr/agdr-template.md](agdr-template.md) — full template (to be updated with the new sub-fields)
- [fragments/citation-quality/ai-farm-denylist.txt](../../fragments/citation-quality/ai-farm-denylist.txt) — initial deny-list (to be created)
- Predecessor extensions: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md)
- Wikipedia Citing sources policy (`archive-url` + `archive-date` requirement for external links): <https://en.wikipedia.org/wiki/Wikipedia:Citing_sources>
- Wikipedia Reliable Sources Perennial list (source-tier classification model borrowed for the `SourceTier:` enum): <https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources/Perennial_sources>
- Wikipedia InternetArchiveBot (IABot — production-scale automated archiving of all external Wikipedia citations to web.archive.org): <https://en.wikipedia.org/wiki/User:InternetArchiveBot>
- Internet Archive Save Page Now (the free archiving API used as the `Archived:` capture backend): <https://web.archive.org/save/>
- Bluebook + perma.cc (legal citation archive standard; Harvard Law Review mandate since 2013 — referenced as overkill option): <https://perma.cc>
- CSL / Citation Style Language specification (academic citation standard; referenced as heavy alternative): <https://citationstyles.org>
- CycloneDX `purl` + `hashes[]` (SBOM provenance standard; referenced as wrong-scope alternative): <https://cyclonedx.org>
- Memory reference: [feedback_no_heuristic_verification](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_no_heuristic_verification.md) — motivates the human-maintained deny-list over auto-detect-AI-farm
- Memory reference: [feedback_agdr_build_phase_rewrite_over](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_agdr_build_phase_rewrite_over.md) — motivates the rewrite-over bulk backfill pattern
- Memory reference: [feedback_verify_subagent_findings](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_verify_subagent_findings.md) — the 14% AI-farm rate + 1 hallucinated URL were caught via exactly the discipline this AgDR encodes
