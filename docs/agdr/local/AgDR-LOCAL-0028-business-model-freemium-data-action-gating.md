---
id: AgDR-LOCAL-0028
timestamp: 2026-05-31T16:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-31
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/src/modules/module-access/module-access.controller.ts
governs:
  - apps/web/src/stores/module-access-store.ts
---

# OLS business model — public-vs-proprietary data split + freemium action-gating + the three-tier pricing ladder

> In the context of OLS (academic + LIMS beta, BacDive CC-BY catalogue), facing where to draw the free/paid line, I decided **two-axis gating** (data: public BacDive free vs OLS-proprietary PRO; action: consume/retain free vs produce/team/scale/extract PRO), applying PLG value-metric pricing on the 3-tier ladder, accepting that some record caps await field telemetry.

## Context

- **The split that resolved the debate.** Re-deciding "how much of the catalogue to open" was the wrong lever. The free/paid boundary runs along **two axes**, not on data volume:
  - **Data layer** — _public_ (BacDive) vs _proprietary_ (OLS-curated). BacDive is **CC-BY 4.0 and freely downloadable in bulk at the source** (browse + REST API + SPARQL + download, all open — verified at [bacdive.dsmz.de/about](https://bacdive.dsmz.de/about)). Rationing it protects **nothing** (anyone gets it free elsewhere) and would kill the zero-friction differentiator. The moat is OLS's **own** future data, not public reference data.
  - **Action class** — _reading / personal organisation / anything that spreads OLS_ vs _producing-at-scale / team collaboration / data extraction_.
- **PLG framework (generalisable, the baseline).** The decision rule for free-vs-paid is industry doctrine, not OLS invention:
  - Elena Verna (ex-CMO Miro / Reforge): the biggest mistake is to _"put all innovation behind a paywall"_; _"avoid gating anything that slows down virality or habit building"_; _"features targeted at higher complexity use cases should be put in paid plans"_ ([Should your new feature be free or paid?](https://www.elenaverna.com/p/should-your-new-feature-be-free-or)).
  - OpenView: _"keep core individual use features free"_, gate _"collaboration, team management, or enterprise features"_; _"free users are very viral for other free users"_; and pick a **value metric** — _"pick the wrong value metric and you're headed straight for disaster"_ ([Freemium Pricing Guide](https://openviewpartners.com/blog/freemium-pricing-guide/)).
  - **Both axes are non-OLS-specific**, not just the action one. The data-layer split (commodity/public data = free, no moat; proprietary data = paid moat) is generic data-product strategy (Zillow, Bloomberg, GitHub), and so are the value-metric rule and "identity drives price not access". The whole **framework is the paved-road [AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md)** (freemium feature-gating policy); **this LOCAL holds only the OLS instantiation**: public source = BacDive, proprietary = our curated catalogue, the concrete free/paid feature map, the 3 forfaits, the FR-academic segment. (Mirrors AgDR-0213 generic ⟂ LOCAL-0023 instance.)
- **What a university actually buys** is the **LIMS workflow + institutional features** (seats, SSO, admin, dedicated instance, support) — never catalogue read access. So catalogue openness does **not** remove the incentive to prospect universities (a premise the founding team correctly worried about, then resolved).
- **Identity ≠ access** ([AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md)): academic status never gates access. There is **no individual student verification and no student bonus pack** — a student is simply a free user (the free tier is already useful). The academic price advantage is **org-level**: a university / hospital / institute buying PRO seats pays the EDUCATION rate, set by the PO at contract (no per-student `.edu`/ORCID check).
- **Gap this AgDR closes.** OLS had **no consolidated business-model decision record**. The pieces were scattered: [LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) holds the access **mechanism** + pricing data model, [LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) the data licence economics, [AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md) the future payment infra. None recorded the **commercial policy** (what is free vs paid, and why). This AgDR is that record.
- **Separation of concern from LOCAL-0007.** LOCAL-0007 changes when **code** changes (keysets, enums, `effectiveAccessTier`) and is dev-owned / CI-validated. This AgDR changes when **commercial strategy** changes and is founder/PO-owned / PO-validated. Two reasons to change → two AgDRs (the corpus's axis-separation discipline, cf. LOCAL-0001 ⟂ LOCAL-0006 ⟂ LOCAL-0007).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| A — Keep everything readable for free, PRO = LIMS only (pure status quo) | Max acquisition; zero-friction §5 preserved | Does not monetise the value users add on top of the data; leaves the action axis ungoverned |
| B — Gate the catalogue behind proof of enrolment ("scolarité") | Perceived exclusivity | Kills the §5 differentiator; GDPR + manual-review cost; **no moat** (public data); blocks the professionals who make the buying decision; friction is the enemy of the funnel — **rejected** |
| **C — Two-axis gating (data: public/proprietary × action: consume/virality free ⟂ produce/team/scale paid) + value-metric caps + 3-tier pricing ladder (chosen)** | Gates the **real** value (production, collaboration, extraction, proprietary data) without walling public data; preserves the zero-friction hook; matches PLG doctrine (Verna / OpenView); honest about what is and isn't a moat; students kept free as funnel | Requires drawing and maintaining the per-action boundary; some boundaries need telemetry to tune |
| D — Free record cap on the BacDive catalogue (e.g. 500 entries) | Clear upgrade trigger | Useless on BacDive (free in bulk at the source); reads as stingy on the shopfront. **Reserved for the _proprietary_ layer only**, not BacDive |
| E — Anti-screenshot / DRM "capture protection" on the catalogue | — | Technically impossible (analog hole; Netflix-grade DRM fails in Chrome/Firefox); doubly pointless on CC-BY data free at the source — **rejected** |

## Decision

Chosen: **Option C — two-axis gating + value-metric caps + the existing 3-tier pricing ladder**, because:

1. **The moat is the action axis + proprietary data, never public-data rationing.** BacDive is CC-BY and free in bulk at the source; gating it protects nothing. We gate what we **add** (collections, annotation-at-scale, sharing-as-team, export, API) and what we **own** (future OLS-curated/certified data).
2. **PLG-doctrine-aligned (3-question rule).** For each action: (a) drives acquisition/virality → **free** (even sharing — it is a growth loop); (b) builds individual habit/retention → **free** (favorites, personal notes); (c) serves higher-complexity / team / scale / commercial use → **PRO** (fork, team collections, export, API). Sourced to Verna + OpenView.
3. **The line is function, not complexity.** "Share" feels trivial but must stay free (virality); "fork" is technically simple but is PRO (producing your own asset). Direction decides: solo/outbound = free, team/at-scale = PRO.
4. **Value metric as the escape hatch.** Keep an action free but **capped** on a single value-scaling dimension (e.g. number of personal collections), uncapped in PRO — avoids a binary call on every button.
5. **Pricing + billing workflow are canonical here.** The 3-tier ladder (STANDARD €1,500 / EDUCATION €1,050 / BETA €300 per seat/year), the off-platform billing workflow, and the rationale (academic positioning, all-features-included PRO, education differentiation) live in this AgDR; LOCAL-0007 keeps only the `discount` enum as the data-model substrate.
6. **Students stay free (no verification, no bonus pack); the academic advantage is org-level pricing only** — universities pay the EDUCATION rate on PRO seats. Identity ≠ access (LOCAL-0001).
7. **University sales motion intact.** Universities buy the LIMS + institutional features, not catalogue access — open catalogue does not undercut the sale.
8. **Rejected the wall and the DRM** on evidence: scolarité wall (friction kills funnel, no moat, GDPR), anti-capture (technically impossible). The record cap is **reserved for the proprietary layer**, not BacDive.
9. **`meta-policy` + PO validation.** This is an internal product policy; no transverse standard prescribes a SaaS's free/paid map. R44 user-validation gate applies → **validated by the PO (Gabriel Mille, 2026-05-31)**; `executed`.
10. **Boring choice (0 innovation tokens):** value-metric + don't-gate-virality + gate-team/scale is the mainstream PLG recipe; the data-layer split is the standard "public reference vs proprietary value-add" pattern.

### The free / paid map (action axis)

| Action | Free / PRO | Triggering rule |
|---|---|---|
| Browse, search the catalogue | Free | core value / acquisition |
| Favorites (personal) | Free | habit / single-player |
| Personal annotation (private notes) | Free | individual productivity / habit |
| Share (public link to a record/collection) | Free | virality — never gate |
| Create personal collections | Free, **capped** (value metric) | single-player; cap = upgrade trigger |
| Fork / copy a collection, bulk edit | PRO | producing your own asset |
| Shared team collections, co-edit, roles | PRO | team / collaboration-at-scale |
| Shared annotation (team-visible, commented) | PRO | team (vs personal annotation = free) |
| Bulk export / download / API | PRO | data-out at scale (value metric = volume) |
| OLS-proprietary data (verified / certified) | PRO | the moat |

Sharing/fork **mechanics** are governed by [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) / [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md); this AgDR adds the **monetisation gate** on top — distinct axis, distinct AgDR.

### The data-layer map

| Layer | Free / PRO |
|---|---|
| Reading the public catalogue (BacDive, CC-BY) | Free (the shopfront) |
| OLS-proprietary data: verified/certified entries, curated collections _(once we have our own)_ | PRO (the moat) |

## Consequences

- **LOCAL-0007 narrows to the enforcement mechanism** (keysets, `Organization.tier`/`discount` enums, `effectiveAccessTier`, `guestAccess`). Its commercial prose (prices-as-policy, freemium rationale, beta-billing-workflow, Notion/GitHub/Odoo positioning) is **relocated here** to avoid the same facts living in two places. **Sequencing:** the strip of LOCAL-0007 lands when this AgDR is validated (executed) — until then LOCAL-0007 keeps its content (no governance gap), and carries a scope-note pointing here.
- **Paved-road parent: [AgDR-0216](../AgDR-0216-freemium-feature-gating-policy.md)** (authored in sensa-paved-road, mirrored into OLS). It holds the generalisable framework (two-axis gate + value metric + identity→price); this LOCAL is its OLS instance (mirroring AgDR-0213 ⟂ LOCAL-0023).
- **`business-model.md`** ([docs/explanation](../../explanation/business-model.md)) is the human-readable rationale essay; it points to this AgDR as the canonical decision.
- **Resolved defaults** (the framework + decided model answer these; the residuals are calibration trip-wires, not blockers):
  - **Proprietary data** = PRO, **no free cap** — the free vitrine is already BacDive (public). A free teaser of proprietary data is a future marketing micro-choice, not part of v1.
  - **Action boundaries** = favorites + personal annotation **free unlimited** (habit); personal collections **free**, capped later via telemetry only **if** abuse appears (the value-metric escape hatch).
  - **Students** = free users, **no verification, no bonus pack**; academic advantage is the org-level EDUCATION discount only.
- **Trip-wires (re-evaluate when these change):**
  - (a) **Proprietary data arrives** — the "certified = PRO" line activates; until then it is theoretical.
  - (b) **Stripe lands** ([AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md)) — automates tier flips; à-la-carte sur-mesure may add per-capability gating.
  - (c) **Guest/funnel telemetry** — if free-tier usage doesn't convert, revisit the boundary (do not default to walling).
  - (d) **BacDive licence change** — if DSMZ restricts commercial use, the academic-only fallback in [LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) trip-wire (a) becomes the **only** case where data gating is justified.

## Baseline & Deviations

**Baseline:** [Elena Verna — Should your new feature be free or paid?](https://www.elenaverna.com/p/should-your-new-feature-be-free-or) + [OpenView — Freemium Pricing Guide](https://openviewpartners.com/blog/freemium-pricing-guide/) — **Accessed:** 2026-05-31
**Archived:** https://web.archive.org/web/2026/https://openviewpartners.com/blog/freemium-pricing-guide/
**SourceTier:** independent-press
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Data-layer gating | PLG sources focus on feature-gating, say less on data | Adopt the **generic** data-strategy principle: commodity/public data = free acquisition surface (no moat), proprietary data = paid moat | This principle is **generic** (Zillow public-records-free/Zestimate-paid, Bloomberg, GitHub) → it belongs in the paved-road framework. **Only the instances are OLS-specific**: public = BacDive (CC-BY), proprietary = our future curated catalogue |
| Anonymous access | PLG sources assume signup-gated free tier | OLS: real anonymous guest read on the catalogue | The *principle* (low-friction free tier as acquisition) is generic; the OLS-specific part is the §5 positioning bet (no competitor allows anonymous browse) |
| Student handling | GitHub Education: verification unlocks an extras pack | OLS: **no individual student verification, no bonus pack** — students are simply free users; the academic advantage is the org-level EDUCATION discount only | OLS's free tier is already useful to students without any pack; the only academic lever is org-level pricing (university pays less). Avoids GDPR + verification ops for zero added value |

## Artifacts

- This AgDR (**executed** — PO-validated by Gabriel Mille, 2026-05-31)
- [Elena Verna — Should your new feature be free or paid?](https://www.elenaverna.com/p/should-your-new-feature-be-free-or) — independent-press — free/paid decision framework
- [OpenView — Freemium Pricing Guide](https://openviewpartners.com/blog/freemium-pricing-guide/) — independent-press — value-metric + feature-gating
- [GitHub Education Pack](https://education.github.com/pack) — vendor-docs — base-free + verification-unlocks-extras pattern
- [BacDive — About (CC-BY 4.0 + open access)](https://bacdive.dsmz.de/about) — vendor-docs — data is public + freely downloadable (the no-moat fact)
- [Creative Commons BY 4.0](https://creativecommons.org/licenses/by/4.0/) — standards-body — commercial use permitted, no field-of-use restriction
- Related AgDRs:
  - [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) — the access **mechanism** + pricing data model (this AgDR owns the commercial policy on top)
  - [AgDR-LOCAL-0002](AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md) — catalogue data sourcing + CC-BY economics
  - [AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) — identity ≠ access (students)
  - [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) + [AgDR-LOCAL-0023](AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md) — sharing/fork mechanics the monetisation gate sits on
  - [AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md) — future payment infra
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — the LOCAL override mechanism this exercises (net-new)