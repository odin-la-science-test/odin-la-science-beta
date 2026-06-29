---
title: 'Competitive advantages of OLS'
description: 'Positioning rationale — why OLS is the trustworthy all-in-one for life science in the AI age.'
last_updated: '2026-06-12'
audience: 'architect'
status: 'draft'
agdr_refs:
  [
    'AgDR-0144',
    'AgDR-0136',
    'AgDR-0206',
    'AgDR-0237',
    'AgDR-LOCAL-0029',
    'AgDR-LOCAL-0038',
    'AgDR-LOCAL-0039',
    'AgDR-LOCAL-0043',
    'AgDR-LOCAL-0010',
    'AgDR-LOCAL-0028',
    'AgDR-LOCAL-0041',
  ]
---

# Competitive advantages of OLS

> **Audience guardrail (AgDR-LOCAL-0041).** OLS serves **French-native academic
> researchers, accessible-LIMS labs, and SMEs** — _not_ regulated pharma. Its
> data-integrity story is **academic/SME grade**: aligned with ALCOA+ / ISO 17025
> principles, **not** full pharma 21 CFR Part 11 e-signature compliance. This page
> never claims the latter.

**The one-line thesis:** OLS is a new category — the **trustworthy all-in-one for
life science in the AI age**. The unified platform is the base; the **AI-trust layer**
is why it wins.

## The problem

Two problems, not one.

**1. The science stack is fragmented.** A student or researcher juggles a learning
platform (AMBOSS, Osmosis, course PDFs), a LIMS to run the lab (LabWare, STARLIMS —
expensive, consultant-installed), scattered tools (GraphPad for stats, Excel for
inventory, Zotero for the bibliography, a paper notebook for the bench) and a chat
channel (WhatsApp, email). Nobody brings these together.

**2. The AI wave broke trust in the scientific record.** Generative AI is flooding the
lab, and it created questions the old tools cannot answer:

- _Where did my data go?_ Consumer AI assistants ship your prompts — strains, results,
  unpublished work — to clouds that may store them outside the EU or train on them.
- _Who actually did this — a human or a machine?_ When AI drafts, summarises and edits,
  a record that cannot keep AI from masquerading as a human author is no longer
  trustworthy evidence.
- _Can I trust the log at all?_ A mutable history that an admin (or a bug) can silently
  rewrite proves nothing in a review.

OLS answers both: it unifies the stack **and** wraps it in an **AI-trust layer** — the
part competitors do not have.

---

## The headline: the AI-trust layer

This is the strategic differentiator for the AI age. OLS is built so that adding AI to a
lab makes the record _more_ trustworthy, not less. Three pillars — **two shipped today,
the third (explicit AI-action journaling) landing next.**

### 1. A tamper-evident, immutable audit trail _(shipped)_

Every state-changing action is recorded in an **append-only, hash-chained audit log**
([AgDR-0136](../agdr/AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)). It is
enforced at the database level: a trigger rejects every `UPDATE` and `DELETE`
regardless of the caller's role, and each row is chained to the previous one with a
SHA-256 `prev_hash`/`row_hash`, so any deletion or after-the-fact edit **breaks the
chain and is detectable** (a `verifyChain` walk re-checks it). The record is
_Attributable_ (who) and _Contemporaneous_ (timestamped at the action) — the ALCOA+
properties that matter for an ISO 17025-style review, at academic/SME grade.

### 2. Human provenance, by construction _(shipped — with explicit AI journaling next)_

Every audited action is attributed to a **human, guest, or system actor**, and OLS's AI
is **architecturally barred from being that actor**: it navigates and drafts, but the
audited lab action is always fired by a human through the normal permission-guarded
control — and that human-initiated act is what gets logged
([AgDR-LOCAL-0029](../agdr/local/AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md)).
So _who did this?_ is, for any action of record, **a human — by construction, not by
post-hoc inspection. An AI can never masquerade as a human author.**

