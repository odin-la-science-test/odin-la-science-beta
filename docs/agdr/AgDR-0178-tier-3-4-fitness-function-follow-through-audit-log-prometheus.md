---
id: AgDR-0178
timestamp: 2026-05-15T11:00:00Z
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

# Tier 3+4 fitness function follow-through — audit log + Prometheus last-execution metric + R45

> In the context of Tier 3+4 fitness functions classified as non-mechanical, facing silent drift surfacing only at SOC2 audit, I decided to add per-Tier-4 audit-log files + Prometheus staleness metric + P3 alert + Tier-3 PR-checklist aggregation, to achieve mechanical drift detection and audit-grade evidence, accepting honor-system logs and heuristic substance detection.

## Context

- **Scope relative to AgDR-0156**: [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) defines the 4-tier taxonomy. This AgDR specifies the mechanical follow-through mechanism for Tier 3 (PR-checklist aggregation) and Tier 4 (per-runbook audit-log file + Prometheus staleness metric + P3 alert + R45 hook rule). Discoverable under a title naming "audit log" / "follow-through" rather than buried under the parent fitness-functions AgDR.
- **Tier 3 (PR-review checklist) failure mode**: reviewers tick checkbox items without reading the AgDR they aggregate from. Without a substance check, the discipline degrades to ritualism within months. Industry literature on PR review (Google Engineering Practices, Microsoft Code Review playbook) explicitly calls out this drift.
- **Tier 4 (process-only runbook) failure mode**: an annual DR drill or quarterly key-rotation runbook gets forgotten. No CI catches it. No human notices unless they specifically look. SOC2 auditors specifically ask for "evidence of execution" (typically a signed log with dates), and "we have a runbook" is not sufficient evidence — they want the trace.
- **Why a separate file per runbook + Prometheus metric**: the audit log file is a git-tracked, signed-commit-attested artefact (boring storage); the Prometheus metric is the staleness-detection mechanism (boring observability). Two boring primitives composed gives mechanical follow-through detection without any new tooling category.
- **Why `4 months` as P3 default**: chosen to fit between "monthly cadence" (P3 fires after one missed cycle) and "quarterly cadence" (P3 fires before the second-missed cycle, giving the team a window). Specific runbooks override (e.g. annual DR drill = 12 months).
- **Why R45 BLOCKING on file existence (not contents)**: a new Tier-4 runbook has never been executed at creation time — its audit log MUST be empty. BLOCKing on empty contents would make Tier-4 runbooks impossible to create. The file's *presence* is the structural anchor; the P3 alert checks the *contents*.
- **No vendor / off-the-shelf standard exists** at AgDR-scale for "audit log per runbook + staleness alert + commit-time presence check". NIST SP 800-53 CA-7 ContinuousAssessment + CP-4 ContingencyPlanTesting are close conceptually but are gov-compliance vocabulary; ISO 27001 §A.18 audit logs are infrastructure-scoped not discipline-scoped; OWASP ASVS does not cover process runbooks. Synthesis is therefore forced; vocabulary is paved-road-specific.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before deciding to synthesise:

