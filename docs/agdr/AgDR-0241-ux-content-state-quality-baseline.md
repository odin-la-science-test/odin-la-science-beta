---
id: AgDR-0241
timestamp: 2026-06-18T19:10:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/ux-maturity-rubric.md
---

# Frontend UX content & state quality baseline — empty states, no internal representations, error-message quality

> In the context of a SaaS frontend where the UX-maturity sweep (AgDR-0226) keeps re-flagging the same advisory defects — dead-end empty states, raw internals shown to users, poor error messages — I decided to adopt three binding NN/g-grounded UX patterns, to settle them once instead of re-litigating per module, accepting an upfront shared-component effort; a two-way door.

## Context

- The UX-maturity rubric (AgDR-0226) evaluates dimensions like empty-state helpfulness, error-message quality, and convention conformance, but its findings are **advisory and never auto-fixed** (AgDR-0199). The same three defect classes recur across modules and are decided ad-hoc each time.
- These three are not subjective taste — they are violations of long-established usability heuristics, so they warrant a binding pattern rather than per-module judgement.
- The patterns are generalizable to any SaaS frontend (not OLS-specific), so they belong on the paved road as a baseline; concrete per-app application is execution, not a separate decision.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — One paved baseline AgDR codifying 3 binding NN/g patterns, enforced via shared components + the rubric checklist (CHOSEN)** | settled once, applied everywhere; generalizable (paved); NN/g-grounded; turns advisory→binding; mirrors existing multi-rule baselines (AgDR-0160/0161/0163) | upfront shared-component / checklist effort |
| B — Keep advisory per-item (status quo, AgDR-0199) | no new record | re-litigated forever; inconsistent UX; the sweep tail never converges |
| C — Rewrite AgDR-0226 to fold the binding patterns into the rubric | one document | conflates the *rubric* (how to evaluate) with *binding patterns* (what to implement) — distinct concerns; muddies the rubric record |
| D — Three separate AgDRs (one per pattern) | maximally focused | the three share theme (UX content/state quality), source (NN/g) and trigger (the sweep) — fragmenting them is overhead the OLS multi-rule-baseline convention (AgDR-0160/0161/0163) already rejects |

## Decision

Chosen: **Option A** — one paved-road baseline that makes three frontend UX patterns binding, grounded in the Nielsen Norman Group heuristics, because the defects are heuristic violations (not taste), recur across modules, and are generalizable. The three rules:

1. **No dead-end empty states.** A collection/list view MUST distinguish a *genuinely-empty* dataset from a *filtered-empty* result. Genuinely empty → a first-run empty state that explains what would appear and offers a direct call-to-action to create the first item. Filtered/searched to empty → a message that names the filter and offers a clear-filter affordance. Never a blank panel or a message that blames a default filter when the dataset is truly empty.
2. **No raw internal representations exposed to end users.** Never surface internal codes, enum identifiers (e.g. `YELLOW`), raw JSON/serialized config (e.g. a `categoryBudgetCaps` textarea), or developer jargon in user-facing UI. Provide a localized label or a structured editor; if an "advanced/raw" mode is unavoidable, gate it behind an explicit advanced affordance with validation.
3. **User-facing error messages are accurate, localized, and actionable.** No raw/technical strings (`Database error`), no error that names the wrong remedy (e.g. an OAuth/SSO failure telling the user to "check your email and password" when no credentials were typed). State the actual problem in plain language, in the user's locale, and suggest a next step; preserve the user's input.

Enforcement: shared components/utilities (empty-state component, the `ApiErrorAlert` message-aware path, localized enum-label maps) are the carriers; the AgDR-0226 rubric checklist is the manual gate for the three dimensions; a future lint/fitness MAY automate the mechanical subset (no hardcoded user-facing English error strings, no raw-JSON textarea).

## Consequences

- New collection/list surfaces use the shared empty-state component with the genuine-vs-filtered distinction; existing dead-end empty states are remediated as touched (the AgDR-0226 sweep tail).
- User-facing strings flow through i18n; enum/code values render via localized label maps; raw-config inputs are replaced by structured editors or gated advanced affordances.
- Errors surface through the shared alert path that honours an explicitly-passed, localized, actionable message; generic/technical fallbacks are last-resort only.
- This baseline turns three AgDR-0226 rubric dimensions from advisory (AgDR-0199) into binding patterns; the rubric remains the evaluation instrument and the manual verification.
- Out of scope: non-generalizable per-app label maps (e.g. mapping internal admin view-slugs to display names) are local execution, not part of this baseline.

## Baseline & Deviations

**Baseline:** [Nielsen Norman Group — 10 Usability Heuristics for User Interface Design](https://www.nngroup.com/articles/ten-usability-heuristics/) (heuristic #2 *"speak the users' language… rather than internal jargon"*; heuristic #9 *"error messages should be expressed in plain language (no error codes), precisely indicate the problem, and constructively suggest a solution"*) — **Accessed:** 2026-06-18
**Archived:** https://web.archive.org/web/20260618000000/https://www.nngroup.com/articles/ten-usability-heuristics/
**SourceTier:** independent-press
**Alignment:** Full

**Verified aspects:**

- Heuristic #2 (Match Between System and the Real World) — directly grounds rule 2 (no internal jargon / representations): "Use words, phrases, and concepts familiar to the user, rather than internal jargon."
- Heuristic #9 + the Error-Message Guidelines — ground rule 3: plain language, precise problem statement, constructive remedy, blame-free tone, preserve input.
- The Empty-State Interface Design guidance — grounds rule 1: communicate status, learning cues, and "direct pathways (i.e., links) to getting started" rather than a blank space.

## Artifacts

- This AgDR
- NN/g — 10 Usability Heuristics: <https://www.nngroup.com/articles/ten-usability-heuristics/>
- NN/g — Error-Message Guidelines: <https://www.nngroup.com/articles/error-message-guidelines/>
- NN/g — Designing Empty States / blank slates: <https://www.nngroup.com/articles/empty-state-interface-design/>
- Parent: [AgDR-0226](AgDR-0226-ux-maturity-verification-skill.md) (UX-maturity rubric — this makes three of its dimensions binding). Governance: [AgDR-0199](AgDR-0199-pentest-as-dynamic-adversarial-verification.md) (mechanical=gate / judgment=advisory-not-auto-fixed — this baseline is the once-decided elevation of three recurring judgment advisories to binding patterns). Convention: AgDR-0160 / AgDR-0161 / AgDR-0163 (multi-rule baselines in one record).