On the near-term roadmap: a dedicated **AI actor type** that journals every
AI-_proposed_ draft (with the model id) before a human accepts it, so AI assistance is
itself part of the immutable record
([AgDR-0237](../agdr/AgDR-0237-auditable-ai-action-provenance-and-human-signoff-mechanism.md)
/ [AgDR-LOCAL-0043](../agdr/local/AgDR-LOCAL-0043-auditable-ai-action-provenance-and-human-signoff.md)).
That extension is decided and being implemented — not yet shipped.

### 3. EU-sovereign AI that assists, and never acts alone _(shipped mechanism, feature-flagged)_

When OLS uses AI, it uses a **self-hosted, EU-sovereign model** — French-native Mistral
served via Ollama behind a LiteLLM gateway
([AgDR-0206](../agdr/AgDR-0206-ai-text-correction-languagetool-over-llm-gdpr-aware.md)).
The AI surfaces are **feature-flagged** (kill-switch per
[AgDR-0148](../agdr/AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md);
text correction is off by default until self-hosted inference latency is validated) —
so what follows is the **architecture they ship behind**, not a claim that the assistant
is on for every user today. Three guarantees make that AI safe for science:

- **The AI never executes.** It corrects text and translates a natural-language request
  into _one of your already-authorised commands_; the application re-enforces authority
  server-side and runs the command through the normal permission checks. The model is a
  translator, never the authority — it cannot decide to do anything.
- **An audited lab action always needs a human.** The assistant may help you _navigate_
  to an action, but it never auto-executes one; the human-initiated, permission-guarded
  control still fires, and the act is logged for ISO/IEC 17025 observability.
- **Inference stays inside the EU boundary.** A server-authoritative allowlist refuses
  any non-EU model before a call is made, and an egress filter
  ([AgDR-LOCAL-0029](../agdr/local/AgDR-LOCAL-0029-ai-ask-mode-confirm-gate-and-egress-binding.md))
  lets only **your query plus public module-catalogue metadata** cross the boundary —
  cross-user data, proprietary curated data, and record content never do. Customer text
  is not sent to a third-party cloud, and because the model is self-hosted it is never
  used to train a vendor's model.

> **We do not replace your scientists.** OLS's AI removes friction (spelling,
> navigation, lookup); the scientist still decides, signs, and is recorded as the
> author. The promise is a _trustworthy_ record of human science, assisted by AI — not
> science done by AI.

---

## The base: one platform instead of ten tabs

The AI-trust layer sits on a genuinely unified product — itself a differentiator no
competitor matches. Three segments, three jobs it does:

- **The FR-academic researcher** hires OLS to _stop juggling ten tabs_ — learn, run the
  bench, and coordinate in one place.
- **The accessible-LIMS lab** hires OLS for _LIMS essentials a university can actually
  adopt_ — traceability, audit trail, quality control — without an enterprise project.
- **The SME** hires OLS for _traceability and EU sovereignty without a consultant or a
  pharma budget._

### Unified platform (learning + lab + tools)

Competitors do **only one** of these jobs:

| Category         | Examples                                                       | What they do NOT do                                                                                                |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Learning         | AMBOSS, Osmosis, Lecturio                                      | No lab management, no tools                                                                                        |
| LIMS / ELN       | LabWare, STARLIMS (legacy LIMS) · Benchling (modern cloud ELN) | No learning; legacy = on-prem, consultant-led, pharma-priced; Benchling = R&D/biotech-focused, individual-anchored |
| Scientific tools | GraphPad, SnapGene, Zotero                                     | Single-purpose, no integration between them                                                                        |

OLS does all three. A student learns bacteriology, manages inventory, calculates a
dilution, and coordinates with their team — without switching tabs.

### Modules à la carte

