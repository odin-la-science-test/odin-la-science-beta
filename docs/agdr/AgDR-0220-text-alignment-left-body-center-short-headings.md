---
id: AgDR-0220
timestamp: 2026-06-02T20:37:02Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-06-02
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/text-alignment-readability.md
---

# Text alignment — left-aligned body everywhere, centered reserved for short (≤2-line) headings on marketing surfaces only

> In the context of a frontend spanning marketing and product surfaces, facing centered multi-line body copy and heading-over-body mismatches, I decided to left-align all body text everywhere, centering only short ≤2-line headings on marketing surfaces, to achieve readable, scannable text, accepting per-component review.

## Context

- Two surface families share the frontend: **marketing** (landing/vitrine) and **product** (app shell, dashboards, module pages, forms, tables). They have different text density and intent.
- Observed failure modes that triggered this AgDR: (1) paragraph/body copy **centered** and wrapping to 4–5 lines at narrow (360px) viewports — readers lose the line-return anchor; (2) a **centered heading sitting directly above left-aligned body** in the same block — the body's left edge has no relationship to the centered title, reading as misaligned.
- No prior paved-road AgDR governs text alignment. Adjacent decisions exist — [AgDR-0040](AgDR-0040-inter-variable-as-canonical-font.md) (font), [AgDR-0039](AgDR-0039-density-presets-and-font-size-scaling.md) (density/scaling), [AgDR-0036](AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md) (color usage), [AgDR-0141](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md) (WCAG 2.2 AA), [AgDR-0212](AgDR-0212-responsive-mobile-first-frontend-baseline.md) (responsive baseline) — but none addresses alignment. This is the gap.
- Constraint: the rule must be mechanical enough to apply during review and not require re-litigation per page/component.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Left body everywhere + centered only for short (≤2-line) headings/CTAs on marketing surfaces; shared-edge for related elements (chosen)** | Matches the readability/accessibility consensus (stable left edge as the eye's return anchor); single universal rule + one narrow, well-understood exception; "shared-edge" kills the centered-title-over-left-body mismatch; app stays scan-optimized (top-left) | Requires a line-count judgement (≤2 lines at all breakpoints); marketing exception is a soft boundary needing review |
| B — Center everything short, left only long paragraphs | Familiar "centered hero" marketing look | Re-creates the mixing problem (centered title + left body in one block); subtitles that wrap to 3+ lines on mobile stay centered and hard to read |
| C — Left-align absolutely everything, no exception (incl. marketing hero) | Maximally consistent; zero judgement | Discards the conventional, high-impact centered marketing hero; sources support a marketing exception, so this over-constrains |
| D — No rule (per-designer choice) | No governance cost | The status quo that produced the failure modes; guarantees drift and re-litigation |

## Decision

Chosen: **Option A**, because it is the smallest rule that resolves both observed failure modes while staying inside the documented readability/accessibility consensus.

Operative rule:

1. **Body / sentence text → `text-left`, on every surface** (marketing and app). This is the default; deviating requires a reason that satisfies (2).
2. **Centered is permitted only when ALL hold:** (a) the element is a heading, CTA, eyebrow, label, or short callout — not a sentence/paragraph; **and** (b) it renders in **≤2 lines at every breakpoint** (including ~360px mobile); **and** (c) it forms a **fully-centered block** with its sibling elements (the *shared-edge* principle — never a centered heading directly above left-aligned body in the same block).
3. **Surface scope:** the centered exception in (2) is conventional **only on marketing surfaces** (vitrine/landing). The **product/app UI is always left-aligned, headings included** — dashboards and dense views optimize for top-left scanning.
4. **Shared-edge corollary:** related elements (a heading and its subtitle, a label and its input) share one alignment and one left edge. To left-align a subtitle whose heading was centered, left-align the heading too and place both in one centered, width-bounded column (`mx-auto max-w-2xl text-left`).

Note on classification: there is no single transverse standard that prescribes this surface-aware operative rule, so it is `forced-synthesis` (vocabulary borrowed from the standards examined below) rather than `standard-adoption`. The underlying technique (left-aligned text) is maximally incumbent → `boring_choice: boring`.

## Consequences

- All sentence/body text is left-aligned; centered text is bounded to short headings/CTAs in fully-centered blocks, and only on marketing surfaces.
- The centered-heading-over-left-body mismatch is structurally prevented by the shared-edge corollary.
- App/product views gain consistent top-left scannability; no centered headings in dense UI.
- A per-component judgement remains (the ≤2-line check, and "is this a marketing surface") — captured by the manual checklist verification, enforced at PR review per [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md).
- Trip-wire: if review friction is high, add a heuristic linter/fitness check that flags `text-center` co-located with multi-line i18n body strings outside an allowlist.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined and rejected as "doesn't fit at this granularity" before synthesising:

- **WCAG 2.2 — SC 1.4.8 Visual Presentation** (https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) — AAA-level; mandates *no justified text* and that users *can* set alignment, but does not prescribe left-by-default for body copy nor any surface-aware (marketing vs app) policy. Informs the accessibility rationale, not the operative rule.
- **Material Design 3 — Typography** (https://m3.material.io/styles/typography/overview) — defines a type scale and roles (display/headline/title/body/label) but is silent on alignment-by-surface; gives no left-vs-center default.
- **Apple Human Interface Guidelines — Typography** (https://developer.apple.com/design/human-interface-guidelines/typography) — legibility and Dynamic Type guidance, no operative left-vs-center rule for body vs headings across surface types.
- **Butterick's Practical Typography — Centered text** (https://practicaltypography.com/centered-text.html) — argues against centering blocks of text, but as authorial advice, not a structured, surface-aware engineering rule.

Verdict: synthesis is forced. Vocabulary and rationale borrowed from WCAG 1.4.8 (accessibility), M3 typography (role taxonomy), HIG (legibility) and Butterick (centering caveat); the paved-road-specific surface-aware operative rule (left body everywhere + ≤2-line centered headings on marketing only + shared-edge) is synthesised here.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-02
**Alignment:** N/A

**Justification:** This is a synthesised, surface-aware UI-engineering policy, not the adoption of one authoritative tool/spec configuration. The relevant external standards (examined in "Standard search evidence") each cover a fragment — accessibility constraints, type roles, legibility, centering caveats — but none prescribes the operative left-body-everywhere + marketing-only-centered-short-heading rule at this granularity. The decision rests on a convergent readability/accessibility consensus cited in Artifacts.

## Artifacts

- This AgDR + [`fragments/checklists/text-alignment-readability.md`](../../fragments/checklists/text-alignment-readability.md) (checklist verification)
- [uxmovement — Why You Should Never Center Align Paragraph Text](https://uxmovement.com/content/why-you-should-never-center-align-paragraph-text/) — community — left edge as the eye's return anchor for body copy
- [The Admin Bar — Text Alignment: Left, Center, Justified](https://theadminbar.com/accessibility-weekly/text-alignment-left-center-justified/) — community — accessibility impact of centered/justified text for low-vision/dyslexic readers
- [Learn UI Design — 3 Pro Tips on Alignment](https://www.learnui.design/blog/3-pro-tips-on-alignment.html) — community — the shared-edge principle (related elements share an alignment)
- [UXPin — Alignment in Design: Best Practices (2026)](https://www.uxpin.com/studio/blog/alignment-in-design-making-text-and-visuals-more-appealing/) — community — left for body, centered for short emphasis; left-aligned headings for dashboards
- [Data Revelations — Don't center, right-align, or justify text on a dashboard](https://www.datarevelations.com/dont-center-right-align-or-justify-text-on-a-dashboard/) — independent-press — the app/dashboard "always left" guidance
- [Cieden — How does text alignment affect readability?](https://cieden.com/book/sub-atomic/typography/text-alignment) — community — centered text > 3 lines harms readability
- Related AgDRs: [AgDR-0040](AgDR-0040-inter-variable-as-canonical-font.md), [AgDR-0039](AgDR-0039-density-presets-and-font-size-scaling.md), [AgDR-0036](AgDR-0036-color-usage-rules-narrow-m3-via-carbon-primer-fluent-polaris-consensus.md), [AgDR-0141](AgDR-0141-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.md), [AgDR-0212](AgDR-0212-responsive-mobile-first-frontend-baseline.md)
