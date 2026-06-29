---
title: 'Business model — access tiers, pricing, and the freemium rationale'
description: 'Why OLS gives reading and learning away for free and charges for doing things with the data plus the professional lab tools — the economic model in plain terms.'
last_updated: '2026-05-31'
audience: 'architect'
status: 'draft'
agdr_refs:
  [
    'AgDR-0144',
    'AgDR-0216',
    'AgDR-LOCAL-0028',
    'AgDR-LOCAL-0007',
    'AgDR-LOCAL-0001',
    'AgDR-LOCAL-0002',
    'AgDR-LOCAL-0003',
  ]
---

# Business model — access tiers, pricing, and the freemium rationale

> Plain-language explanation of how OLS makes money. No technical background
> required. This is an _understanding_ doc; the **canonical decision** is
> [AgDR-LOCAL-0028](../agdr/local/AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)
> (business model — data/action gating + pricing), with the enforcement
> mechanism in
> [AgDR-LOCAL-0007](../agdr/local/AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md).
> **Status: proposed model, pending team validation.**

## The core principle

**We never charge to _see_ or _learn_. We charge to _do_ — to work with the
data, and to run a real laboratory.**

This is the classic _freemium_ model (Spotify, Notion, Canva): a broad free tier
as the acquisition engine, a professional layer to monetise. The free tier is
not generosity — it is the funnel
([Rework 2026](https://resources.rework.com/libraries/saas-growth/freemium-model-design)).

> 💡 **The simple image: OLS is a "Spotify for science."**

## The free/paid boundary runs along two axes — not "how much data"

The instinct to ration the catalogue is a trap. The reference data (BacDive) is
**CC-BY 4.0 and freely downloadable in bulk at the source** (browse + REST API +
SPARQL + download, all open — verified at
[bacdive.dsmz.de/about](https://bacdive.dsmz.de/about)). Walling it off protects
nothing and would kill our zero-friction differentiator
([avantages-concurrentiels.md §5](avantages-concurrentiels.md)). The real moat is
elsewhere — on two axes:

|                | 🟢 Free (the shopfront)                                                   | 🔵 Paid (PRO)                                                                                            |
| -------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **The data**   | Reading the public catalogue (BacDive)                                    | **OLS-proprietary layer**: verified/certified entries, curated collections _(once we have our own data)_ |
| **The action** | Browse, search                                                            | **Copy/fork into collections, modify, annotate, share, bulk export/download, API**                       |
| **The tools**  | Everyday tools (calendar, messaging, notes, files)                        | **Professional LIMS**: inventory, lab notebook, budget, equipment, quality, SOPs                         |
| **No account** | Guest mode on the catalogue → the zero-friction hook no competitor offers | —                                                                                                        |

👉 **The moat is the _action_ axis plus OLS's _proprietary_ data — never the
rationing of public BacDive data.** This also resolves a key objection: we do not
"certify" BacDive (it is not ours) — we certify **our own** future data. The
catalogue stays the open shopfront; the value we _add_ on top of it is what we
sell.

## Deciding free vs paid on the action axis

The line is **not** "simple action vs advanced action" — it is **what the action
does for the business**. For each action, ask three questions (PLG literature —
Elena Verna, ex-CMO Miro; OpenView freemium guide):

1. **Does it drive acquisition / virality?** (spreads OLS to new people) → **FREE**,
   even if it feels valuable. _"Avoid gating anything that slows down virality or
   habit building"_ ([Elena Verna](https://www.elenaverna.com/p/should-your-new-feature-be-free-or));
   _"free users are very viral for other free users"_
   ([OpenView](https://openviewpartners.com/blog/freemium-pricing-guide/)).
2. **Does it build habit / individual retention?** (single-player core value,
   personal organisation) → **FREE**. _"Keep core individual use features free."_
3. **Does it serve a higher-complexity / team / scale / commercial use?** → **PAID**.
   _"Features targeted at higher complexity use cases should be put in paid
   plans"_; gating is on **individual vs team** use.

**The value metric (escape hatch).** Rather than a binary free/paid call on every
feature, keep an action free **but capped** on a single dimension that scales with
the value received (e.g. number of personal collections), and uncap it in PRO.
_"Pick the wrong value metric and you're headed straight for disaster"_ (OpenView).

| Action                                          | Free / Pro          | Triggering rule                                            |
| ----------------------------------------------- | ------------------- | ---------------------------------------------------------- |
| Browse, search                                  | 🟢 Free             | core value / acquisition                                   |
| **Favorites** (personal)                        | 🟢 Free             | habit, single-player — gating it is petty                  |
| **Personal annotation** (private notes)         | 🟢 Free             | individual productivity, habit                             |
| **Share** (public link to a record/collection)  | 🟢 Free             | **virality** — never gate this                             |
| Create personal collections                     | 🟢 Free, **capped** | single-player ok; the cap = upgrade trigger (value metric) |
| **Fork/copy** a collection, bulk edit           | 🔵 Pro              | producing your own asset (higher-complexity)               |
| **Shared team collections, co-edit, roles**     | 🔵 Pro              | team / collaboration-at-scale                              |
| **Shared annotation** (team-visible, commented) | 🔵 Pro              | team (vs personal annotation = free)                       |
| **Bulk export / download / API**                | 🔵 Pro              | data-out at scale (value metric = volume)                  |
| **OLS-proprietary data** (verified/certified)   | 🔵 Pro              | the moat                                                   |

👉 **Key nuance on _share_ and _annotate_:** it is not "free OR pro" — it depends
on **direction**. _Outward / for-yourself = free_ (virality + habit); _within a
team with roles = pro_ (collaboration-at-scale). The solo/outbound version is
free, the team/at-scale version is paid. The fork/visibility mechanics
themselves are defined in
[AgDR-0213](../agdr/AgDR-0213-resource-sharing-visibility-fork-model.md) /
[AgDR-LOCAL-0023](../agdr/local/AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md);
this section adds the **monetisation gate** on top of them.

## How we bill (today)

No automated card payment yet: we sign each lab customer manually. The per-seat
price depends on the customer type (the `Organization.discount` axis); access is
the binary `Organization.tier` = `FREE` / `PRO` (see
[AgDR-LOCAL-0007](../agdr/local/AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)).

| Customer type                           | Price / seat / year                 |
| --------------------------------------- | ----------------------------------- |
| Private companies                       | €1,500                              |
| **Universities, hospitals, institutes** | **€1,050** (reduced education rate) |
| Beta testers / early partners           | €300                                |

👉 All paying customers get the same access. Only the **price** changes with the
profile.

## What about students?

- **Access: same as everyone else.** Identity never gates access — the principle
  is locked in
  [AgDR-LOCAL-0001](../agdr/local/AgDR-LOCAL-0001-user-role-academic-enum.md)
  (_identity ≠ access_).
- **A student simply doesn't pay** — the free tier (catalogue + everyday tools)
  is already useful. There is **no student verification and no student bonus
  pack**; the free product _is_ the advantage.
- **The only academic lever is org-level pricing.** A university / hospital /
  institute buying PRO seats pays the reduced **EDUCATION rate** (set by the PO
  at contract). No per-student `.edu`/ORCID check.
- **Universities are sold the LIMS + institutional features** (SSO, admin,
  dedicated instance, support), not catalogue access — so the incentive to
  prospect them is intact regardless of how open the catalogue is.

## What we deliberately do NOT do (and why)

- ❌ **"Proof of enrollment" wall on the catalogue.** Kills the zero-friction
  differentiator, adds GDPR/ops cost, creates no moat (public data), and blocks
  the professionals who actually make the buying decision. Friction is the enemy
  of the top of the funnel
  ([Appcues](https://www.appcues.com/blog/free-to-paid-conversion)).
- ❌ **Anti-screenshot / DRM "capture protection".** Technically impossible (the
  "analog hole" — content must render to be read, so it can be captured); even
  Netflix-grade DRM fails in Chrome/Firefox
  ([DoveRunner](https://medium.com/pallycon/how-netflix-protects-contents-part-2-33c1b60002a3),
  [BuyDRM](https://go.buydrm.com/thedrmblog/preventing-screen-recording-with-drm-balancing-security-and-user-experience)).
  Doubly pointless for CC-BY data already free at the source.
- ◐ **Free record cap (e.g. 500 entries).** Held in reserve for the
  _proprietary_ layer; useless on BacDive (available for free at the source
  anyway).

## The golden rule

> "Student / academic" status moves the **price** (the org-level education
> discount), never the **access** — an individual student simply doesn't pay.
> And we gate **what we add** to the data — never the reading of public reference
> data.

## In summary (for a partner or investor)

OLS is **a Spotify for science**. Reading and learning are free for everyone (the
acquisition engine); we monetise **producing at team/scale** (fork, team
collections, shared annotation, bulk export, API), the **OLS-proprietary data**,
and the **LIMS** — while favorites, personal annotation and sharing stay free
(habit + virality). Universities pay less than companies; an individual student
simply doesn't pay, and is never gated on access.

## Caveat: catalogue data licensing

Today's catalogue data comes from BacDive (DSMZ, Germany), CC-BY 4.0. The CC-BY
licence permits commercial use with attribution (it is **not** academic-only) — but
that is not the whole picture, and two caveats must be carried before general
availability (PO-owned): **(R1)** the DSMZ about page _additionally_ asks commercial
users to "contact us", and OLS is a commercial entity; **(R2)** the EU Database
Directive 96/9/EC Art.7 _sui-generis_ right — separate from copyright and surviving
the CC-BY licence — covers bulk-loading the ~90k-strain dump. Build-phase
implementation is authorised now; the DSMZ email + a sui-generis sign-off are deferred
to the legal pre-GA pass. Detail in
[AgDR-LOCAL-0002](../agdr/local/AgDR-LOCAL-0002-munin-atlas-canonical-reference-sources.md)
(trip-wire a, §Decision pt.11). Note the **virology** catalogue sources
([AgDR-LOCAL-0044](../agdr/local/AgDR-LOCAL-0044-munin-atlas-virology-catalog-sources-and-ictv-viral-strain-schema.md))
carry **no** equivalent commercial gate (CC0 / CC-BY / US-gov public domain).
