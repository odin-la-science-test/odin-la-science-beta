---
id: AgDR-0198
timestamp: 2026-05-27T07:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: proposed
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
    checklist: fragments/checklists/legal-consent-documentation.md
---

# Legal & consent documentation stack — LCEN legal notice + RGPD Art. 13/14 privacy notice + ePrivacy Art. 82 cookie consent + Loi Toubon French-authoritative, with versioned acceptance tracking

> In the context of a French SaaS's public-site legal duties (LCEN, RGPD Art. 13, ePrivacy Art. 82, Loi Toubon), I decided a French-authoritative legal-doc and first-party consent stack with versioned, demonstrable acceptance, to achieve CNIL-audit-ready compliance, accepting upfront drafting and review.

## Context

- A French SaaS website has hard legal obligations distinct from the internal data-lifecycle covered by [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md): a published **legal notice** (mentions légales, LCEN), **Terms of Service** (CGU), a **privacy notice** (RGPD Art. 13/14 transparency), a **cookie policy + consent banner** (ePrivacy Art. 82 / French Loi Informatique & Libertés). None of these are covered by 0133 (data lifecycle) or [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) (security).
- Non-compliance is enforced and expensive: absent legal notice = up to €75 000 + 1 year (LCEN); non-conformant cookie consent = CNIL simplified-procedure fines (the CNIL auto-detects via crawlers).
- **Language is constrained by law**, not preference: the Loi Toubon makes French mandatory and **authoritative** for consumer-facing legal documents of a French entity (an English translation may be provided but the French version prevails). This is a documented exception to the English-canonical default of [AgDR-0002](AgDR-0002-english-as-canonical-language.md).
- Consent must be **demonstrable** (RGPD Art. 7(1)): a SaaS must be able to prove, per user, what was consented to and when — which requires versioned documents and an acceptance record, i.e. a technical mechanism, not just static pages.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Full legal-doc + consent stack** (4 documents + a minimal first-party consent mechanism + versioning + acceptance log), French-authoritative | Covers every LCEN/RGPD/ePrivacy/Loi-Toubon obligation; demonstrable consent (Art. 7(1)); first-party = no third-party tag/data leak; €0 vendor | Upfront content drafting + consent-plumbing; periodic legal review needed |
| Generic "legal generator" output only, no consent mechanism | Fast | CNIL warns generic boilerplate is non-compliant; no consent proof; no cookie banner = Art. 82 breach |
| Defer all legal docs until GA | 0 effort now | Public beta with real users + no legal notice/consent = immediate LCEN + CNIL exposure |
| Third-party CMP SaaS (OneTrust/Didomi/Axeptio) from day one | Turnkey banner + TCF | Cost + a new sub-processor + third-party script/data flow for a pre-revenue beta = premature |

## Decision

Adopt a **first-party legal & consent documentation stack**, **because** it satisfies every French/EU obligation with demonstrable consent, no third-party data flow, and €0 vendor cost, while staying upgradeable to a full CMP later.

1. **Document set** (published, linked in the footer): **legal notice** (mentions légales — LCEN identification), **Terms of Service** (CGU), **privacy notice** (RGPD Art. 13/14 transparency), **cookie policy** (purposes + durations + recipients). Each document's mandatory content is enumerated in the verification checklist.
2. **Language**: **French is authoritative** (Loi Toubon) for all consumer-facing legal documents; an English translation is optional-secondary and rendered through the existing i18n stack ([AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md), `legal.*` keys). Internal regulatory artefacts (the RGPD register, DPIAs from 0133) stay French for CNIL-readiness — the documented Loi-Toubon/CNIL exception to AgDR-0002.
3. **Consent mechanism** (first-party, minimal): a cookie banner with **refuse-as-easy-as-accept**, a preference centre, and a **consent record** (subject / purpose / document-version / timestamp / withdrawal) so consent is **demonstrable** (RGPD Art. 7(1)) and withdrawable as easily as it was given. No non-exempt tracker fires before consent. A full open-source CMP (`68publishers/consent-management-platform`) is the documented upgrade path when scale demands it.
4. **Versioning + acceptance tracking**: every legal document carries a version + date + changelog; ToS/privacy acceptance is logged (subject / version / timestamp), so a version bump can re-prompt and the record proves which version each user accepted.
5. **Sourcing**: content is self-drafted from official models (CNIL templates, service-public guidance) for beta, with **lawyer review before GA** (a documented trip-wire, not a blocker for beta).

## Consequences

- Audit-ready posture for LCEN + RGPD Art. 13/14 + ePrivacy Art. 82 + Loi Toubon; CNIL crawler exposure removed; consent provable per Art. 7(1).
- First-party consent = no third-party tag manager, no extra sub-processor, no client-side data leak — coherent with the privacy-by-design stance of 0133.
- **Tradeoffs**: upfront drafting of four documents + the consent plumbing; the content needs **periodic human legal review** (hence tier-3, not a mechanical gate) and **lawyer review before GA**.
- **Trip-wires**: adopt a full CMP (68publishers / OneTrust / Didomi) if third-party trackers or TCF/IAB are introduced; revisit jurisdiction scope (CCPA notice, etc.) if non-EU markets are targeted; escalate to mandatory DPO per 0133 Art. 37 triggers.
- Token budget: **0** innovation tokens — mandatory legal frameworks + first-party plumbing on the already-adopted stack.

## Baseline & Deviations

**Baseline:** [CNIL — Information des personnes et transparence (RGPD Art. 13/14)](https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence) + [RGPD Art. 13](https://gdpr-info.eu/art-13-gdpr/) / [Art. 7](https://gdpr-info.eu/art-7-gdpr/) + [CNIL — règles cookies (ePrivacy Art. 82)](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies) + LCEN + Loi Toubon — **Accessed:** 2026-05-27
**Archived:** https://web.archive.org/web/20260425154506/https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Document set | LCEN mandates identification; RGPD Art. 13/14 mandates a transparency notice; ePrivacy Art. 82 mandates cookie consent — no prescribed file layout | Four published documents (legal notice / ToS / privacy notice / cookie policy) linked in the footer, structured per the checklist | Operationalises the scattered obligations as a concrete, reviewable document set |
| Consent mechanism | RGPD Art. 7 + CNIL recommendation: free/specific/informed/unambiguous, demonstrable, withdrawable, refuse-as-easy-as-accept — no prescribed implementation | First-party banner + preference centre + `consent_record` (subject/purpose/version/timestamp) | Codifies "demonstrable" (Art. 7(1)) without a third-party CMP/data flow for beta; 68publishers documented as upgrade path |
| Language | Loi Toubon: French mandatory + authoritative for consumer docs of a French entity; translations permitted | French authoritative + optional EN via i18next; internal regulatory artefacts French | Documented exception to AgDR-0002 (English-canonical) — French is a legal obligation here, not a preference |
| Versioning / acceptance | RGPD Art. 7(1) "be able to demonstrate consent"; no prescribed scheme | Version + date + changelog per document; ToS/privacy acceptance logged (subject/version/timestamp) | Makes per-user, per-version consent provable and re-promptable on bump |
| Authoring | CNIL publishes models; no obligation on who drafts | Self-drafted from CNIL/official models for beta; lawyer review before GA (trip-wire) | Pragmatic for a pre-revenue beta while keeping a documented path to legal sign-off |

## Artifacts

- Verification checklist: `fragments/checklists/legal-consent-documentation.md`
- User-facing document templates: `templates/docs/legal/{mentions-legales,cgu,politique-confidentialite,politique-cookies}.template.md`
- Consent scaffold templates: `templates/backend/apps/api/src/modules/consent/consent-record.prisma.snippet` + `templates/frontend/apps/web/src/components/consent/cookie-consent-banner.tsx`
- Internal regulatory templates (shared with AgDR-0133): `templates/docs/privacy/{registre-traitements,dpia,subprocessors}.template.md`
- Complements: [AgDR-0133](AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) (data lifecycle), [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) (security), [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (i18n), [AgDR-0002](AgDR-0002-english-as-canonical-language.md) (language — documented exception)

External sources:

- [CNIL — Information des personnes et transparence (RGPD Art. 13/14)](https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence)
- [CNIL — Les règles à suivre pour les cookies (ePrivacy Art. 82)](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies)
- [RGPD Art. 13 — Information to be provided](https://gdpr-info.eu/art-13-gdpr/)
- [RGPD Art. 7 — Conditions for consent](https://gdpr-info.eu/art-7-gdpr/)
- [service-public.gouv.fr — Mentions obligatoires sur un site internet (LCEN)](https://entreprendre.service-public.gouv.fr/vosdroits/F31228)
- [EDPB — Guidelines 05/2020 on consent](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-052020-consent-under-regulation-2016679_en)
- [Légifrance — Loi n° 94-665 du 4 août 1994 (Loi Toubon)](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000349929/)
