---
id: AgDR-0147
timestamp: 2026-05-08T01:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: false
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/docs/architecture/README.md
    sha256: acb881332657cf87b1cadc15b88a8f7f7ab8a18532276a28f68cec28f8f39e1f
---

# Architecture documentation — C4 Model vocabulary as labelling discipline + informal Mermaid `flowchart` diagrams + AgDRs (already adopted) + arc42 full authoring REJECTED but arc42 skeleton-as-index ADOPTED as the top-level architecture document + Structurizr DSL trip wire

> In the context of a paved-road needing architecture documentation, where C4 Model vocabulary + informal Mermaid diagrams + AgDRs is architecture-docs stack, I decided C4 vocabulary + informal Mermaid + AgDRs as the architecture documentation pattern, to achieve consistent labelling discipline without heavy tooling, accepting Mermaid's rendering limitations.

## Honest evidence disclosure

This decision rests on:
- **0 of 8 verified production B2B SaaS adopters** publish C4-typed or arc42-structured architecture documentation (PostHog/Sentry/Supabase/Linear/Doctolib/Cal.com/Mistral/GitHub all use informal Mermaid + prose + ADRs)
- **ThoughtWorks Tech Radar Vols 30-34 (April 2024 → April 2026)**: C4 Model and arc42 are NOT standalone Radar blips; ADRs are the ONLY architecture-documentation technique with Adopt ring status
- **arc42 case studies** are German enterprise systems (DokChess, MaMa-CRM); even Doctolib (EU flagship) does NOT publish arc42
- **Mermaid C4 syntax** is officially experimental per Mermaid docs (status unchanged in 2026)
- **Structurizr DSL** is the Radar-named "Diagrams as code" tool but adoption pattern in production B2B SaaS is sparse — verified absent from the 8-company sample

The decision contradicts community popularity of "C4 + arc42 combo" tutorials in favor of verified production adopter signal (informal Mermaid + ADRs). Same pattern as AgDR-0067 (NestJS flat modules over Clean Architecture vocabulary), AgDR-0095 (Strategic DDD dropped), AgDR-0046 (scenes pattern over Bulletproof React strict): "what production does" beats "what tutorials teach" when no authority endorses either.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **C4 vocabulary + informal Mermaid + AgDRs + arc42 skeleton-as-index** (this AgDR) | 0/8 verified production B2B SaaS use anything more *fully authored*; ThoughtWorks Radar ADRs Adopt; Mermaid GitHub-native rendering; zero new tool; aligns Diataxis; arc42 12-section skeleton supplies the missing single top-level entry point with most sections delegating (linking) to existing artifacts — no duplication | Less rigorous than C4 + fully-authored arc42 + Structurizr full stack |
| Full arc42 authoring (all 12 sections written out) + C4 + Mermaid C4 (initial proposal) | Comprehensive framework | 0/8 production adopter signal; Mermaid C4 experimental; arc42 DACH-bias; over-engineered v1; duplicates AgDRs (§9) and C4 (§3, §5) — full authoring REJECTED (skeleton-as-index adopted instead) |
| arc42-lite full authoring (sections 1, 3, 5, 8, 10 written out) + C4 + Structurizr DSL | More rigorous; Structurizr Radar-named | Still 0/8 verified production B2B SaaS at our tier; arc42 case studies all German enterprise; authoring those sections REJECTED — the skeleton links to existing artifacts instead |
| Structurizr DSL only (no arc42) | Diagrams-as-code Radar Trial | Adoption sparse in production B2B SaaS; trip wire only |
| Draw.io / Excalidraw canonical | Familiar visual tools | Binary blob drift anti-pattern per ThoughtWorks "Diagrams as Code"; acceptable for whiteboarding only |
| 4+1 View Model (Kruchten 1995) | Academic foundation | Superseded by C4 per c4model.com/history; not modal in 2026 |
| No architecture documentation | Maximum simplicity | SOC 2 / enterprise vendor due diligence routinely demands diagrams; AI agents need Context/Container grounding |

## Decision

Adopt the following architecture documentation stack (paved road v1) **because** verified production B2B SaaS adopter signal (0/8 use formal C4/arc42; all use informal Mermaid + ADRs) AND ThoughtWorks Tech Radar (ADRs Adopt; C4/arc42 not blip) AND existing AgDR adoption (~100 records since AgDR-0001) all converge on this minimal pragmatic pattern:

### 1. C4 Model vocabulary as labelling discipline