You enable only the modules you need — no monolithic bundle. Today's shipped set covers
**Atlas** (bacteriology, mycology), **Lab** (inventory, equipment, locations, lab
notebook, cell cultures, microplates, budget), **Tools** (dilution / buffer /
molar-mass / optical-density calculators, cell counting, phylogeny) and **Quality**
(reviewer-approval validation, out-of-specification alerts, versioned SOPs); the
catalogue spans **40+ planned modules** across the full scientific workflow.

### The lab owns its work, not the individual

Lab records and the collections that group them are **owned by the organisation**, with
the creator kept as attribution
([AgDR-LOCAL-0038](../agdr/local/AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md)).
When a student or postdoc leaves, their work stays with the lab and the audit trail
stays intact — the orphaning that user-anchored ELNs (including Benchling's
individual-anchored records) patch with manual transfers never happens here. This is the
data-governance foundation the trust layer rests on.

### Accessible LIMS vs enterprise LIMS

Legacy enterprise LIMS (LabWare, STARLIMS) are typically five figures a year and up for
the deployments they target, need consultants to install, and are built for large
pharma. Modern cloud ELNs (Benchling) have excellent UX but are R&D/biotech-focused with
individual-anchored records. OLS delivers the LIMS essentials a university lab or an SME
can actually adopt — sample traceability, the immutable audit trail above, quality
control (reviewer-approval validation with separation of duties, out-of-specification
alerts, versioned SOPs per
[AgDR-LOCAL-0010](../agdr/local/AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md)),
stock management — alongside learning, org-owned records, EU self-hosting, and a
French-native interface.

### French-native, with zero-friction discovery

No platform combines a **French-native learning + lab** experience for life science. The
big learning platforms (AMBOSS, Osmosis, Lecturio) are English-first with partial
localization; the French national reference (SIDES/UNESS) is an exam/MCQ platform, not a
unified lab + learning workspace. OLS is French-native with built-in i18n for
international reach. And a visitor can **explore the free modules with a real anonymous
session** — not a marketing landing page — so discovery costs nothing. The free tier is
the acquisition surface (public reference data, browse, share); team collaboration,
production at scale, and data extraction are PRO
([AgDR-LOCAL-0028](../agdr/local/AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)).

### Data sovereignty, end to end

Many cloud LIMS and learning platforms default to non-EU hosting or are operated by
US-headquartered vendors subject to the US CLOUD Act — a Chapter-V transfer question a
European lab must assess case by case (Schrems II). **OLS removes the question by
construction:** self-hosted on EU infrastructure, with an EU-sovereign model (above), so
_neither_ the data _nor_ the AI crosses the EU boundary. Labs that want to will be able
to run their own instance on their own servers — full control, no third-party dependency.

---

## What we deliberately do not claim

Honesty is part of the trust pitch. At its current grade OLS does **not** ship
pharma-grade **21 CFR Part 11 regulated electronic signatures** — that is a decided but
not-yet-shipped roadmap item
([AgDR-LOCAL-0039](../agdr/local/AgDR-LOCAL-0039-regulated-electronic-signatures-ols-records.md)).
Its quality stack is ISO 17025 / ISO 9001 / FDA-OOS-_aligned_ at **academic/SME grade**
([AgDR-LOCAL-0041](../agdr/local/AgDR-LOCAL-0041-customer-needs-market-fit-conformance-rubric.md)).
A lab that must meet full pharma compliance today should know that is on the roadmap, not
shipped. We would rather under-claim and be trusted than over-claim and be audited out.

---

## In summary

OLS is not "a better AMBOSS" or "a cheaper LIMS". It is a **new category**: the
**trustworthy all-in-one for life science in the AI age** — learning, lab management, and
tools in one modern interface, wrapped in an AI-trust layer (immutable audit trail,
human-by-construction provenance, EU-sovereign AI that assists but never acts alone) that
no competitor offers. We make the record of human science trustworthy while AI makes it
faster — we do not replace the scientist.
