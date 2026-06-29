---
id: AgDR-LOCAL-0006
timestamp: 2026-05-28T23:58:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
---

# Academic organization model — `OrganizationType` enum + 3-role per-org membership + supervisor↔supervisee per-org table + seat caps

> In the context of OLS, facing the need to model academic member-orgs with seats and supervision, I decided a typed `OrganizationType` enum + 3-role membership + supervisor↔supervisee per-org table, accepting French-language enum labels.

## Context

- OLS is a multi-tenant academic SaaS where the **organisation** is the load-bearing tenant unit (a lab, a department, a university research group, a hospital service, a SME R&D team). The `User` (from [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md)) ⟷ `Organization` ⟷ `Module` triangle is the access-control backbone for module-access tiering ([LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)) + LIMS data scoping + billing seats.
- Current schema ([`apps/api/prisma/schema.prisma:553-619`](../../../apps/api/prisma/schema.prisma)) already implements the model: `enum OrganizationType { UNIVERSITE ENTREPRISE HOPITAL INSTITUT ASSOCIATION AUTRE }` ; `enum OrganizationRole { OWNER ADMIN MEMBER }` ; `enum MembershipStatus { INVITED ACTIVE REMOVED }` ; `model Organization` (id + name + description + type + website + createdById + `seatsTotal` + timestamps) ; `model OrganizationMembership` (per-(org, user) row with role + status + joinedAt + `@@unique([organizationId, userId])`) ; `model SupervisionRelationship` (supervisor + supervisee + organizationId + `@@unique([supervisorId, superviseeId])`). Backend module: [`apps/api/src/modules/organization/`](../../../apps/api/src/modules/organization).
- The paved road has no AgDR on organisation-tenancy modelling at this granularity. `templates/backend/apps/api/prisma/schema.prisma` (spr) is generic B2B SaaS and ships a `User` model but no `Organization` / membership / supervision shape — leaving the tenant model open to the consumer. Confirmed gap via `grep -i "Organization|tenancy|membership|supervision" docs/agdr/` across the spr corpus.
- Industry baseline for academic-org taxonomy: **ROR (Research Organization Registry, [ror.org](https://ror.org/about/))** is the closest canonical reference, used by Crossref, DataCite, ORCID, and OpenAIRE. ROR's `types` field enumerates 9 mutually-non-exclusive values: `education, funder, healthcare, company, archive, nonprofit, government, facility, other` ([ROR types blog](https://ror.org/blog/2023-10-12-ror-funder-registry-overlap/)). For inter-org relationships, ROR models 5 types: `parent, child, related, predecessor, successor` ([ROR data structure](https://ror.readme.io/docs/ror-data-structure)). OLS's `OrganizationType` enum maps onto a subset of ROR (we keep the academic-relevant 6, omit the research-infrastructure 3).
- Industry baseline for supervisor↔supervisee modelling: **CERIF (Common European Research Information Format)** — the canonical European research-information model implemented by Pure (Elsevier) and DSpace-CRIS ([CRIS Wikipedia](https://en.wikipedia.org/wiki/Current_research_information_system)). CERIF models `Person`, `OrganisationUnit`, and the relationships between them (employment, supervision, affiliation) as named tables with controlled vocabularies.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Typed `OrganizationType` enum (UNIVERSITE/ENTREPRISE/HOPITAL/INSTITUT/ASSOCIATION/AUTRE) + 3-role per-org membership (OWNER/ADMIN/MEMBER) + invitation lifecycle (INVITED/ACTIVE/REMOVED) + `SupervisionRelationship` per-org table + `Organization.seatsTotal` cap (chosen)** | Type-safety at TS + Postgres-enforced enums (cf. [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) pattern); fixed taxonomy mirrors the academic-org real-world distinctions evaluated by HCERES (universités / EPST / EPIC / hôpitaux / entreprises) and reflected in ROR's `education / healthcare / company / nonprofit` controlled vocabulary; 3-role per-org membership cleanly maps to lab hierarchy (PI = OWNER, lab manager = ADMIN, students/postdocs = MEMBER); per-org supervision encodes the academic PI↔student/postdoc reality without overloading `OrganizationMembership.role`; seat cap is a billing primitive (per-org pricing tier) | French enum labels (`UNIVERSITE`, `HOPITAL`) deviate from spr's English-as-canonical-language (AgDR-0002); enum migration cost when taxonomy evolves; `AUTRE` is an over-broad escape hatch the data quality will erode |
| B — Free-text `organizationType: String` | Maximum flexibility; zero migration; matches ROR's open-vocabulary (any string allowed) | Loses DB constraint; loses TS exhaustiveness; data-quality entropy at scale; analytics/billing tier mapping requires either denormalisation or per-row matching |
| C — Per-user single role (no per-org membership table, role on `User` row) | Simpler schema (no membership join); aligns with LOCAL-0001's single-role taxonomy | Doesn't model multi-org users (postdoc in two labs, professor on multiple supervisory committees); doesn't carry per-org invitation state; doesn't carry per-org billing identity |
| D — ABAC / fine-grained permissions on a per-resource basis (e.g. CASL abilities sourced from per-(user, org, resource) join) | Maximum expressiveness; matches enterprise IAM patterns | Massive overengineering for OLS v1; 3 roles per org are sufficient for the lab-management use case; CASL already handles fine-grained intra-role permissions; per-resource ABAC would require a new auth layer |
| E — Adopt ROR's full 9-type vocabulary (education + funder + healthcare + company + archive + nonprofit + government + facility + other) directly | Maximum interoperability with academic infrastructure (Crossref, DataCite, ORCID); ROR is the canonical reference | OLS audience does not include funders / archives / governments / facilities — those 4 values would never populate from real OLS users; we'd be shipping inert enum cases. The 6-value subset is the honest semantic match for the OLS audience |
| F — Adopt CERIF `OrganisationUnit` + `OrganisationUnit_Classification` vocabulary tables (controlled-vocab + table-of-types) | Full CERIF compliance; future interop with Pure / DSpace-CRIS | CERIF is a research-information-management standard, not a tenancy standard; OLS is a SaaS not a CRIS; we'd ship a research-publication-shaped data model for what is fundamentally a lab-management tool. Scope mismatch |

## Decision

Chosen: **Option A — typed `OrganizationType` enum + 3-role per-org membership + invitation-status lifecycle + per-org `SupervisionRelationship` table + per-org `seatsTotal` cap**, because:

1. **Academic-org taxonomy matches OLS's real audience subset**: ROR's 9-type vocabulary ([ROR blog](https://ror.org/blog/2023-10-12-ror-funder-registry-overlap/)) is the canonical reference for academic-org classification — *"Education: A university or similar institution involved in providing education and educating/employing researchers. Healthcare: A medical care facility such as hospital or medical clinic… Company: A private for-profit corporate entity involved in conducting or sponsoring research. Nonprofit: A non-profit and non-governmental organization involved in conducting or funding research."* OLS's `UNIVERSITE / HOPITAL / ENTREPRISE / INSTITUT / ASSOCIATION / AUTRE` is the audience-relevant subset of ROR (drops `funder / archive / government / facility` — those categories don't sign up to a lab-management SaaS). Option E (full ROR) ships 4 inert enum cases; Option A keeps the 6 that map to real tenants.

2. **Per-org membership (not per-user role) is required for multi-org users**: academic users frequently belong to multiple orgs (postdoc in two labs; professor serving on two universities' supervisory committees; consultant working with a hospital + a startup). The `OrganizationMembership` join table with `@@unique([organizationId, userId])` enables N-to-N (one user, many orgs) with per-org role + per-org status. Option C (role on `User`) collapses this to one-org-per-user — a regression vs the [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) `UserRole.PROFESSIONAL` which is the *platform-tier* role, not the *per-org* role; the two are orthogonal.

3. **Invitation lifecycle (`INVITED → ACTIVE → REMOVED`) is the standard SaaS pattern** — matches Slack workspace membership states (`invited`, `active`, `disabled`), Microsoft 365 (`Invited`, `Member`, `Removed`), Notion workspace members. The 3-state enum captures the entire lifecycle without over-engineering; `REMOVED` preserves the row for audit (vs hard-delete which loses the historical access trail).

4. **Supervision as a per-org table, not a per-user FK**: a researcher may have different supervisors at different orgs (postdoc supervised by PI A at lab 1, co-supervised by PI B at lab 2). The supervisor↔supervisee relationship is **org-scoped** by definition — `SupervisionRelationship.organizationId` is required for that scoping. The `@@unique([supervisorId, superviseeId])` is technically slightly wrong for the per-org claim (it should be `@@unique([supervisorId, superviseeId, organizationId])` to permit cross-org duplicates); flagged as a trip-wire below for honest disclosure.

5. **Seat cap (`Organization.seatsTotal`) is the billing primitive**: OLS's freemium-to-paid path runs on per-org seat tiers. Storing the cap on the org row keeps subscription state denormalised in the right place (subscription = per-org, not per-user, even though billing is run via Stripe per-user-payment per [AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md)).

6. **French enum labels are the load-bearing OLS-specific deviation**: spr's [AgDR-0002](../AgDR-0002-english-as-canonical-language.md) makes English the canonical language for produced artifacts (code, commits, docs). The `OrganizationType` enum labels are French (`UNIVERSITE`, `HOPITAL`) — a deliberate inconsistency, justified by (a) the i18n-extracted user-facing strings already prepare French labels for the marketing-primary FR locale; (b) the enum values are stored in DB and exposed via API where the **value** is the data; renaming `UNIVERSITE` → `UNIVERSITY` mid-lifecycle is an expensive migration with zero semantic gain. The trip-wire (g) below addresses this if the policy reverses.

7. **Override mechanism**: paved-road has no decision on organisation tenancy at this granularity ([AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) explicitly carves academic-domain decisions to LOCAL). The OLS-specific subset of ROR + the supervisor↔supervisee table are non-generalisable to non-academic SaaS (a Slack-clone has workspaces, not academic supervisions).

8. **Boring choice (0 McKinley innovation tokens)**: per-org membership join + role enum + invitation lifecycle + supervision table are the standard SaaS-tenancy + academic-org patterns. OLS borrows wholesale.

## Consequences

### Canonical config

- [`apps/api/prisma/schema.prisma:553-619`](../../../apps/api/prisma/schema.prisma) is the source of truth: 3 enums (`OrganizationType`, `OrganizationRole`, `MembershipStatus`) + 3 models (`Organization`, `OrganizationMembership`, `SupervisionRelationship`).
- Backend module: [`apps/api/src/modules/organization/`](../../../apps/api/src/modules/organization) — service + controller + DTO + the `OrganizationQuerySPI` other modules consume (per [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)'s registry pattern at backend level).

### `OrganizationType` enum mapping to ROR

| OLS enum | ROR type | Notes |
|---|---|---|
| `UNIVERSITE` | `education` | French universities, grandes écoles, COMUE |
| `HOPITAL` | `healthcare` | CHU, CHG, hôpitaux privés, cliniques |
| `INSTITUT` | (mix) `education` or `facility` | CNRS, INSERM, INRAE, IFREMER, Institut Pasteur — French EPST/EPIC don't map cleanly to one ROR type; we keep INSTITUT as the umbrella |
| `ENTREPRISE` | `company` | SMEs + R&D arms of large companies |
| `ASSOCIATION` | `nonprofit` | Scientific associations, learned societies, patient associations |
| `AUTRE` | `other` | Escape hatch for unmappable cases |

ROR types **not adopted**: `funder`, `archive`, `government`, `facility`. Rationale: funders fund science from the outside (Foundation, ANR — they don't run labs in OLS); archives are heritage stewardship (museums, libraries — not the OLS audience); governments are ministries (oversight, not lab management); facilities are specialised research infrastructure (telescopes, accelerators — too specialised + already covered by INSTITUT or AUTRE).

### Role semantics (3-tier per-org)

| Role | Purpose | Authorised actions |
|------|---------|-------------------|
| `OWNER` | Org creator (PI, lab manager, R&D director). 1 per org by convention (not enforced at DB level; flagged as trip-wire (b)) | Manage org settings, billing, all members, transfer ownership, delete org |
| `ADMIN` | Delegated admin (lab manager, ops coordinator) | Manage members + supervisions, edit org metadata, no billing access |
| `MEMBER` | Regular user (students, postdocs, technicians, researchers) | Use modules per their `UserRole` platform tier + per-org-data scoping |

The per-org role is orthogonal to the platform `UserRole` ([LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md)): a regular `USER` can be an OWNER of their personal lab org; a `SITE_ADMIN` platform user can be a regular MEMBER in someone else's org.

### Invitation lifecycle

```
[INVITED] ──accept──> [ACTIVE] ──remove──> [REMOVED]
   │                     │
   └── decline/expire ──> (row deleted, no REMOVED transition)
```

- `INVITED`: row created by an OWNER/ADMIN inviting a user; the invitee receives email via [AgDR-0093](../AgDR-0093-infomaniak-smtp-as-transactional-email.md) + sees the pending invitation on first login.
- `ACTIVE`: invitee accepted; full per-org access subject to per-module tier ([LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)).
- `REMOVED`: revoked by OWNER/ADMIN or self-left; row preserved for audit; immediate access revoke.

### Supervision table

`SupervisionRelationship` carries `supervisorId`, `superviseeId`, `organizationId`, `createdAt`. Used by:
- Project module: a supervisor can see all projects their supervisees own/contribute to.
- Notebook module (LIMS): supervisor co-signs notebook entries (`NotebookEntry.counterSignedBy`).
- Quality module ([P1-4](../../../BACKLOG-LOCAL.local.md) — to be drafted): supervisor reviews quality-validation submissions.
- Audit/billing: supervision relationships are surfaced in audit logs for traceability.

### Trip-wires (must re-evaluate before / when these change)

- **(a) `SupervisionRelationship` unique constraint scope**: the current `@@unique([supervisorId, superviseeId])` forbids the same pair across two orgs — which can happen if a researcher follows their supervisor from lab A to lab B. The correct constraint is `@@unique([supervisorId, superviseeId, organizationId])`. This is a real bug in the schema; promote it to a schema migration (zero-users-in-prod override gate per CLAUDE.local.md allows `pnpm prisma migrate reset`) on next backend-touch.
- **(b) OWNER count per org**: today no DB constraint enforces "exactly one OWNER per org". A delete of the OWNER membership row would leave the org without an owner. Add a Prisma extension or a service-layer invariant before launching billing (otherwise an org may exist without anyone billable).
- **(c) Multi-org user permissions composition**: today a user with `OWNER` at org A and `MEMBER` at org B sees their permissions resolved per-org-context (the active org context is per-request). If cross-org operations land (e.g. "share a notebook from A to B"), formalize the cross-org permission rule.
- **(d) Org-to-org relationships**: today OLS has no `OrganizationRelationship` table modeling parent/child/related orgs (e.g. a university's COMUE → labs → research groups). ROR's `parent/child/related/predecessor/successor` taxonomy is the canonical answer if/when this is needed; do not invent a custom hierarchy.
- **(e) `AUTRE` escape-hatch erosion**: monitor the `AUTRE` count in org_types analytics; if it crosses ~15% of orgs, the enum is under-fitted to reality — extend the enum or move to ROR's wider 9-type vocabulary.
- **(f) Seat overflow**: today `seatsTotal` is nullable + has no enforcement on `OrganizationMembership` count. When billing wires in, add a service-layer guard rejecting INVITES that would push count > seatsTotal.
- **(g) French enum labels reversal**: if the team standardises on English enum values across all Prisma enums (cleaner for backend devs reading enums), accept the migration cost (rename values via Postgres `ALTER TYPE … RENAME VALUE` — safe migration). Will be a coordinated rename of `OrganizationType`, `OrganizationRole`, `MembershipStatus`, plus all enums in `schema.prisma` carrying French values today. Until then, keep them French for consistency with the rest of the schema (which is currently mixed; see grep `enum .* {` over schema.prisma).
- **(h) Personal labs / individual researchers**: today an org is the only tenancy unit. An independent researcher with no affiliation must create a single-member org. If that ergonomic becomes painful (>10% of users sit in 1-person orgs), consider a "personal workspace" pseudo-org type.

## Baseline & Deviations

**Baseline:** [Research Organization Registry (ROR) — Data Structure](https://ror.readme.io/docs/ror-data-structure) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528223534/https://ror.readme.io/docs/ror-data-structure
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Organization type vocabulary | 9 types: `education, funder, healthcare, company, archive, nonprofit, government, facility, other` | 6 types: `UNIVERSITE, ENTREPRISE, HOPITAL, INSTITUT, ASSOCIATION, AUTRE` | Audience subset: OLS does not host funders / archives / governments / facilities as tenants (no lab-management need); the 6-type cut is honest semantic fit. `INSTITUT` umbrellas `facility` + an `education`-research-arm subset (French EPST/EPIC reality) |
| Multi-value types | ROR allows multiple types per org (e.g. a teaching hospital is both `education` + `healthcare`) | Single enum value (`type: OrganizationType`) | OLS v1 doesn't need multi-typing — every lab has a primary identity. Trip-wire (e) revisits if mixed-type orgs accumulate |
| Org-to-org relationships | ROR models `parent, child, related, predecessor, successor` | Not modelled (no `OrganizationRelationship` table) | OLS v1 has no org-hierarchy use case. Trip-wire (d) addresses |
| Identifier scheme | ROR uses persistent ROR IDs (`https://ror.org/<id>`) | OLS uses internal `BigInt @id @default(autoincrement())` | OLS is a SaaS tenant DB, not a research metadata registry; no need to assign global identifiers. If interop with ROR/Crossref becomes required, add an optional `rorId` field |
| Membership model | ROR is a registry of orgs only; doesn't model users-in-orgs or roles | OLS uses `OrganizationMembership` + 3-role enum + invitation lifecycle | ROR is an org-identifier system, not a tenancy schema — outside ROR's scope. We adopt CERIF-style person↔org modelling for the SaaS side ([CRIS Wikipedia](https://en.wikipedia.org/wiki/Current_research_information_system)) |
| Supervision modelling | ROR doesn't model individuals at all; CERIF models employment but not supervision specifically | OLS `SupervisionRelationship` (supervisor + supervisee + org) | Supervision is academic-specific; no upstream standard prescribes it. Internal convention with explicit constraint scope (trip-wire a) |

## Artifacts

- This AgDR
- [ROR — Data Structure (relationships: parent/child/related/predecessor/successor)](https://ror.readme.io/docs/ror-data-structure) — vendor-docs SourceTier — primary baseline for organisation modelling
- [ROR + Open Funder Registry overlap blog (org types: education, funder, healthcare, company, archive, nonprofit, government, facility, other)](https://ror.org/blog/2023-10-12-ror-funder-registry-overlap/) — vendor-blog SourceTier — controlled vocabulary source
- [ROR — About](https://ror.org/about/) — vendor-docs SourceTier — the canonical academic-org identifier registry (Crossref / DataCite / ORCID / OpenAIRE consumer)
- [Current Research Information System (CRIS) — Wikipedia](https://en.wikipedia.org/wiki/Current_research_information_system) — community-repo SourceTier — Pure + DSpace-CRIS + CERIF baseline, archived at https://web.archive.org/web/20260211105653/https://en.wikipedia.org/wiki/Current_research_information_system
- [HCERES — French national agency for higher education and research evaluation](https://www.hceres.fr/en/missions) — vendor-docs SourceTier — implicit French academic-org taxonomy (universities, EPST, EPIC, hospitals)
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma:553-619`](../../../apps/api/prisma/schema.prisma) — canonical config (verification_config)
  - [`apps/api/src/modules/organization/`](../../../apps/api/src/modules/organization) — backend module
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism this AgDR exercises
  - [AgDR-0084](../AgDR-0084-prisma-as-the-orm.md) — Prisma ORM target of the models
  - [AgDR-0085](../AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md) — expand-contract migration the trip-wire (a) (b) fixes will follow
  - [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) — CASL authorization stack consuming `OrganizationRole`
  - [AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) — platform-level `UserRole`; orthogonal to per-org `OrganizationRole` (trip-wire (c))
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — module-access tiering consumes per-org membership state
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — `OrganizationQuerySPI` follows the SPI pattern