Use C4 Model terminology (`c4model.com`) for diagram nodes WITHOUT strict tooling enforcement:
- **Context** = system + external actors (users, third-party APIs)
- **Container** = deployable units (NestJS API, React SPA, Postgres, Valkey, Caddy)
- **Component** = internal modules within a container (NestJS feature modules per AgDR-0067, React scenes per AgDR-0046)
- **Code** (level 4) = NEVER hand-authored; auto-generated only when needed (NestJS module graph, dependency-cruiser)

Vocabulary discipline = consistent terminology across diagrams + AgDRs.

### 2. Diagrams = informal Mermaid `flowchart`/`graph` in Markdown

```markdown
# System Context

```mermaid
flowchart LR
 User[B2B SaaS Customer]
 Admin[Internal Admin]
 System[My SaaS App]
 Stripe[Stripe API]
 LiteLLM[LiteLLM proxy]
 Anthropic[Anthropic API]
 OpenRouter[OpenRouter]

 User -->|HTTPS| System
 Admin -->|HTTPS| System
 System -->|Webhook| Stripe
 System -->|OpenAI-compat| LiteLLM
 LiteLLM -->|Claude| Anthropic
 LiteLLM -->|GLM 5.1| OpenRouter
```
```

NOT Mermaid C4 syntax (experimental per Mermaid docs). Plain `flowchart`/`graph` is universally rendered by GitHub, Starlight, IDEs.

### 3. AgDRs = canonical architecture decision records

AgDR (this format, already adopted since AgDR-0001) satisfies ThoughtWorks Tech Radar **ADRs Adopt** ring and arc42 §9 Architecture Decisions equivalent. ~100 AgDRs already cover paved-road decisions. No duplication into separate arc42 §9 needed.

### 4. Documentation location

```
docs/
├── agdr/ # AgDRs (already AgDR-0001+ pattern)
├── architecture/
│ ├── context.md # C4 Context diagram + prose
│ ├── containers.md # C4 Container diagram + prose
│ ├── components/
│ │ ├── api.md # NestJS feature modules (per AgDR-0067)
│ │ └── web.md # React scenes (per AgDR-0046)
│ ├── deployment.md # OVH + Docker Compose topology
│ └── runtime/ # Sequence diagrams for key flows (auth, payment, etc.)
├── runbooks/ # Operational
└── README.md
```

### 5. Diataxis slot mapping (per AgDR-0144)

| Doc | Diataxis quadrant |
|-----|-------------------|
| `architecture/context.md` | **Explanation** (consulted to understand the system) |
| `architecture/containers.md` | **Explanation** + **Reference** |
| `architecture/components/*.md` | **Reference** (consulted while working) |
| `architecture/deployment.md` | **Reference** |
| `architecture/runtime/*.md` (sequence diagrams) | **Reference** |
| `agdr/*.md` (AgDRs) | **Explanation** (rationale = why) |

### 6. PR gate (anti-rot)

Changes to these files trigger architecture diagram review:
- `infra/compose/docker-compose.yml` (Container changes)
- `apps/*/src/main.ts` (entry point changes)
- New external integration (3rd-party API added in `apps/api/src/lib/`)

PR template includes "Does this change require updating `docs/architecture/`?" checkbox.

### 7. Trip wires documented

- **arc42 full or arc42-lite** when: regulator demand (BaFin, KRITIS, medical-device CE), enterprise customer security questionnaire demanding arc42 artefacts, iSAQB-certified architects on staff
- **Structurizr DSL** when: >2 deployment environments to diagram, OR >2 bounded contexts genuinely materialize, OR multi-view single-source-of-truth becomes maintenance need
- **PlantUML C4** when: need UML supplementary diagrams (sequence, state) not covered by Mermaid
- **IcePanel** (collaborative C4 modelling, ThoughtWorks Radar Platforms blip) when: distributed team needs collaborative live architecture editing
- **Auto-generated diagrams** (NestJS `--graph`, dependency-cruiser) when: codebase >50 modules and manual maintenance becomes painful

### 8. Anti-patterns explicitly forbidden

- **arc42 §9 duplicating AgDRs** (link out instead per arc42 own guidance)
- **Hand-maintained Code-level (C4 L4) diagrams** (auto-generate or skip per c4model.com)
- **Draw.io / Excalidraw.drawio binary blobs committed** (drift anti-pattern; acceptable for transient whiteboarding only)
- **Mermaid C4 syntax** (experimental per Mermaid docs; use plain `flowchart`/`graph`)
- **Architecture diagrams not committed to repo** (out-of-band Confluence/Notion = drift inevitable)
- **No architecture documentation at all** (SOC 2 / enterprise security questionnaires demand it)
- **Atomic Design taxonomy applied to architecture** (Brad Frost verbatim scope category error)

