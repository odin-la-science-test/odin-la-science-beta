---
id: AgDR-LOCAL-0015
timestamp: 2026-05-29T00:00:05Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-29
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/web/i18next.config.ts
---

# i18n locale scope — OLS ships FR + EN with FR as marketing-primary axis (the only OLS-specific i18n bits; generic SaaS conventions live in paved-road)

> In the context of OLS targeting francophone academia + international, facing the locale-scope choice, I decided FR + EN UI translations with FR-marketing-primary positioning, accepting EN-second-class authoring; all generic multilingual-SaaS conventions stay in the paved-road.

## Context

- This AgDR's **scope is narrow**: it fixes only the OLS-specific locale-scope decisions. **All technical i18n conventions** (BCP 47 fallback chains, dotted-key namespacing, single-vs-per-module namespace split, ESLint `t()`-only enforcement, ICU MessageFormat patterns, `keepRemoved: true` extraction policy, RTL CSS switching, AI translation draft workflow, etc.) are **generic multilingual-SaaS engineering patterns** and live in the paved-road — primarily [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (i18n stack) — or in a follow-up paved-road sweep when those patterns warrant their own AgDR.
- OLS marketing positioning ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §4) explicitly differentiates on French-language coverage of scientific apprentissage: *"Les plateformes d'apprentissage scientifique sont en anglais (AMBOSS, Osmosis, Lecturio). [...] OLS est natif francais avec i18n integre pour l'international."* The francophone-academia bet is the OLS-specific differentiator that's NOT generic SaaS.
- Paved-road already covers the rest:
  - [AgDR-0002](../AgDR-0002-english-as-canonical-language.md) — EN-canonical engineering artifacts (code, comments, commits, AgDRs, PR descriptions).
  - [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) — react-i18next + ICU MessageFormat + BCP 47 stack.
- The OLS-specific decisions remaining for LOCAL :
  - **Which locales**: paved-road can't presuppose (every consumer picks per its market).
  - **Marketing-primary axis**: paved-road can't presuppose (depends on consumer's positioning).
  - **(Optional) Per-OLS extensions of the stack**: only when OLS's choices deviate from the paved-road defaults; currently none.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Ship `['en', 'fr']` UI translations + FR as marketing-primary axis (chosen — current implementation)** | FR delivers the francophone-academia differentiator ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §4); EN opens international academia (UK / Ireland / international PhDs / Erasmus); marketing copy authored FR-first (single source of truth) → EN translation flows from FR; matches OLS founder workload (FR-native team); preserves [AgDR-0002](../AgDR-0002-english-as-canonical-language.md) — engineering artifacts stay EN | Two-language authoring overhead (every new UI string requires FR + EN values); EN risks "translated feel" if not curated; marketing-primary FR caps the international audience's perception of OLS as native to their market |
| B — FR only | Simplest authoring; matches founder workload | Loses international academia market (UK / international PhDs); incompatible with the export pitch in `avantages-concurrentiels.md` §4 |
| C — EN only | Aligned with AgDR-0002 engineering canonical | Loses the entire marketing differentiator (francophone academia); destroys the OLS positioning vs AMBOSS/Osmosis/Lecturio |
| D — Parallel multilingual marketing (FR + EN both marketing-primary, parallel curation) | Strong on both markets; native feel both sides | 2× founder authoring workload; coherence drift risk between locales; not justified pre-international-expansion |
| E — N>2 locales (DE / ES / IT / PT) | Maximum reach | Translation cost explosion (10× workload); diminishing return per locale (academic markets are smaller per language); trip-wire (a) adds locales on demand when partners materialise |

## Decision

Chosen: **Option A — `locales: ['en', 'fr']` + FR-marketing-primary positioning**, because:

1. **FR-marketing-primary delivers the OLS positioning differentiator**: francophone academia vs AMBOSS/Osmosis/Lecturio (EN-only) is the marketing pitch ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §4). Dropping FR-primary (Option D parallel) doubles author workload without delivering proportional return pre-international-expansion. Trip-wire (h) pivots to multilingual when international becomes the strategic priority.

2. **EN coverage opens international academia**: UK universities, Erasmus exchanges, international PhDs use English. Without EN, OLS is FR-only academic SaaS — half the addressable market lost. Option B rejected.

3. **AgDR-0002 + AgDR-0051 cover everything else**: EN-canonical engineering artifacts ([AgDR-0002](../AgDR-0002-english-as-canonical-language.md)) + i18n stack ([AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md)) handle the technical patterns generically. This AgDR doesn't re-state them.