- **NIST SP 800-53 r5 CA-7 ContinuousAssessment** — closest conceptual match for "ongoing evidence of control execution" but gov-compliance vocabulary, presumes a control catalog and assessment programme. Wrong scope for AgDR-scale paved-road discipline tracking.
- **NIST SP 800-53 r5 CP-4 ContingencyPlanTesting** — closest match for the DR-drill-runbook case specifically, but again gov-compliance framing, presumes contingency-plan documents not Tier-4 runbook files.
- **ISO 27001 §A.18.1 audit-log requirements** (<https://www.iso.org/standard/27001>) — infrastructure-scoped (system audit logs), not discipline-scoped (did-we-run-this-runbook).
- **OWASP ASVS** (<https://owasp.org/www-project-application-security-verification-standard/>) — application-security verification, no process-runbook execution-trace pattern.
- **Sigstore / in-toto attestations** (<https://in-toto.io/>) — supply-chain attestation framework; could *technically* attest a runbook execution but heavyweight (provenance JSON with multiple signatures) — wrong granularity for a one-line-per-execution log.
- **OpenSSF Scorecard** (<https://github.com/ossf/scorecard>) — repository-hygiene scorecard, not process-runbook execution-trace.
- **Prometheus blackbox exporter "synthetic monitoring"** — similar pattern (a probe periodically checks a thing, the metric tracks the timestamp) but designed for endpoint health, not for human-process execution. The pattern *transfers* (last-success timestamp + staleness alert) — that's exactly the vocabulary borrowed here.

Verdict: no transverse standard exists for "audit log per Tier-4 runbook + Prometheus staleness metric + commit-time file-presence check". Synthesis forced; vocabulary borrowed from Prometheus blackbox-exporter synthetic-monitoring pattern (last-success timestamp) and from generic signed-commit attestation discipline (per [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Audit-log file per runbook + Prometheus metric + R45 + PR template aggregation (chosen)** | Two boring primitives composed (git-tracked log + Prometheus); no new tooling category; mechanical staleness detection; SOC2-audit-grade evidence; reversible | Audit log is on the honor system; PR-Agent message-substance is heuristic; one log file per runbook (some duplication of infrastructure) |
| Single global `runbooks-audit.log` | One file to maintain | Loses per-runbook staleness granularity; cannot have per-runbook P3 thresholds; merge conflicts |
| Embed audit log in the runbook .md file itself | Co-located | Mixes prose with growing append-only log; bad ergonomics for both reading the runbook and parsing the log |
| External SaaS execution tracker (e.g. PagerDuty runbook log, Datadog incident log) | Off-the-shelf | Vendor lock-in; cost; not boring for the paved-road posture |
| GitHub Actions cron that runs a "did you execute X this month?" survey | Automated reminder | Doesn't actually verify execution; just asks; degrades to ritualism faster than the Prometheus + audit-log approach |
| No mechanism — trust humans to remember | Zero infrastructure | The exact failure mode this AgDR closes |

## Decision

Chosen: **audit-log file per Tier-4 runbook + Prometheus `runbook_last_execution_timestamp{runbook=<name>}` metric + P3 stale-alert (4-month default) + R45 BLOCKING on file existence + PR template aggregation + branch protection on Tier-3 checkboxes + PR-Agent WARN on Tier-3 message-substance**, because (1) **the mechanism composes two boring primitives** (git-tracked log file + Prometheus metric) — no new tooling category, both already adopted by the paved-road via [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) and [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md); (2) **per-runbook granularity matters** — DR drill is annual, key rotation is quarterly, monthly disciplines exist — a global log file cannot express per-runbook P3 thresholds; (3) **R45 BLOCKs file existence not contents** — a new Tier-4 runbook MUST start with empty audit log, so BLOCKing emptiness would make creation impossible; the P3 alert is the substance gate; (4) **SOC2 evidence**: signed-commit-attested per-execution log lines are exactly what CC7.x auditors expect; (5) **Tier 3 follow-through is layered**: branch protection BLOCKs ungated mechanical compliance (boxes ticked), PR-Agent WARN flags substance gaps (boxes ticked without addressing the AgDR-specific item); (6) **trade-offs accepted**: audit log is on honor system, PR-Agent substance detection is heuristic, one log file per runbook. 0 McKinley innovation tokens spent (all primitives boring).

## Consequences

- **New directory** `fragments/runbooks/audit-log/` — empty files committed for each existing Tier-4 runbook in the corpus at this AgDR's execution time. Naming: `<runbook-basename>.log` matching the existing `fragments/runbooks/<basename>.md`.

- **Audit log file format** — one line per execution:
 ```
 YYYY-MM-DD by @<user> - <one-line summary, ≤120 chars>
 ```
 Commit message: `runbook-exec: <runbook-name> <YYYY-MM-DD>`. Commit MUST be SSH-signed per [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md).

- **Hook updates** in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — **shipped** alongside R33-R44:
 - **R45 (BLOCKING) — Tier-4 runbook audit-log file presence**: for every AgDR with `verification_runbook: fragments/runbooks/<basename>.md` set, the file `fragments/runbooks/audit-log/<basename>.log` MUST exist (may be empty — the empty file is the structural anchor). BLOCK on absence at commit time. Empty file is intentionally allowed; the staleness gate is the Prometheus + alert layer, not R45.

- **Prometheus metric** `runbook_last_execution_timestamp{runbook="<name>"}` — emitted by a small adapter script (~30 lines bash or Python) that walks `fragments/runbooks/audit-log/*.log`, parses the most recent date in each, exposes via node_exporter textfile collector (per [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md)). Refreshed daily via cron.

- **Grafana dashboard** `runbook-coverage.json` — extension to the fitness-coverage dashboard (per [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)). Shows, per runbook, last-execution date + days-since-last + threshold-window. Color codes: green < 50% of threshold, amber 50-100%, red > 100% (P3 firing).

- **Alertmanager rule** (per [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)):
 ```yaml
 - alert: RunbookStaleExecution
   expr: time() - runbook_last_execution_timestamp > {{ threshold_seconds }}
   labels: { priority: P3 }
   annotations:
    summary: "Runbook {{ $labels.runbook }} not executed in > 4 months"
 ```
 Per-runbook threshold override via labels in the textfile-collector output (e.g. `runbook_last_execution_threshold_seconds{runbook="dr-drill"} = 31536000` for 12-month annual).

- **Tier 3 (PR checklist) layer** — aggregation mechanism in [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) PR template:
 - PR creation hook walks the diff, identifies which AgDR files (or files referenced by `verification_checklist:` paths in any AgDR) are touched, auto-injects the checklist items into the PR body
 - Branch protection (per [AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md)) treats unchecked `[ ]` as merge-blocking
 - PR-Agent OSS (per [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)) WARN-tier check: scan PR comments for substance addressing each ticked Tier-3 item; emit WARN if a `[x]` has no corresponding substantive comment. WARN-only per the [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) discipline.

- **Initial audit-log files to create at execution time** — one empty `.log` for every existing Tier-4 runbook in `fragments/runbooks/`. Inventory at this AgDR's execution time:
 - `ai-agent-grounding.log` (new, from [AgDR-0182](AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md))
 - `backup-disaster-recovery-runbook-nist-sp-800-34-aws-well-architected.log`
 - `db-seeding-prisma-faker-fishery-stack.log`
 - `deployment-promotion-strategy.log`
 - `devcontainer-and-mise-as-reproducible-dev-environment.log`
 - `long-running-agent-session-continuity.log`
 - `opencode-as-primary-ai-coding-agent.log`
 - `opencode-serve-remote-piloting.log`
 - `semver-adoption.log`
 - `storybook-v9-as-ui-component-catalog.log`
 - `sub-agent-pattern-fit.log`
 - `trunk-based-mainline-as-branching-strategy.log`
 - `trusted-sources-for-llm-evaluation.log`
 - `turborepo-as-monorepo-task-runner-with-ducktors-self-hosted-remote-cache.log`
 - `twelve-factor-app-as-deployment-philosophy-with-monorepo-carveout.log`
 (Files committed empty as structural anchors; first real line added when the runbook is first executed.)

- **Re-evaluation triggers**:
 - SOC2 audit returns "process execution evidence insufficient" → upgrade signed-commit attestation to in-toto / Sigstore signature
 - Runbook count grows beyond ~30 → re-evaluate single-aggregator-file vs per-runbook-file trade-off
 - Audit-log lines proven systematically fake (operator commits `did the thing` without doing it) → add a substance gate (e.g. require linking a Forgejo issue or Loki log evidence per execution)
 - PR-Agent message-substance heuristic produces high noise (> 30% FP) → drop the WARN, keep only branch-protection BLOCK

- **Migration path** if superseded: delete `fragments/runbooks/audit-log/`, drop R45 from the hook, remove the Prometheus adapter + Alertmanager rule. Tier 3 layer is independently removable (PR template + branch protection edits).

- **Limits acknowledged**:
 - **Audit log on honor system**: operator can fake a line. Signed-commit attestation raises accountability, does not verify work.
 - **R45 only checks file existence**: an audit log of `# never executed` passes R45. The staleness alert is the substance gate, not R45.
 - **PR-Agent substance detection is heuristic**: LLM judge of "did the comment address the AgDR-specific item?" produces false positives and false negatives. WARN-only.
 - **Threshold defaults are arbitrary**: 4-month default + per-runbook overrides require human judgment. Some runbooks (e.g. monthly cadence) need explicit threshold; default is a compromise.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-15
**Archived:** N/A
**SourceTier:** N/A
**Alignment:** N/A

**Justification:** Meta/policy AgDR creating its own local Tier-3+4 follow-through discipline. The sourced research (Context section + Standard search evidence section above) confirmed no transverse standard exists for "audit log per Tier-4 runbook + Prometheus staleness metric + commit-time file-presence check + Tier-3 PR-checklist aggregation". Vocabulary borrowed from Prometheus blackbox-exporter synthetic-monitoring pattern (last-success timestamp) and from generic signed-commit attestation discipline (per [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md)). Same posture as [AgDR-0005](AgDR-0005-baseline-alignment-and-deviations-extension.md), [AgDR-0176](AgDR-0176-citation-source-quality-extension.md), [AgDR-0177](AgDR-0177-synthesis-kind-extension.md) — vocabulary borrowed from named standards, format invented at minimum because no off-the-shelf standard fits at AgDR-scale.

## Artifacts

- This AgDR
- Parent AgDR: [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) — Architectural Fitness Functions framework + tier taxonomy
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — conformance hook (to be extended with R45)
- [fragments/runbooks/audit-log/](../../fragments/runbooks/audit-log/) — audit-log directory (to be created at execution time, one empty `.log` per existing Tier-4 runbook)
- Companion AgDRs: [AgDR-0017](AgDR-0017-ssh-commit-signing-as-canonical.md) (SSH commit signing — attestation primitive), [AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md) (branch protection — Tier-3 enforcement), [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (Prometheus — staleness metric), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana + Alertmanager — dashboard + P3 alert), [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) (PR review process — Tier-3 checklist aggregation), [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md) (PR-Agent OSS — Tier-3 message-substance WARN)
- [Prometheus blackbox exporter — synthetic monitoring pattern](https://github.com/prometheus/blackbox_exporter) — vocabulary borrowed (last-success timestamp + staleness alert)
- NIST SP 800-53 r5 (CA-7 ContinuousAssessment + CP-4 ContingencyPlanTesting) — referenced as too-gov-heavy alternative
- [ISO 27001 §A.18.1 audit-log requirements](https://www.iso.org/standard/27001) — referenced as wrong-scope alternative (infrastructure logs, not discipline-execution logs)
- [in-toto attestations](https://in-toto.io/) — referenced as too-heavyweight alternative for one-line-per-execution log
- [OpenSSF Scorecard](https://github.com/ossf/scorecard) — referenced as wrong-scope alternative (repository-hygiene scorecard, not process-runbook execution-trace)
- Memory references: [feedback_methodology_agdr_for_fast_changing_landscapes](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_methodology_agdr_for_fast_changing_landscapes.md), [feedback_agdr_build_phase_rewrite_over](C:/Users/Gabriel/.claude/projects/c--Users-Gabriel-temp/memory/feedback_agdr_build_phase_rewrite_over.md)