## Consequences

### Token budget

McKinley innovation tokens spent: **0**. Markdown + Mermaid + GitHub native + AgDR (already adopted) + Diataxis (already adopted) + Astro Starlight (already adopted); zero new tool, zero new dependency, zero new boundary token.

### Coordination with existing AgDRs

- **AgDR-0144 Diataxis** (internal docs framework) → architecture docs split Reference + Explanation per slot mapping
- **AgDR-0145 Astro Starlight** (external docs) → architecture context.md surface-able for external customers / vendor due diligence
- **AgDR-0001+ AgDR format** (decision records) → satisfies arc42 §9 + ThoughtWorks Adopt
- **AgDR-0067 NestJS layering** → Component-level diagrams per feature module
- **AgDR-0046 Frontend folder structure** → Component-level diagrams per scene

### arc42 template as top-level architecture document

The corpus already covers C4 (this AgDR), Diataxis (AgDR-0144), and AgDRs (AgDR-0001) — but lacks the **single top-level architecture document** that ties them together. Adopt **arc42** (`arc42.org`, MIT, Gernot Starke + Peter Hruschka, originally 2005, current v8 May 2026) as the template structure for `docs/architecture/README.md`. arc42 = 12 standard sections; each section either *contains* content or *points to* existing artifacts in the corpus:

| arc42 § | Section | Paved-road mapping |
|---|---|---|
| 1 | Introduction & Goals | Inline in `architecture/README.md` (3-5 paragraphs) |
| 2 | Architecture Constraints | List + link to AgDR index |
| 3 | Context & Scope | Link to `architecture/context.md` (C4 Level 1, this AgDR) |
| 4 | Solution Strategy | Aggregated bullets + links to umbrella AgDRs (0047 shadcn / 0064 NestJS / 0046 scenes / 0035 colors / 0141 a11y / etc.) |
| 5 | Building Block View | Link to `architecture/containers.md` + `architecture/components/*.md` (C4 Level 2-3) |
| 6 | Runtime View | Link to Mermaid sequence diagrams in `architecture/runtime/*.md` (key flows: auth, payment, async job) |
| 7 | Deployment View | Link to AgDR-0101 OpenTofu (provisions the OVH VPS) / 0099 Docker / 0100 Compose; deployment topology Mermaid in `architecture/deployment.md` |
| 8 | Crosscutting Concepts | Link to umbrella AgDRs: 0141 (a11y), 0131 (security), 0122 (observability), 0133 (privacy), 0153 (DR), 0132 (hardening), 0130 (SRE/perf), 0134 (supply chain), 0085 (migrations), 0111 (testing), 0154 (clean code), 0155 (review process) |
| 9 | Architecture Decisions | Link to `docs/agdr/README.md` index |
| 10 | Quality Requirements | Link to AgDR-0130 SRE/Perf umbrella (SLOs, CWV, DORA) |
| 11 | Risks & Technical Debt | Live `docs/architecture/risks.md` (paved-road template ships empty checklist) |
| 12 | Glossary | Live `docs/architecture/glossary.md` (paved-road template ships seed of terms — Tenant, User, Aggregate, etc.) |

**Why arc42 over plain "ARCHITECTURE.md"**: arc42 is published, free, structured, broadly adopted (~30k stars combined across templates), provides the *missing* top-level entry point that the corpus's existing artifacts (C4 + AgDRs + Diataxis) link FROM — without it, a new contributor or auditor has to assemble the picture from scattered files.

**Anti-patterns explicitly forbidden:**
- arc42 as bespoke rewrite (use the published template + headings verbatim)
- arc42 §3 Context redundantly inlining C4 (link to existing C4 artifact)
- arc42 §9 Decisions duplicating AgDR content (link to AgDR index)
- Empty arc42 sections without "see [link]" or content (sign of broken template adoption)

Cross-references: AgDR-0001 (AgDR format), AgDR-0144 (Diataxis), AgDR-0145 (Astro Starlight external docs), AgDR-0067 (NestJS layering = building blocks), AgDR-0046 (scenes = building blocks).

## Baseline & Deviations

