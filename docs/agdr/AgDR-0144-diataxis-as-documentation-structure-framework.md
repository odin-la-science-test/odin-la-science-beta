---
id: AgDR-0144
timestamp: 2026-05-07T05:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: docs/
---

# Diataxis as mandated documentation structure framework for internal developer/operator docs (external customer docs + in-app help = separate AgDRs)

> In the context of a paved-road needing a documentation-structure framework for internal dev/ops docs, where Diataxis four-mode taxonomy is adopted by Django, Cloudflare, NumPy, I decided to mandate Diataxis as the documentation structure framework, to achieve mode-clarity per doc page and contributor discipline, accepting per-mode rigidity vs free-form docs.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Documentation-structure frameworks evaluated before adopting Diataxis:

- **Diataxis** (<https://diataxis.fr/>) — four-mode taxonomy (Tutorials / How-to / Reference / Explanation); adopted by Django, Cloudflare, Numpy.
- **DITA (Darwin Information Typing Architecture)** (<https://www.oasis-open.org/committees/dita/>) — XML-based topic-typed authoring; heavyweight; enterprise tech-writing scope.
- **C4 Model** (<https://c4model.com/>) — architecture documentation specifically (Context/Container/Component/Code); orthogonal to product/dev docs.
- **Write the Docs handbook** (<https://www.writethedocs.org/guide/>) — best-practices guide; not a structural taxonomy.
- **Google Developer Documentation Style Guide** (<https://developers.google.com/style>) — style-focused, not structure-focused.

Verdict: Diataxis is the only lightweight four-mode taxonomy that maps cleanly to dev-docs (Tutorials for onboarding, How-to for recipes, Reference for API/CLI, Explanation for architecture rationale).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Mandate Diataxis (internal docs) + hygiene rules + site generator deferred + internal/external split** | Diataxis = sole formalized framework for structured developer docs (Cloudflare/Django/Python/NumPy/FastAPI/Canonical/OpenAI/LangChain enterprise OSS adopters); multi-team scaling needs formal structure not ad-hoc; AI agent quadrant taxonomy consumption; OLS continuity; concrete hygiene rules complement (frontmatter, co-location, llms.txt, OpenAPI auto-gen); paved-road template gives structure not chaos | "Linear/Vercel/PostHog don't use Diataxis" critique resolved by scoping to internal developer docs (NOT external product docs); some forced-fit risk in 4 quadrants (mitigated by flexibility within quadrants) |
| Diataxis as optional inspiration only (prior verdict) | Less prescriptive | Conflated "real B2B SaaS use Diataxis?" (no, ad-hoc) with "Diataxis is boring framework?" (yes); leaves paved-road template without structure mandate; chaos at multi-team scale |
| Custom paved-road structure (invented) | Tailored fit | Reinvents Diataxis poorly; loses enterprise OSS framework continuity; cargo-culting in reverse |
| No documentation rules at all (ad-hoc) | Maximum flexibility | Doc rot guaranteed in fast-moving B2B SaaS; chaos at multi-team scale; AI agents struggle with ad-hoc structure |
| Vendor SaaS docs platform (GitBook, Mintlify, Document360) | Polished UX | Paid SaaS clash AgDR-0003 free-self-host; vendor lock-in; site generator concern (deferred trip wire) |

## Decision

Chosen: **Mandate Diataxis as documentation structure framework for internal developer/operator docs + mandatory hygiene rules + site generator deferred + explicit internal vs external docs split**, because:

1. **Choose Boring Technology framework rigorously applied** — for the question "what is the boring framework for structured developer documentation?", **Diataxis is the unambiguously boring standard** with no formalized alternative competitor (Cloudflare, Django, Python core, NumPy, FastAPI, Canonical, OpenAI, LangChain = enterprise OSS adopters; referenced standard by Write the Docs community).
2. **Right comparison is formal framework vs ad-hoc structure**, NOT "Diataxis vs alternative framework". Linear/Vercel/PostHog use ad-hoc feature-grouped (no formal framework); Cloudflare/Django/Python/OpenAI use Diataxis (formal framework). Our paved-road template = production-grade developer docs context, closer to enterprise OSS framework docs than ad-hoc product docs.
3. **Multi-team scaling requires formal structure** — ad-hoc grows into chaos at >5 contributors per repo; paved-road template MUST give structure not leave projects in chaos.
4. **AI agents (AgDR-0157) consume structured 4-quadrant taxonomy better than ad-hoc** — Diataxis quadrant labels in frontmatter give clear semantic anchors when navigating large doc sets.
5. **Glyph 2024 boundary tokens correctly applied** — Diataxis stays within Markdown + standard documentation ecosystem (zero new infrastructure); concrete hygiene rules stay within GitHub + AgDR ecosystems already committed.
6. **OLS continuity** — OLS uses Diataxis structure (`tutorials/`, `how-to/`, `reference/`, `explanation/`, plus `conformite/`); paved road keeps continuity (correcting prior verdict that incorrectly diverged).
7. **Internal vs external docs split** — internal `/docs` (markdown, ADR/AgDR, runbooks) MANDATES Diataxis; external customer-facing docs site is OUT of scope v1 (deferred trip wire — when needed, projects choose Diataxis OR ad-hoc feature-grouped per product context).
8. **Adversarial valid critiques addressed by scoping** — "forced-fit collapse on B2B SaaS product docs" critique applies to external product docs (out of scope), not to internal developer docs; "AI agents prefer flat Markdown" critique is wrong (AI agents consume structured taxonomy better when navigating large doc sets).
9. **Concrete hygiene rules complement Diataxis structure** — frontmatter schema (mandatory), co-location convention, `llms.txt` (Answer.AI / Jeremy Howard 2024 AI standard), OpenAPI→reference auto-gen via Redocly, doc rot prevention via `last_updated` CI check.
10. **Site generator deferred to trip wires** — adopt Docusaurus / Astro Starlight when external customer-facing docs site genuinely needed (typically post-PMF when first paying enterprise customers ask for branded docs portal).
11. **Eliminations**: Diataxis as optional inspiration only (prior verdict — biased by conflating two questions, leaves paved-road without structure mandate); No rules at all (doc rot pre-SOC 2 disaster); Vendor SaaS docs platform (paid + lock-in clash AgDR-0003); Custom paved-road structure (reinvents Diataxis poorly).
12. **Zero McKinley innovation token spent** — Diataxis is sole formalized framework with broad enterprise OSS adoption; concrete hygiene rules within already-committed ecosystems.

## Consequences

### Repo `/docs` structure (internal, paved-road default)

```
docs/
├── agdr/ # AgDR (immutable decision records, AgDR-0001 to N)
├── runbooks/ # Operational procedures (deploy, rollback, incident response)
│ ├── deploy.md
│ ├── rollback.md # AgDR-0109 deployment promotion
│ └── incident-response.md
├── how-to/ # Task-oriented guides (Diataxis quadrant, mandated)
│ ├── add-new-feature.md
│ └── add-new-tenant.md
├── reference/ # Auto-generated where possible
│ ├── api/ # Generated from OpenAPI via redocly
│ └── architecture/ # C4 diagrams (future AgDR)
├── explanation/ # Conceptual docs (architecture rationale, design decisions)
└── llms.txt # AI agent navigation (Answer.AI / Jeremy Howard 2024 standard)
```

### Documentation hygiene rules (mandatory)

**Frontmatter schema** for all `.md` files in `docs/`:

```yaml
---
title: "Page title"
description: "Short description for SEO + AI consumption"
last_updated: "2026-05-07"
audience: "developer | operator | architect" # who reads this
status: "draft | review | published"
agdr_refs: ["AgDR-0135", "AgDR-0119"] # cross-references (optional)
---
```

Enforced via custom Markdown linter in CI (e.g., `markdownlint-cli` + custom rule, or `remark-frontmatter` validation).

**Co-location convention**: source-adjacent `.md` files for module-specific docs (e.g., `src/auth/AUTH.md`); paved-road template scaffolds these.

**`llms.txt` auto-generation**: paved-road CI generates `llms.txt` from frontmatter `title` + `description` + URL — provides AI agent navigation per the Answer.AI / Jeremy Howard 2024 standard.

**OpenAPI → reference auto-gen**: `redocly cli build-docs openapi.yaml -o docs/reference/api/index.html` in CI; commit generated reference to `docs/reference/api/`.

**ADR/AgDR pattern**: AgDR is the boring decision-record framework (already adopted via AgDR-0001 + AgDR-0004); `docs/agdr/` is the immutable log.

**Doc rot prevention**: `last_updated` frontmatter required; CI fails on docs >12 months stale without update flag.

### Diataxis MANDATED for internal developer/operator docs

Every paved-road project organizes internal `/docs` per Diataxis 4-quadrant framework:

- **`docs/tutorials/`** — learning-oriented (onboarding flows, "build your first feature" walkthroughs)
- **`docs/how-to/`** — task-oriented (specific procedures: "how to add a new tenant", "how to rotate a secret")
- **`docs/reference/`** — information-oriented (auto-generated API reference, configuration tables, CLI docs)
- **`docs/explanation/`** — understanding-oriented (architecture rationale, design decisions context referencing AgDRs)

Plus paved-road-specific:
- **`docs/agdr/`** — AgDR immutable decision records (already established AgDR-0001)
- **`docs/runbooks/`** — operational procedures (deploy, rollback, incident response — overlaps with `how-to/` but kept separate for ops emphasis)

**Flexibility within quadrants** — module-specific `.md` files in source-adjacent locations (`src/auth/AUTH.md`) categorized by docstring section header, not necessarily file location. Diataxis is the structure framework; co-location is complementary.

### Internal vs external docs split

| Concern | Internal (`/docs` in repo) | External (`docs.product.com`) |
|---------|----------------------------|-------------------------------|
| Audience | Developers + ops + architects | Customers + integrators |
| Format | Markdown + GitHub rendering | Site generator (deferred trip wire) |
| i18n | Optional (English default) | Required if international customers |
| SEO | Not concern | Required |
| Search | GitHub search sufficient | Algolia / built-in required |
| Versioning | Git history sufficient | Multi-version required if API breaking changes |
| Cadence | Per-PR updates | Per-release updates |

**Paved-road v1**: internal `/docs` only. External customer-facing docs site adopted at trip wire (first paying enterprise asks for branded docs portal OR public API consumed by external developers).

### Site generator trip wires (deferred decision)

Adopt site generator when ANY of:
1. **Public API** consumed by external developers — needs polished reference docs
2. **First paying enterprise customer** asks for branded documentation portal
3. **i18n customer-facing docs** required (multiple language markets)
4. **SEO traffic** to documentation becomes acquisition channel

When trip wire fires, evaluate at that moment :
- **Astro Starlight** (lightweight, MD-first, AI-friendly, Tailwind compat per AgDR-0042, native i18n)
- **Docusaurus** (largest plugin ecosystem, versioned docs built-in, used by Supabase/Prisma)
- **Nextra** (Next.js-based, used by Turborepo/SWR)
- Document choice in dedicated future AgDR

### AI agent integration

- `llms.txt` at repo root + per-project root (Answer.AI / Jeremy Howard 2024 standard)
- Frontmatter consumed by AI agents for context (`title`, `description`, `audience`)
- Source-adjacent `.md` files for module-level context
- AgDR-0157 (OpenCode) reads docs structure → proposes doc updates on code changes

### Lint enforcement

```jsonc
//.markdownlintrc.json
{
 "default": true,
 "MD041": true, // first line h1
 "frontmatter-required": ["title", "description", "last_updated", "audience"]
}
```

CI runs `markdownlint-cli2 'docs/**/*.md'` on PR.

### Re-evaluation triggers

- Diataxis becomes verifiably standard in B2B SaaS production-grade (Linear/Vercel/Stripe publish posts adopting it explicitly)
- AI agent context format evolves beyond `llms.txt`
- Site generator trip wire fires (need dedicated future AgDR)
- DocC / TypeDoc / ApiDoc auto-generation becomes mandatory for OpenAPI

### OLS reference

OLS uses Diataxis structure (`tutorials/`, `how-to/`, `reference/`, `explanation/`, plus `conformite/`). Paved road **mandates Diataxis for internal developer/operator docs**, consistent with OLS — the right comparison is formal framework vs ad-hoc structure (not Diataxis vs another framework), and Diataxis is the sole formalized framework with broad enterprise OSS adoption (Cloudflare/Django/Python/NumPy/OpenAI). External customer-facing product docs are out of scope here and delegated to AgDR-0145.

## Baseline & Deviations

**Baseline:** [Diataxis — The documentation system](https://diataxis.fr/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260510025434/https://diataxis.fr/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- Four-quadrant taxonomy (`tutorials/`, `how-to/`, `reference/`, `explanation/`) adopted verbatim from Diataxis's canonical structure.
- Audience separation principle (learning vs task vs information vs understanding orientation) preserved as the discriminator between quadrants.
- Auto-generation of `reference/` from machine-readable sources (OpenAPI via Redocly) matches Diataxis's explicit guidance that "reference" should be authoritative and ideally generated.
- Tutorials and how-to guides distinction respected (tutorials = learning-oriented walkthroughs; how-to = task-oriented procedures for known users).
- Internal scope of application — Diataxis's documentation states the framework is designed for technical/product documentation aimed at developers/operators, which is exactly the scope adopted here (external customer product docs explicitly delegated to AgDR-0145 with flexibility to adopt or not).
- Paved-road additions (`agdr/` for decision records, `runbooks/` for operational procedures) are documented as paved-road-specific complements that sit alongside the four quadrants rather than overriding them — Diataxis explicitly permits this kind of contextual extension.

## Artifacts

- This AgDR
- Diataxis official: <https://diataxis.fr>
- Diataxis GitHub (evildmp): <https://github.com/evildmp/diataxis-documentation-framework>
- Answer.AI / Jeremy Howard `llms.txt` standard (2024): <https://llmstxt.org>
- Markdownlint CLI: <https://github.com/igorshubovych/markdownlint-cli>
- Redocly CLI (OpenAPI → docs auto-gen): <https://github.com/Redocly/redocly-cli>
- Cloudflare developers docs (verified Diataxis adopter): <https://developers.cloudflare.com>
- Django docs (verified Diataxis adopter): <https://docs.djangoproject.com>
- Astro Starlight (deferred site generator option): <https://starlight.astro.build>
- Docusaurus (deferred site generator option): <https://docusaurus.io>
- Linear engineering blog (feature-grouped docs pattern): <https://linear.app/blog>
- PostHog docs (feature-grouped pattern): <https://posthog.com/docs>
- Stripe docs (task-oriented, NOT Diataxis): <https://stripe.com/docs>
- Supabase docs (guides + reference pattern): <https://supabase.com/docs>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) (AgDR pattern itself), [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent reads docs), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (OpenAPI auto-gen reference), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework), [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (i18n if external docs site adopted later), [AgDR-0109](AgDR-0109-deployment-promotion-strategy.md) (runbooks for deploy/rollback)
- OLS reference: OLS line 281-282 — OLS uses Diataxis structure. Paved road mandates Diataxis for internal developer/operator docs (consistent with OLS), complemented by concrete hygiene rules + AI-friendly frontmatter + auto-gen reference; external product docs out of scope (AgDR-0145).
