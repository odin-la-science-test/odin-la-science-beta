<!-- Source: AgDR-0226 -->

# UX-maturity rubric (AgDR-0226)

The maturity criteria below are the **source-of-truth** consumed by the `ux-sweep` verification skill (live frontend). Each criterion cites its source (NN/g usability heuristics / Stanford web-credibility) and declares whether a **deterministic Playwright probe** decides it (→ _mechanical_: gate, eligible to file as a defect) or no probe can (→ _judgment_: detect + advise only — an LLM grounder cites the principle, **never** adjudicates ground-truth; AgDR-0199). A finding is **suppressed** when a governing AgDR has already traded the criterion away ([AgDR-0182](../../docs/agdr/AgDR-0182-ai-agent-grounding-tool-choice-and-grep.md) cross-check; e.g. a freemium-gating decision that intentionally hides pricing behind sign-up).

This rubric answers **"is it pro-grade?"**, not **"is it broken?"** — the latter is `browser-test`'s correctness oracle (render / overlay / clipping / i18n). See the boundary note at the end.

## Maturity criteria (rubric — one row per criterion)

### Mechanical — a deterministic Playwright probe decides (gate / defect-eligible)

| Criterion                                       | Source                                                                                                                          | Probe (deterministic oracle)                                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Perceived latency over budget                   | NN/g — [response-time limits](https://www.nngroup.com/articles/response-times-3-important-limits/) (0.1 s / 1 s / 10 s)         | time from a user action to the next visible response > 1 s **and** no progress affordance (spinner / skeleton / `aria-busy` / disabled control) shown in the interval |
| No feedback on a mutating action                | NN/g — [visibility of system status](https://www.nngroup.com/articles/ten-usability-heuristics/)                                | snapshot DOM + `aria-live` before and after a submit/save/delete; no visible change (toast, live-region, spinner, navigation, optimistic update) within 1 s → fail    |
| Input loss on error                             | NN/g — [error-message guidelines](https://www.nngroup.com/articles/error-message-guidelines/) (preserve user work)              | capture field values, trigger a validation/server error, re-read fields; previously-entered values emptied → fail                                                     |
| Raw error / stack / status surfaced to the user | NN/g — [error messages](https://www.nngroup.com/articles/error-message-guidelines/) (no codes/jargon)                           | rendered text matches an internals pattern (stack frames `at \w+\.`, `Exception`/`TypeError`, a bare `HTTP \d{3}` / `500 Internal`) → fail                            |
| Broken link / dead navigation                   | Stanford — [web credibility](https://credibility.stanford.edu/guidelines/index.html) (broken links degrade credibility)         | collect in-app `href`/nav targets; request each; status ≥ 400 → fail                                                                                                  |
| Missing loading state on a data-backed route    | NN/g — [#1 application-design mistake](https://www.nngroup.com/articles/top-10-application-design-mistakes/) (invisible status) | between navigate and content-settle, poll for a loading affordance; none present **and** non-trivial settle time (content pops into a blank gap) → fail               |

> The probe flags the **surface indicator**; where "is the wording good / is the safeguard adequate" follows, that is the judgment row below.

### Judgment — no probe decides (DETECT + ADVISE only; never auto-fixed)

| Criterion                             | Source                                                                                        | Why a probe cannot decide it                                                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Error-message quality                 | NN/g — [error-message guidelines](https://www.nngroup.com/articles/error-message-guidelines/) | "plain-language, states the problem, suggests a fix, doesn't blame" is about the message's _meaning in context_ — semantic, not structural    |
| Empty-state helpfulness               | NN/g — [visibility / guidance](https://www.nngroup.com/articles/ten-usability-heuristics/)    | whether a zero-result list _guides_ the user to the next action (vs a blank void) is a semantic judgment about the copy + CTA                 |
| Destructive-action safeguard adequacy | NN/g — [error prevention](https://www.nngroup.com/articles/ten-usability-heuristics/)         | the _presence_ of a confirm dialog is mechanical, but whether confirm/undo is _proportionate to the impact_ is judgment                       |
| Consistency / convention conformance  | NN/g — [consistency & standards](https://www.nngroup.com/articles/ten-usability-heuristics/)  | "follows platform & industry conventions and stays internally consistent" is contextual; arbitrary icons/labels need human/LLM reading        |
| Trust / credibility cues              | NN/g — [trustworthy design](https://www.nngroup.com/articles/trustworthy-design/) + Stanford  | design quality, disclosure (legal/contact present), current content, and the dual "easy to use AND useful" are holistic credibility judgments |
| B2B pricing transparency              | NN/g — [B2B usability](https://www.nngroup.com/articles/b2b-usability/)                       | "is pricing adequately disclosed vs hidden behind contact-sales" depends on the product's commercial model — contextual, not structural       |
| Copy / typo quality                   | Stanford — [web credibility](https://credibility.stanford.edu/guidelines/index.html)          | spellcheckers false-positive on domain terms / i18n and miss tone; professional copy is a judgment (advisory)                                 |

## Boundary — defer these to `browser-test` (do NOT flag here)

`ux-sweep` fires **only where `browser-test` would pass**. The following are **defects owned by `browser-test`**, never UX-maturity findings: a white-crash / non-render, overlay rendered behind content (z-index), clipped/off-viewport surfaces, and un-interpolated i18n (`{{key}}` shown literally). If `browser-test` already flags it, `ux-sweep` stays silent.

Source citations (all fetched + verified 2026-06-06): [NN/g — Top 10 Application-Design Mistakes](https://www.nngroup.com/articles/top-10-application-design-mistakes/); [NN/g — Response Times: 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/); [NN/g — Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/); [NN/g — 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/); [NN/g — Trustworthy Design](https://www.nngroup.com/articles/trustworthy-design/); [NN/g — B2B Website Usability](https://www.nngroup.com/articles/b2b-usability/); [Stanford — Web Credibility Guidelines](https://credibility.stanford.edu/guidelines/index.html).