**Baseline:** [C4 Model — Simon Brown](https://c4model.com/) + [arc42 — Overview](https://arc42.org/overview) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260424004104/https://c4model.com/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| C4 tooling | c4model.com lists Structurizr DSL as canonical authoring tool + Mermaid C4 syntax for in-Markdown rendering | Use C4 vocabulary as *labelling discipline* only; render diagrams in plain Mermaid `flowchart`/`graph` syntax | Mermaid C4 syntax is officially experimental; plain `flowchart` renders natively in GitHub + Astro Starlight; Structurizr DSL is trip-wire only (>2 environments OR >2 bounded contexts) |
| C4 Level 4 (Code) | c4model.com positions Level 4 as optional auto-generated diagram | Never hand-authored; only generated on demand (NestJS `--graph`, dependency-cruiser) | Matches c4model.com guidance verbatim; manual Level 4 maintenance is a known anti-pattern |
| arc42 adoption | arc42.org positions full 12-section template as the recommended top-level architecture document | Adopt arc42 12-section *skeleton* with most sections delegating to existing artifacts (links to AgDRs, C4 docs, runbooks) | Avoids duplication with AgDRs (§9) and C4 (§3, §5); paved-road existing artifacts already cover content — arc42 supplies the missing index |
| arc42 §9 Architecture Decisions | arc42 template includes a dedicated decisions section to author | Link out to `docs/agdr/README.md` index; do not duplicate | arc42 own guidance verbatim "typically documented as ADRs"; AgDR format already adopted (~100 records) |
| Diagram authoring tools | C4/arc42 leave authoring tool open (Structurizr, PlantUML C4, Mermaid C4, Draw.io) | Plain Mermaid only; Draw.io/Excalidraw forbidden for canonical/versioned diagrams | Binary blob drift anti-pattern per ThoughtWorks "Diagrams as Code"; markdown-native Mermaid keeps diagrams in PR review flow |

## Artifacts

- `docs/architecture/context.md` — C4 Context diagram (Mermaid `flowchart`)
- `docs/architecture/containers.md` — C4 Container diagram (Mermaid `flowchart`)
- `docs/architecture/components/{api,web}.md` — Component-level views
- `docs/architecture/deployment.md` — OVH + Compose topology
- `docs/architecture/runtime/*.md` — Sequence diagrams (Mermaid `sequenceDiagram`) for auth, payment, AI agent invocation
- PR template addition: "Architecture impact?" checkbox
- Runbook: `docs/runbooks/architecture-docs.md` (when to update diagrams, trip wire decision criteria)

External sources:

- [C4 Model (Simon Brown)](https://c4model.com/)
- [C4 Model — FAQ + Tooling](https://c4model.com/faq) + [c4model.com/tooling](https://c4model.com/tooling)
- [C4 Model — History (4+1 View superseded reference)](https://c4model.com/history)
- [arc42 — Overview (12-section template, DACH origin)](https://arc42.org/overview)
- [arc42 — Examples (DokChess, MaMa-CRM = German systems)](https://arc42.org/examples)
- [arc42 FAQ B-17 — relationship with C4 Model](https://faq.arc42.org/questions/B-17/)
- [Mermaid — C4 syntax (experimental)](https://mermaid.js.org/syntax/c4.html)
- [Structurizr (Simon Brown's tool)](https://structurizr.com/) + [docs.structurizr.com/dsl](https://docs.structurizr.com/dsl)
- [PlantUML C4 standard library](https://github.com/plantuml-stdlib/C4-PlantUML)
- [ThoughtWorks Tech Radar — Diagrams as code (Trial)](https://www.thoughtworks.com/radar/techniques/diagrams-as-code)
- [ThoughtWorks Tech Radar — Architecture Decision Records (Adopt)](https://www.thoughtworks.com/radar/techniques)
- [ThoughtWorks Tech Radar Vol 34 (Apr 2026, no C4/arc42 standalone blip)](https://www.thoughtworks.com/content/dam/thoughtworks/documents/radar/2026/04/tr_technology_radar_vol_34_en.pdf)
- [Diataxis — Reference vs Explanation discriminator (per AgDR-0144)](https://diataxis.fr/reference-explanation/)
- [PostHog architecture docs (informal Mermaid pattern)](https://posthog.com/docs/how-posthog-works)
- [Sentry application-architecture docs (informal Mermaid)](https://develop.sentry.dev/application-architecture/overview/)
- [Supabase architecture docs (informal diagram + prose)](https://supabase.com/docs/guides/getting-started/architecture)
- [Doctolib architecture (Medium narrative + ad-hoc)](https://medium.com/doctolib/tagged/architecture)
- [Linear multi-region architecture (ByteByteGo writeup)](https://blog.bytebytego.com/p/how-linear-implemented-multi-region)
- [INNOQ — arc42 introduction (DACH origin)](https://www.innoq.com/en/blog/2022/08/brief-introduction-to-arc42/)
- [Brad Frost — Atomic Design scope (verbatim category error if used as app architecture)](https://atomicdesign.bradfrost.com/chapter-2/)
