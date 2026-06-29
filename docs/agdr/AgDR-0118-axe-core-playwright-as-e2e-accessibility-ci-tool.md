---
id: AgDR-0118
timestamp: 2026-05-09T16:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MPL-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/package.json
    sha256: a47bdc52ef74f63f1939a81cc7f21b9adbdff382c1af50446e767c40f6714988
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-axe-core-playwright-as-e2e-accessibility-ci-tool.sh
---

# `@axe-core/playwright` (Deque official) as the E2E accessibility CI tool — complementary to Storybook `addon-a11y` (story-level) and Lighthouse a11y (page-load broad gate)

> In the context of a Playwright E2E paved-road needing accessibility CI checks, where @axe-core/playwright is E2E a11y tool with WCAG rule coverage, I decided @axe-core/playwright as the E2E accessibility CI tool, to achieve CI-blocking WCAG violation detection, accepting axe-core's rule-set as the authority.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@axe-core/playwright`** (Deque official, MPL-2.0) | First-party Deque package; documented as official Playwright a11y path; chainable `AxeBuilder` API aligned with Playwright fixtures; axe-core 4.5+ WCAG 2.2 rules; ~10-day release cadence; 0 tokens | MPL-2.0 (file-level copyleft, harmless for devDep usage) |
| `axe-playwright` (community, MIT) | MIT permissive; same axe-core engine | ~8 months since last publish vs ~10 days for Deque official; legacy helper-style API; eclipsed for new projects |
| Pa11y / pa11y-ci (LGPL-3.0) | Resurgent maintenance (v9.0.0 / pa11y-ci 4.0.0 in 2025); standalone CLI on URL list | Puppeteer-based — cannot share Playwright session/auth/cookies; duplicates auth bootstrapping |
| Sa11y (Salesforce, BSD-3) | High-quality preset rule bundles; active | No first-class Playwright package — Jest/Vitest/WebdriverIO only |
| Lighthouse a11y category alone (kept complementary, NOT primary) | Already adopted via AgDR-0142 | ~57/96 axe rules; page-load oriented only; no flow/state coverage |
| WAVE API (WebAIM) | Mature reporting | Proprietary paid SaaS clash AgDR-0003 |
| Tenon.io | Reporting + audit | Proprietary paid SaaS clash AgDR-0003 |
| Deque axe DevTools Pro | ML / IGT rules beyond OSS axe-core | Proprietary paid SaaS clash AgDR-0003; OSS axe-core engine sufficient for paved road v1 |
| Storybook `addon-a11y` alone | Already adopted in AgDR-0116 | Story-level only — explicit scope gap on composed pages |
| Manual a11y review only | No tooling cost | Fails AgDR-0156 fitness-function verifier coverage; humans miss mechanically detectable WCAG violations |

## Decision

Adopt **`@axe-core/playwright`** (Deque official, MPL-2.0) as the canonical E2E accessibility CI tool, **because**:

1. It is the official Playwright-documented path (`playwright.dev/docs/accessibility-testing`) and the first-party integration from the vendor of axe-core itself.
2. Release cadence (~10 days) and v4.11.2 freshness vs the community wrapper's 8-month gap establish it as the boring industry-default for new projects in 2026.
3. It runs inside the existing Playwright E2E suite (AgDR-0115) — authenticated fixtures, real auth state, real routing, real data — closing the AgDR-0116 §"Scope boundary" gap.
4. WCAG 2.2 AA tag-based rule selection (`.withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa'])`) directly targets AgDR-0141.
5. Zero new vendor: axe-core is already transitively present via Storybook `addon-a11y` (AgDR-0116) and Lighthouse (AgDR-0142) — same engine, three different scopes.

Operational configuration (which flows to scan, which axe rules to disable for verified false positives, severity blocking strategy, viewport matrix, tag tuning) belongs in `playwright.config.ts` + an `e2e/a11y/` test helper and is **out of scope for this AgDR** — operational tuning, not architectural decision.

## Consequences

### Three-layer a11y verification stack

| Layer | Scope | Tool | AgDR |
|---|---|---|---|
| **Story-level** | Component in isolation | Storybook `addon-a11y` (axe-core in Storybook UI + test-runner) | AgDR-0116 |
| **E2E flow-level** | Composed pages + auth state + routing | **`@axe-core/playwright`** | **AgDR-0118 (this)** |
| **Page-load broad gate** | Production-build page load | Lighthouse CI a11y category (subset of axe-core rules) | AgDR-0142 |

The three layers run on the same axe-core engine but at three different scopes and three different moments of the dev-loop — they are complementary, not redundant. AgDR-0141 (WCAG 2.2 AA target) is the policy umbrella that all three serve.

### Tier-2 fitness function (per AgDR-0156)