4. **Override mechanism**: paved-road can't presuppose which locales a consumer ships or which axis is marketing-primary — those are positioning decisions, not engineering decisions. Per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md), the **scope** (FR+EN) and the **marketing-primary axis** (FR) are LOCAL because they encode OLS positioning, not generic SaaS engineering.

5. **`meta-policy` synthesis kind**: this AgDR is an internal product-scope policy. No transverse standard prescribes "which locales a SaaS should ship". R44 user-validation gate fires accordingly — PO confirmed status quo (FR-primary) over multilingual parallel.

## Consequences

### Canonical config

[`apps/web/i18next.config.ts`](../../../apps/web/i18next.config.ts) (verification_config) declares `locales: ['en', 'fr']`. Runtime fallback chain `'fr-CA': ['fr', 'en']; default: ['en']` is in [`apps/web/src/i18n.ts`](../../../apps/web/src/i18n.ts) and follows paved-road [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) conventions.

### Marketing-primary FR positioning

- Landing page ([`apps/web/src/pages/landing-page.tsx`](../../../apps/web/src/pages/landing-page.tsx)), legal pages ([`apps/web/src/pages/legal/`](../../../apps/web/src/pages/legal)), and the marketing pitch [`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) are authored in FR first.
- EN translations of marketing copy flow from the FR source.
- This is the only OLS-specific i18n authoring rule — everything else (key namespacing, ESLint enforcement, ICU patterns, etc.) follows paved-road conventions.

### Generic i18n conventions (paved-road TODOs)

The following are **NOT in scope of this AgDR** — they live in [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) or are paved-road sweep candidates if they grow into their own AgDR:

- BCP 47 locale identifier convention.
- Dotted-key per-module namespacing convention.
- Single namespace vs per-module ns split decision criteria.
- ESLint `t()`-only enforcement rule.
- ICU MessageFormat pluralisation / gender patterns.
- `keepRemoved: true` extraction policy for config-passed keys.
- RTL CSS switching when RTL locales land.
- AI translation as draft tool workflow (DeepL / GPT-class).
- Translation review workflow tooling (Crowdin / Lokalise / locize).

If any of the above warrant a dedicated paved-road AgDR, draft against spr.

### Trip-wires (OLS-specific only)

- **(a) New paid locale**: when a partner / customer requests a 3rd locale (DE / ES / IT / PT / etc.), add to `locales` array + `supportedLngs`; ship initial translation pass via partner. Resist speculative addition.
- **(h) Marketing-primary axis pivot to multilingual parallel**: today FR-primary. If OLS pivots strategically to English-primary marketing (international academia becomes the leading market), reauthor landing-page default + legal-pages authoring language. This AgDR is updated, not a new AgDR. Option D (parallel multilingual curation) is the alternative when budget allows.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-28
**Alignment:** N/A

**Justification:** This AgDR-LOCAL is a pure OLS positioning decision (which locales to support + marketing-primary axis). No transverse standard prescribes "which locales a SaaS should ship" — those are consumer-side product choices. The technical i18n stack baseline (W3C i18n core, IETF BCP 47, Unicode CLDR) is owned by [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) and the paved-road; this AgDR rides on that foundation without restating it.

## Artifacts

- This AgDR
- [`apps/web/i18next.config.ts`](../../../apps/web/i18next.config.ts) — canonical config (verification_config); `locales: ['en', 'fr']`
- [`apps/web/src/i18n.ts`](../../../apps/web/src/i18n.ts) — runtime configuration (fallback chain + detector + ICU + backend)
- [`apps/web/public/locales/{en,fr}/common.json`](../../../apps/web/public/locales) — translation resources
- [`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §4 — marketing-primary FR positioning the AgDR encodes
- [Wikipedia — Internationalization and localization](https://en.wikipedia.org/wiki/Internationalization_and_localization) — community-repo SourceTier — general i18n context
- [IETF BCP 47 — Tags for Identifying Languages](https://www.rfc-editor.org/info/bcp47) — standards-body SourceTier — locale identifier standard (paved-road via [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md))
- [AMBOSS — Pricing (English-only EN academic platform OLS positions FR-primary against)](https://www.amboss.com/us/pricing) — vendor-docs SourceTier — competitor referenced in `avantages-concurrentiels.md` §4
- [Osmosis — English-only academic platform](https://www.osmosis.org/) — vendor-docs SourceTier — competitor referenced in `avantages-concurrentiels.md` §4
- Related AgDRs:
  - [AgDR-0002](../AgDR-0002-english-as-canonical-language.md) — EN-canonical engineering artifacts (paved-road; this AgDR preserves it)
  - [AgDR-0051](../AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) — i18n stack (paved-road; this AgDR sits on it)
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism