---
id: AgDR-0216
timestamp: 2026-05-31T16:30:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-31
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/freemium-feature-gating-policy.md
---

# Freemium feature-gating policy — two-axis gate (action-class × data-layer) tuned by a value metric

> In the context of a freemium SaaS deciding what is free versus paid, I decided a two-axis gate — by action (virality and habit free; team, scale and extraction paid) and by data (public free; proprietary paid), tuned by a value metric, to monetise added value without throttling acquisition, accepting a per-product instantiation plus a checklist.

## Context

- Every freemium product faces the same recurring question — where is the free/paid line? Deciding it per-feature produces drift and two classic failures: gating the wrong things tanks **acquisition** (you wall what spreads the product), or freeing the wrong things tanks **conversion** (the free tier is already good enough). The line needs a **principle**, not per-feature taste.
- The PLG literature converges on the same rule:
  - **Elena Verna** (ex-CMO Miro / Reforge): the biggest mistake is to _"put all innovation behind a paywall"_; _"avoid gating anything that slows down virality or habit building"_; _"features targeted at higher complexity use cases should be put in paid plans"_ ([Should your new feature be free or paid?](https://www.elenaverna.com/p/should-your-new-feature-be-free-or)).
  - **OpenView**: _"keep core individual use features free"_, gate _"collaboration, team management, or enterprise features"_; _"free users are very viral for other free users"_; and choose a **value metric** — _"pick the wrong value metric and you've found yourself headed straight for disaster"_ ([Freemium Pricing Guide](https://openviewpartners.com/blog/freemium-pricing-guide/)).
- **Data-layer corollary.** A product built on **commodity / public / third-party data** cannot make that layer a moat — it is freely available elsewhere (GitHub keeps public repos free, Zillow shows public records free and charges for its proprietary estimate). The moat is the **proprietary / curated data** the product itself produces plus the workflow on top. So the free/paid gate has a **second axis**: the data layer.
- **Identity drives price, not access.** Discountable segments (students, non-profits) get a price advantage or a bonus pack, never a different access gate — the GitHub Education pattern (base free for all, verification unlocks extras — [GitHub Education](https://education.github.com/pack)).
- This is a **mechanically-unenforceable design standard** (no linter proves a product's free/paid map is coherent) → a baseline + a PR-review checklist, consumed by each product's own instantiation AgDR.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Two-axis gate (action-class × data-layer) + value metric (chosen)** | Gates added value + proprietary data without throttling acquisition; PLG-doctrine-aligned; one predictable principle across features; value metric avoids a binary call per feature | A per-product instantiation + review discipline; some boundaries need telemetry to tune |
| Gate by complexity (simple = free, advanced = paid) | Intuitive | Wrong axis — gates virality (sharing feels "simple" but spreads the product) and frees commodity value; the documented PLG failure mode |
| Ad-hoc per-feature gating | Local freedom | Drift; every feature re-litigates the line; incoherent UX + pricing |
| Pure usage-based metering, no feature free tier | Clean monetisation | Loses the zero-friction free acquisition surface freemium exists to provide |

## Decision

Adopt a **two-axis freemium gate tuned by a value metric**, **because** it is the PLG-convergent rule (Verna + OpenView) that monetises added value and proprietary data while keeping the acquisition surface (virality + habit + commodity data) free — the only split that protects conversion **and** acquisition. 0 innovation tokens.

### The policy

1. **Action axis — three-question rule per action:**
   - (a) drives acquisition / virality (spreads the product to new people) → **FREE**, even sharing/public links;
   - (b) builds individual habit / retention (single-player core value) → **FREE**;
   - (c) serves higher-complexity / team / scale / commercial use → **PAID**.
   The discriminator is **function, not complexity**: a "simple" action that spreads the product stays free; a "simple" action that produces a private asset can be paid. Direction decides — solo/outbound free, team/at-scale paid.
2. **Data axis:** commodity / public / third-party data = **FREE** acquisition surface (no moat exists there); proprietary / curated data = **PAID** (the moat).
3. **Value metric:** keep an action free but **capped** on a single dimension that scales with value received (records, seats, export volume), uncapped in the paid tier — avoids a binary free/paid call on every feature.
4. **Identity → price, not access:** discountable segments get a price/bonus advantage, never an access wall.
5. **Server-enforced:** the free/paid decision is authoritative server-side; the client may hint UI but never decides entitlement.

## Consequences

- New `fragments/checklists/freemium-feature-gating-policy.md` aggregated into the PR template (AgDR-0155): for each gated capability — is the action classified by function (virality/habit vs team/scale)? is virality/habit kept free? is commodity data free and proprietary data the paid moat? is there a value metric rather than per-feature nickel-and-diming? does identity move price not access? is entitlement server-enforced?
- Each consuming product records its concrete free/paid map (data sources, feature list, price ladder, segments) in its **own LOCAL AgDR** — this paved-road AgDR holds only the principle.
- Distinct from the **payment stack** (AgDR-0097 Stripe = billing infra) and the **sharing mechanics** (AgDR-0213 = who-can-view/edit/fork) — this AgDR is the **monetisation packaging** layer, orthogonal to both.
- **Trip-wires:** if a product's free tier converts poorly, fix the boundary (re-classify features), do **not** default to walling the acquisition surface; if "free users never become paid users" holds for a segment, that segment is the funnel, not lost revenue — keep it free.
- McKinley innovation tokens: **0**.

## Baseline & Deviations

**Baseline:** [Elena Verna — Should your new feature be free or paid?](https://www.elenaverna.com/p/should-your-new-feature-be-free-or) + [OpenView — Freemium Pricing Guide](https://openviewpartners.com/blog/freemium-pricing-guide/) — **Accessed:** 2026-05-31
**Archived:** https://web.archive.org/web/20251009073344/https://openviewpartners.com/blog/freemium-pricing-guide/
**SourceTier:** independent-press
**Alignment:** Partial

**Verified aspects (quoted from the fetched sources):**

- **Don't gate virality/habit** — Verna: _"avoid gating anything that slows down virality or habit building."_ Adopted as action-axis rule (a)+(b).
- **Gate complexity/team/scale** — Verna: _"features targeted at higher complexity use cases should be put in paid plans"_; OpenView: gate _"collaboration, team management, or enterprise features."_ Adopted as rule (c).
- **Value metric** — OpenView: _"pick the wrong value metric … straight for disaster."_ Adopted as the capping mechanism.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Data dimension | PLG sources focus on feature-gating, say little about data | Add an explicit data-layer axis (commodity/public free, proprietary paid) | Products on third-party/open data can't moat that layer; making the data axis first-class prevents the "wall the public data" anti-pattern |
| Enforcement | PLG sources are strategy-level, silent on enforcement | Require server-side entitlement | Client-trusted gating is an authorization defect (cf. OWASP ASVS access-control) |

## Artifacts

- This AgDR
- `fragments/checklists/freemium-feature-gating-policy.md`
- [Elena Verna — Should your new feature be free or paid?](https://www.elenaverna.com/p/should-your-new-feature-be-free-or) — independent-press — the free/paid decision framework
- [OpenView — Freemium Pricing Guide](https://openviewpartners.com/blog/freemium-pricing-guide/) — independent-press — value-metric + feature-gating doctrine
- [GitHub Education Pack](https://education.github.com/pack) — vendor-docs — base-free + verification-unlocks-extras (identity→price not access)
- Sister AgDRs: [AgDR-0097](AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md) (payment infra, orthogonal), [AgDR-0213](AgDR-0213-resource-sharing-visibility-fork-model.md) (sharing mechanics the monetisation gate sits on), [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md) (the LOCAL instantiation mechanism consumers use)