`@axe-core/playwright` runs inside the existing Forgejo Actions E2E job. A WCAG 2.2 AA violation fails the job; PR is blocked until the violation is either fixed or explicitly justified via an axe rule disable comment with a code-review-approved exemption (per AgDR-0155).

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

This AgDR adds the third Tier-2 verifier in the a11y verification stack:

- AgDR-0116 verifier (Storybook addon-a11y) covers AgDR-0141 at story granularity
- **AgDR-0118 verifier (`@axe-core/playwright`) covers AgDR-0141 at E2E flow granularity** ← new
- AgDR-0142 verifier (Lighthouse CI a11y category) covers AgDR-0141 at page-load broad-gate granularity

Combined coverage = component in isolation + composed authenticated flows + production-build page load.

### Trip wires documented

- **Reopen Deque axe DevTools Pro** if SOC 2 / ISO 27001 auditor explicitly requires advanced rule set (ML / IGT rules) OR a regulated-vertical contract demands it.
- **Reopen Sa11y** only if the E2E runner shifts away from Playwright (Vitest browser mode adoption that supplants Playwright — not on AgDR-0115 roadmap).
- **Reopen Pa11y** only if non-Playwright pages need scanning at scale (e.g., a generated marketing site outside the Playwright suite — currently moot).
- **Reopen tool choice** if Deque deprecates `@axe-core/playwright` or release cadence stalls (>6 months).

### Token budget

McKinley innovation tokens spent: **0**. Playwright already committed (AgDR-0115); axe-core engine already transitively committed (AgDR-0116, AgDR-0142); `@axe-core/playwright` is a single npm devDep.

## Baseline & Deviations

**Baseline:** [Playwright accessibility testing (`@axe-core/playwright`)](https://playwright.dev/docs/accessibility-testing) + [Deque `@axe-core/playwright` package](https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/README.md) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260413214633/https://playwright.dev/docs/accessibility-testing
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Tool adoption as-is:** `@axe-core/playwright` (Deque official, MPL-2.0) adopted with its documented `AxeBuilder` chainable API — no fork, no wrapper, no community alternative.
- **WCAG 2.2 AA tag set:** Uses the documented `.withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa'])` selection mechanism — exactly the tags Deque documents for the target AgDR-0141 declares.
- **Runtime integration:** Runs inside the existing Playwright E2E suite per AgDR-0115 — the documented Playwright + axe pattern, no custom runner.
- **CI gate behaviour:** A WCAG 2.2 AA violation fails the Playwright job — the documented default `analyze` behaviour; no custom severity layer.
- **Three-layer stack alignment:** Complements Storybook `addon-a11y` (story-level, AgDR-0116) and Lighthouse a11y (page-load broad gate, AgDR-0142) — all three layered on the same axe-core engine per upstream documentation.
- **Exemption mechanism:** Uses axe-core's documented rule-disable + tag-exclusion mechanisms for verified false positives — no custom suppression layer; PR review (AgDR-0155) gates justification.
- **Operational tuning out of scope:** Which flows to scan, viewport matrix, severity blocking strategy — all live in `playwright.config.ts` + a small `e2e/a11y/axe.ts` helper using upstream-documented APIs.

## Artifacts

- E2E a11y test helper: `apps/web/e2e/a11y/axe.ts` (wraps `AxeBuilder` with the WCAG 2.2 AA tag set)
- E2E a11y spec files: `apps/web/e2e/a11y/*.spec.ts` (one per critical flow per AgDR-0111 e2e budget)
- CI workflow: `.forgejo/workflows/test.yml` (extends with E2E a11y step alongside Playwright VRT step from AgDR-0117)
- Three-layer verifier coverage table: maintained in AgDR-0156 fitness functions umbrella

External sources:

- [Playwright official accessibility testing docs (`@axe-core/playwright`)](https://playwright.dev/docs/accessibility-testing)
- [`@axe-core/playwright` on npm](https://www.npmjs.com/package/@axe-core/playwright)
- [`dequelabs/axe-core-npm` Playwright README](https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/README.md)
- [Deque blog — axe-core 4.5: First WCAG 2.2 Support](https://www.deque.com/blog/axe-core-4-5-first-wcag-2-2-support-and-more/)
- [`axe-playwright` community wrapper on npm (rejected)](https://www.npmjs.com/package/axe-playwright)
- [Pa11y org (rejected — Puppeteer-based)](https://pa11y.org/)
- [pa11y-ci on npm (rejected)](https://www.npmjs.com/package/pa11y-ci)
- [Salesforce Sa11y (rejected — no Playwright support)](https://github.com/salesforce/sa11y)
- [Playwright a11y — what axe and Lighthouse miss (Mello)](https://www.davidmello.com/software-testing/test-automation/playwright-accessibility-testing-axe-lighthouse-limitations)
- [WCAG 2.2 specification (W3C, target per AgDR-0141)](https://www.w3.org/TR/WCAG22/)
