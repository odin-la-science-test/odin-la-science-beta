---
id: AgDR-0155
timestamp: 2026-05-08T17:30:00Z
agent: claude-code
model: claude-opus-4-7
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
    checklist: fragments/checklists/pull-request-review-process-google-eng-microsoft-playbook.md
---

# Pull-request review process — Google Engineering Practices + Microsoft Engineering Playbook (umbrella)

> In the context of a paved-road needing a PR review process for AI-authored code, where Google Engineering Practices + Microsoft Engineering Playbook codify review process, I decided Google + Microsoft as the PR review process baseline, to achieve industry-recognized review discipline, accepting reviewer-time overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Google Engineering Practices + Microsoft Playbook** | Decades-adopted; comprehensive; complementary; 0 tokens; GitHub-natural | Documentation discipline (template, CODEOWNERS) |
| Bespoke checklist | Custom fit | Re-invents Google's; team drift |
| Atlassian "How to code review" | Concise | Less prescriptive than Google |
| Phabricator/Differential | Battle-tested | Tool-specific (we use GitHub) |
| Gerrit workflow | Battle-tested | Tool-specific (we use GitHub) |
| GitLab MR conventions | GitHub-adjacent | Slightly different platform conventions |
| AI-only review (PR-Agent only) | Automated | AI is augmentation not replacement; lacks judgment |

## Decision

Adopt **Google Engineering Practices Code Review Developer Guide** as primary + **Microsoft Engineering Playbook** as complement, **because** Google's guide is the most-comprehensive public CL-focused process documentation (decades of internal refinement), Microsoft's complements with pair programming + design reviews, both are free + GitHub-natural + complementary; bespoke alternatives re-invent and lose shared vocabulary; tool-specific guides (Phabricator/Gerrit/GitLab) don't fit GitHub; AI-only review skips judgment. PR-Agent (AgDR-0175) explicitly positioned as AI augmentation that respects the same constructive-comment convention, not replacement. 0 tokens.

### 1. Author guide (PR opener)

- **Small PRs**: ≤200 LOC of behavioral change unless mechanical (rename, generated code, schema migration)
- **PR title**: Conventional Commits (per AgDR-0014) — `feat(scope): summary`, `fix(scope): summary`, `refactor(scope): Fowler-vocabulary` (per AgDR-0154)
- **PR description**: `.github/PULL_REQUEST_TEMPLATE.md`:

```markdown
## What
1-3 sentence scope of the change.

## Why
Motivation. Link to issue / customer report / spec if applicable.

## How
High-level approach (only if non-obvious from diff).

## Test plan
- [ ] CI passes
- [ ] Manually verified <flow>
- [ ] axe-core a11y check (per AgDR-0141)
- [ ] Tested with <data class>
```

- **Single concern per PR**: 1 PR = 1 decision/feature/bug; no kitchen-sink PRs
- **Self-review before requesting**: author reads diff first to catch obvious issues

### 2. Reviewer guide

**Checklist (per Google Eng Practices)**:

- [ ] **Design** — right architectural fit per AgDR-0067 (backend) / AgDR-0046 (frontend scenes)?
- [ ] **Functionality** — does it work? Tests verify?
- [ ] **Complexity** — over-engineered? Sandi Metz violated without escape-hatch comment? (per AgDR-0154)
- [ ] **Tests** — cover the change per AgDR-0111 testing strategy?
- [ ] **Naming** — clear per AgDR-0154 Clean Code naming?
- [ ] **Comments** — useful, not redundant; explain *why* not *what*
- [ ] **Style** — Prettier-conform (mechanical, per AgDR-0026) — usually no comment needed
- [ ] **Consistency** — matches codebase patterns? Reuses existing utilities (DRY per AgDR-0154)?
- [ ] **Documentation** — README / runbook / comments updated?
- [ ] **Every line** — read literally every changed line (Google requirement)
- [ ] **Context** — broader implications (security per AgDR-0131, GDPR per AgDR-0133, observability per AgDR-0122)?

**SLA**: respond within **1 business day**; if unable, request another reviewer.

### 3. Comment style

```
# ✓ Constructive
nit: consider extracting this into formatPrice if it appears once more (Rule of Three)
suggestion: this could use Replace Conditional with Polymorphism (AgDR-0154 / Fowler) — what do you think?
question: does this handle the empty array case?
blocking: this leaks passwordHash to the response — must remove (AgDR-0067 DTO mapping pattern)

# ❌ Avoid
"This is wrong, do X."
"You should know this."
"Why didn't you write tests?"
```

- `nit:` prefix = author may ignore
- `suggestion:` / `question:` = invite discussion
- `blocking:` = must be addressed before merge — justify with concrete reason

### 4. Pushback escalation

- Author + reviewer disagree → max **2 round-trips** of discussion
- After 2 round-trips without consensus → escalate to a third reviewer or tech lead
- Resolved by majority/lead, NOT by reviewer-always-wins or author-always-wins

### 5. CODEOWNERS auto-assignment

```
#.github/CODEOWNERS
apps/api/ @org/backend-team
apps/web/ @org/frontend-team
deploy/ @org/ops-team
docs/agdr/ @org/architects
.github/ @org/ops-team
```

GitHub auto-requests review from path-matching team.

### 6. Branch protection (extends AgDR-0012)

- Require ≥1 approving review
- Require status checks (CI green per AgDR-0107)
- Require conversations resolved
- No direct pushes to `main`
- Squash merge default per AgDR-0016

### 7. PR-Agent AI augmentation (extends AgDR-0175)

- PR-Agent runs in CI on every PR (warn-only)
- Surfaces candidate issues for human review (complexity, possible duplication per AgDR-0154 DRY/Rule of Three, security smells per AgDR-0131)
- AI comments respect same constructive-style convention (`nit:`/`suggestion:`/`question:` prefixes)
- Does NOT block merge — humans validate

### 8. DORA Lead Time tracking (cross-ref AgDR-0130)

- GitHub PR open → merge time tracked as DORA Lead Time component
- 1-business-day SLA breach surfaces in Grafana dashboard (per AgDR-0124)

### 9. Trip wires

- **CODEOWNERS density**: if too many ownership boundaries cause review bottleneck, simplify
- **AI-blocking review** (vs warn-only): trip wire if PR-Agent confidence threshold can be raised; not v1 default
- **Required-reviewer count > 1**: trip wire for high-stakes paths (auth, payment) — adjust per CODEOWNERS path
- **Auto-merge on green CI**: trip wire when team confidence justifies; not v1 default
- **Pair programming + ship-it review** (Microsoft Playbook pattern): trip wire when paired authoring justifies less rigorous downstream review

## Consequences

### Cost

Google Eng Practices + Microsoft Playbook = **€0** (free public). Documentation effort (PR template + CODEOWNERS) = one-time.

### Anti-patterns explicitly forbidden

- Bespoke checklist re-inventing Google's
- "Reviewer can skip tests" — every line includes tests
- Style comments when Prettier already covers (mechanical layer)
- Blocking comments without concrete reason
- Author capitulating when they have a good reason (or vice versa)
- PR > 500 LOC of behavioral change without justification
- PR description without What/Why/Test-plan
- Approval without reading every line
- AI-only review (no human judgment layer)
- Skipping CODEOWNERS (assigning at random)

### Token budget

McKinley innovation tokens spent: **0**. Google Eng Practices + Microsoft Engineering Playbook are industry-standard.

## Baseline & Deviations

**Baseline:** [Google Engineering Practices — Code Review Developer Guide](https://google.github.io/eng-practices/review/) + [Microsoft Engineering Playbook — Code reviews](https://microsoft.github.io/code-with-engineering-playbook/code-reviews/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512231110/https://google.github.io/eng-practices/review/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Review SLA | Google: "reviewers should respond within 1 business day" | 1 business day SLA (matches baseline); enforced informally; tracked via GitHub PR open-time as DORA Lead Time component (per AgDR-0130) | Adopted as-is; trended via DORA dashboard makes SLA breach visible |
| PR size limit | Google "Small CLs" recommends small reviewable chunks; no fixed LOC threshold | ≤200 LOC of behavioural change MANDATORY unless mechanical (rename, generated code, single-table migration); PR-Agent (AgDR-0175) auto-flags >500 LOC as warnings | Concrete threshold operationalises "small"; exemptions documented for legitimate large mechanical changes |
| PR description format | Google recommends "what + why" not "how"; no specific template | `.github/PULL_REQUEST_TEMPLATE.md` with `## What` / `## Why` / `## How` (if non-obvious) / `## Test plan` sections; Conventional Commits title (per AgDR-0014) | Concrete template enforces the discipline; `## How` only if non-obvious aligns with Google framing |
| Reviewer checklist | Google "What to look for in a code review" lists design / functionality / complexity / tests / naming / comments / style / consistency / documentation / every line / context | Same checklist adopted as judgment-guide (not checkbox form); cross-references AgDR-0067 (DDD), AgDR-0131 (security), AgDR-0133 (GDPR), AgDR-0154 (Sandi Metz / Rule of Three) | Aligned with baseline; cross-references to other AgDRs operationalise "context" for our specific corpus |
| Comment style | Google "How to write code review comments": phrase as question, explain why, use `nit:` for nitpicks | Same convention; `nit:` / `suggestion:` / `question:` / `blocking:` prefixes; AI agents (PR-Agent per AgDR-0175) MUST follow same convention | Adopts baseline + explicit AI-comment requirement to feel native to human reviewers |
| Pushback escalation | Google: author should not capitulate when right; reviewer should not insist when convinced | Max 2 round-trips of discussion; after which escalate to third reviewer or tech lead | Concrete escalation threshold prevents infinite-loop debates; baseline framing kept (no "reviewer always wins" or vice versa) |
| Branch protection + CODEOWNERS | Baseline mentions org governance; specific mechanism platform-dependent | `.github/CODEOWNERS` auto-assignment per path; branch protection requires ≥1 approving review + status checks (CI green) + conversations resolved; squash-merge default (per AgDR-0016) | Platform-specific operationalisation; ≥1 approval baseline matches Google "one LGTM" minimum |

## Artifacts

- `.github/PULL_REQUEST_TEMPLATE.md` — What/Why/How/Test-plan template
- `.github/CODEOWNERS` — path-based auto-assignment
- Branch protection rules (per AgDR-0018)
- DORA Lead Time dashboard (per AgDR-0130)
- AI augmentation: AgDR-0175 PR-Agent
- Cross-references: AgDR-0018 (branch protection), 0014 (Conventional Commits in title), 0175 (PR-Agent AI), 0067 (DTO mapping pattern + DDD tactical), 0046 (scenes pattern), 0141 (a11y checklist item), 0131 (security checklist), 0122 (observability), 0133 (GDPR), 0130 (DORA Lead Time), 0111 (testing strategy), 0154 (Clean Code principles + Fowler vocabulary)

External sources:

- [Google Engineering Practices — Code Review Developer Guide](https://google.github.io/eng-practices/review/)
- [Google — How to write code review comments](https://google.github.io/eng-practices/review/reviewer/comments.html)
- [Google — What to look for in a code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
- [Google — Small CLs](https://google.github.io/eng-practices/review/developer/small-cls.html)
- [Google — Handling reviewer comments / pushback](https://google.github.io/eng-practices/review/developer/handling-comments.html)
- [Microsoft Engineering Playbook — Code reviews](https://microsoft.github.io/code-with-engineering-playbook/code-reviews/)
- [Atlassian — How to do a code review (cross-reference)](https://www.atlassian.com/agile/software-development/code-reviews)
- [Chromium — Code reviews (Google-derivative)](https://chromium.googlesource.com/chromium/src/+/main/docs/code_reviews.md)
