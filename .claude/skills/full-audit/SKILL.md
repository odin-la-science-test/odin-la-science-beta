---
name: full-audit
description: Exhaustive line-by-line audit of every file in the project against the paved-road AgDR corpus + Tier-1 external standards + Tier-2 tooling. Use when verifying conformance across the whole codebase, or when /autofix needs the static audit phase. Long-running, parallelised, fresh-context subagents.
---

# full-audit — Exhaustive project audit against paved-road + Tier 1-4

Exhaustive line-by-line audit: every file in the project read in full and verified against every applicable source. Static analysis only — runtime verification belongs to `/api-test` and `/browser-test`.

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=static code, discovery=AgDR corpus + every file, oracle=rule conformance (coverage as the effectiveness measure), **adversarial-triage gate before sink** (Step 4b, AgDR-0222 — the finding is an LLM judgment), sink → ledger (N, AgDR-0228) + paved-road-issue-from-finding.

## Project parameters (substituted at scaffold time)

```
REPOS  : apps/api apps/web          (space-separated list of repo paths to audit)
ORG    : ols
PROJECT_DOCS :    (path to project architecture docs root, e.g. C4 diagrams per AgDR-0147)
```

## Step 1 — Build the verification grid (BEFORE opening any project file)

The grid is the union of four tiers. Build it once at the start; cite an explicit source on every finding.

### Tier 1 — External standards (per AgDR Baseline & Deviations sections)

Each paved-road AgDR with `boring_choice: boring` declares its Baseline (industry standard, RFC, OWASP rule, WCAG criterion, etc.). The full set of Tier-1 criteria is the union of these baselines across the corpus.

Enumerate sources:

```bash
grep -h '^\*\*Baseline:\*\*' docs/agdr/AgDR-*.md | sort -u
```

Always-applicable subset:

- **[OWASP ASVS L2](https://owasp.org/www-project-application-security-verification-standard/)** (per AgDR-0131) — security baseline
- **[WCAG 2.2 AA](https://www.w3.org/WAI/standards-guidelines/wcag/)** (per AgDR-0141) — accessibility baseline
- **[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) Problem Details** (per AgDR-0079) — error format
- **[Twelve-Factor App](https://12factor.net/)** (per AgDR-0152) — deployment philosophy
- **GDPR** (per AgDR-0133) — data lifecycle

### Tier 2 — Tooling outputs (linters / scanners / quality gates)

Run each Tier-2 tool defined by the paved road and consume its output as part of the audit grid:

- **ESLint** + `eslint-plugin-sonarjs` (AgDR-0025, 0083) — static analysis
- **TypeScript strict** (AgDR-0008) — type errors
- **Semgrep CE** (AgDR-0138) — SAST
- **Trivy** (AgDR-0140) — container vulnerabilities
- **TruffleHog v3** (AgDR-0139) — secret deep scan
- **Schemathesis / Nuclei / ZAP baseline** (AgDR-0120) — DAST
- **hadolint / actionlint / zizmor** (AgDR-0028) — config linting
- **Knip** (AgDR-0032) — dead code / unused deps
- **jscpd** (AgDR-0029) — copy-paste detection
- **markdownlint-cli2 + cspell** (AgDR-0033) — docs quality
- **size-limit** (AgDR-0030) — bundle budget
- **dependency-cruiser / eslint-plugin-boundaries** (AgDR-0023) — dependency boundaries
- **SonarQube quality gate** (AgDR-0027) — composite

### Tier 3 — Project conventions

Read `/CONVENTIONS.md` (or project equivalent) if present. Every rule extracted is an auditable item.

### Tier 4 — Architecture constraints

Read every architecture document under `` (C4 diagrams per [AgDR-0147](../../../docs/agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md), modules.md, etc.). Every constraint stated is an auditable item.

### Inventory emitted before any audit

```
GRID BUILT:
  Tier 1 standards : N criteria (sources cited above)
  Tier 2 tools     : N outputs (run + parsed)
  Tier 3 rules     : N from CONVENTIONS.md
  Tier 4 constraints: N from architecture docs
  AgDR corpus      : N decisions in docs/agdr/ (paved-road baseline)
```

## Step 2 — Enumerate every file

For each repo in `apps/api apps/web`, enumerate tracked files:

```bash
for r in apps/api apps/web; do git -C "$r" ls-files; done \
  | grep -v node_modules \
  | grep -v '\.git/' \
  | sort
```

Exclusions: `node_modules/`, `.git/`, binary files (images, fonts, archives). **No filter by extension or pattern** — every other file is in scope.

Group files by directory (one significant depth level) — each group becomes one parallel worker.

```
DIRECTORIES ENUMERATED:
  <repo>: src/auth/, src/users/, src/messages/, prisma/, … → K workers
  Total : K workers
```

## Step 3 — Parallel exhaustive read (per directory)

Spawn one Task with `subagent_type: explore` per directory — this matches **[AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1 (research/audit-parallelisable, fresh context window)**. Each worker MUST run in fresh context — do not pass the orchestrator's accumulated context.

If the project has defined a custom subagent with `pattern: research-parallel`, prefer it over `explore`.

Worker prompt template:

```
Audit exhaustively — directory <PATH> — repo <NAME>.
You did NOT participate in building this code. Fresh context. Be critical.

Verification grid (read this BEFORE opening any file):
  Tier 1 standards : <Tier-1 subset applicable to this directory>
  Tier 2 tool output: <relevant tool output excerpts>
  Tier 3 rules     : <CONVENTIONS.md rules>
  Tier 4 constraints: <architecture constraints>
  AgDR corpus      : <relevant paved-road AgDRs>

Files to audit (read each in full, line by line):
  <full file list>

For every file:
  - Read in full (no grep, no summary — line by line)
  - Identify every gap against the grid
  - Emit one finding per gap (standard format below)
  - Cite the explicit source per finding

Finding format:
**[LABEL] Short title**
- Severity : CRITIQUE | MAJEUR | MINEUR | INFO
- File     : path/to/file.ts:42
- Source   : AgDR-<id> | OWASP ASVS X.Y.Z | WCAG 2.2 SC X.X.X | CONVENTIONS.md §X
- Problem  : precise description
- Fix      : immediately applicable action
```

## Step 4 — Consolidate

1. Collect findings from all workers.
2. Deduplicate (same `file:line` reported by multiple workers).
3. Sort by severity: CRITIQUE > MAJEUR > MINEUR > INFO.

### Severity-to-issue mapping

- **CRITIQUE** → individual GitHub issue, blocks release
- **MAJEUR** → individual GitHub issue, sprint candidate
- **MINEUR** → batched into one issue "MINEUR batch [date]"
- **INFO** → report only, no issue

## Step 4b — Adversarial triage before the sink (false-positive gate, [AgDR-0222](../../../docs/agdr/AgDR-0222-fault-discovery-methodology-for-verification-skills.md))

`full-audit`'s per-item oracle is an **LLM judgment against a rule** — there is no deterministic detector and no metamorphic relation, so the judgment _is_ the finding. Per **AgDR-0222** that makes a pre-sink triage **mandatory, not optional**: every CRITIQUE / MAJEUR / MINEUR candidate MUST survive an independent adversarial refutation before it becomes an issue (the nearest substitute for the missing oracle; this generalises `pentest`'s axis-D 3-vote triage to the static surface).

Spawn **fresh-context refuters** (Task, `subagent_type: explore`, no orchestrator context — or the `research-parallel` subagent if defined), batched per file/area, each instructed to **disprove** its findings, not agree:

- open the cited file at the cited line and read the **real** code;
- check the cited source (AgDR id / OWASP ASVS / WCAG SC / CONVENTIONS §) **actually says what the finding claims**;
- hunt for why the finding is wrong: the guard exists elsewhere, the line moved, it is already handled, a governing AgDR **accepts** the tradeoff (AgDR-0182 cross-check), or the claim misreads the code.

Verdict per finding → **CONFIRMED** (refutation failed; real — set a corrected severity if mis-graded) · **FALSE_POSITIVE** (wrong / non-actionable / cited source unsupportive → drop, log the reason) · **UNCERTAIN** (undecidable from static reading; needs runtime/DB → file flagged, or hold). Default to skepticism: if the claimed evidence is not actually in the code read, that is FALSE_POSITIVE, not CONFIRMED. Carry the triage tally (confirmed / false-positive / uncertain) into the Step 6 report.

## Step 5 — Issue creation (delegated)

For each **CONFIRMED** CRITIQUE, each CONFIRMED MAJEUR, and the CONFIRMED-MINEUR batch (Step 4b — FALSE_POSITIVE dropped, UNCERTAIN filed flagged), build a finding object and invoke the **[paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md)** skill.

Finding object per issue:

```
title       : [AUDIT-FINDING] <severity> — <short title>
severity    : critique | majeur | mineur
repo        : ols/<owner-repo-of-the-file>
labels      : [audit, bug | enhancement, <severity>]
critical_path: true if file under auth/**, guards/**, infrastructure/**, .env*, or docker-compose*.yml
body        : | per-finding markdown (file:line, cited source, problem, fix)
```

## Step 6 — Final report

```
REPOS AUDITED       : <list>
DIRECTORIES AUDITED : K  (exhaustive — 0 directory skipped, 0 file skipped)
GRID APPLIED:
  Tier 1: <standards listed>
  Tier 2: <tools run>
  Tier 3: <CONVENTIONS.md — N rules>
  Tier 4: <architecture docs — N constraints>
  AgDR corpus: N applicable decisions
FINDINGS: N CRITIQUE, N MAJEUR, N MINEUR, N INFO
TRIAGE (Step 4b): N confirmed, N false-positive (dropped + reason), N uncertain (filed flagged)
ISSUES CREATED: N (confirmed only, via paved-road-issue-from-finding)
GLOBAL STATUS: OK / KO
```

## References

- Static-analysis baseline : [AgDR-0027](../../../docs/agdr/AgDR-0027-eslint-plugin-sonarjs-adopted-sonarqube-and-paid-quality-saas-rejected.md), [AgDR-0025](../../../docs/agdr/AgDR-0025-eslint-as-the-linter.md), [AgDR-0008](../../../docs/agdr/AgDR-0008-typescript-strict-as-the-language.md)
- Security baseline : [AgDR-0131](../../../docs/agdr/AgDR-0131-application-security-baseline-owasp-asvs-l2.md), [AgDR-0138](../../../docs/agdr/AgDR-0138-semgrep-ce-as-sast-tool.md), [AgDR-0139](../../../docs/agdr/AgDR-0139-trufflehog-v3-as-ci-secret-deep-scan.md), [AgDR-0120](../../../docs/agdr/AgDR-0120-dast-runtime-validation-schemathesis-nuclei-zap-baseline.md)
- A11y baseline : [AgDR-0141](../../../docs/agdr/AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md)
- Privacy baseline : [AgDR-0133](../../../docs/agdr/AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md)
- Architecture docs : [AgDR-0147](../../../docs/agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)
- Parallelism : [AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1
