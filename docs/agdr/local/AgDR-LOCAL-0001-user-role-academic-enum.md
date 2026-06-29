---
id: AgDR-LOCAL-0001
timestamp: 2026-05-28T23:59:50Z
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
user_validated_date: 2026-05-29
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
---

# User identity model — minimal `UserRole` (GitHub Enterprise-style) + ORCID-aligned `UserAffiliation` table + ROR organization references

> In the context of OLS, facing access-tier vs academic-identity conflation in a single role enum, I decided minimal `UserRole = {GUEST, USER, SITE_ADMIN}` (GitHub Enterprise pattern) + ORCID-aligned `UserAffiliation` table referencing ROR organization IDs, accepting one Prisma migration.

## Context

- **What the previous LOCAL-0001 got wrong**: the original `UserRole = { GUEST, STUDENT, PROFESSIONAL, ADMIN }` conflated two distinct concerns. *(a) Platform access control* — who can hit which API. *(b) Academic identity* — am I a student, a researcher, a professional? The conflation caused a label-fitting problem: a non-student signing up free was tagged `UserRole = STUDENT` because that was the "free entry-level" role, but the label was semantically wrong (they're not a student). PO flagged this during LOCAL-0007 validation.
- **Industry standard for academic identity**: **ORCID** ([orcid.org](https://orcid.org/)) is the de-facto international standard for researcher identity — 22M+ active iDs (2025), required by major journals (Nature, Science), funders (ANR, ERC, NIH), and universities. Its data model uses **affiliations as the primary identity primitive**: 7 affiliation types (`educations`, `employments`, `distinctions`, `memberships`, `services`, `invited-positions`, `qualifications`) per the [ORCID API tutorial](https://info.orcid.org/documentation/api-tutorials/api-tutorial-read-data-on-a-record/), each with start/end dates + organization + role + URL. ORCID does NOT use a flat self-declared role enum — that approach loses temporal information (you were a student, now you're a postdoc) and is not interoperable with the international academic infrastructure.
- **Industry standard for organization identity**: **ROR (Research Organization Registry, [ror.org](https://ror.org/))** is the canonical 120K+-organization registry used by ORCID, Crossref, DataCite, OpenAIRE. Founded 2019 specifically to unify the fragmented org-ID space that pre-existed (Crossref Funder Registry, Ringgold, ISNI, GRID). ROR provides persistent IDs like `04kkpqp65` for MIT. Already cited as `Organization.rorId` trip-wire in [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md).
- **Platform-staff role naming**: mainstream B2B SaaS (Slack, Notion) do NOT expose a platform-staff role to customers — staff access via internal tooling. The exception is **GitHub Enterprise**, which uses **"Site administrator"** ([GitHub Enterprise — Roles in an enterprise](https://docs.github.com/en/enterprise-server/admin/managing-accounts-and-repositories/managing-users-in-your-enterprise/roles-in-an-enterprise)) for the platform-instance super-admin. OLS is self-hosted by the founding team who use the regular app for admin operations — `SITE_ADMIN` enum value adopted verbatim from GitHub Enterprise, distinct from per-org `OrganizationMembership.role = ADMIN` (LOCAL-0006).
- **What OLS needs**:
  - A minimal `UserRole` for access control: anonymous / regular registered / OLS staff.
  - A separate ORCID-aligned affiliations table (multi-row, timespan, org-referenced) for: (i) academic-identity analytics, (ii) future student-pricing offers gated on verified affiliations, (iii) marketing communities / filters.
- **Cross-references**:
  - **Access tier** (modules visible) is owned by [LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) (Organization.tier).
  - **Per-org role** (OWNER / ADMIN / MEMBER) is owned by [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) (OrganizationMembership.role). Per-org `ADMIN` is distinct from platform `SITE_ADMIN`.
  - This AgDR owns: platform-level user identity (User.role + UserAffiliation table referencing ROR).
- Zero users in production (per CLAUDE.local.md DB schema override gate) — rename `UserRole` enum values + add `UserAffiliation` table ships as one Prisma migration.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Minimal `UserRole = {GUEST, USER, SITE_ADMIN}` (GitHub Enterprise pattern) + ORCID-aligned `UserAffiliation` table with `rorId` references to ROR — schema adopted v1, OAuth integration deferred (chosen)** | Aligned with international academic-identity standards (ORCID + ROR) from day 1 — no painful migration when the OAuth integration ships; multi-row affiliations capture historical career (was a student, now a postdoc) which a flat enum loses; ROR IDs are persistent and bind to a global registry; signup form self-declares affiliation rows; trip-wire (b) bridges to ORCID OAuth login + ROR autocomplete when monetisation activates verified discounts; `SITE_ADMIN` adopts the GitHub Enterprise term verbatim — disambiguates platform staff from per-org admin | Larger schema (one table instead of one enum); signup UX needs "add affiliation" widget instead of a dropdown; verification mechanism deferred to trip-wire (b) — v1 affiliations are self-declared honor system |
| B — Keep original 4-value `UserRole = { GUEST, STUDENT, PROFESSIONAL, ADMIN }` (no change) | Zero migration; LOCAL-0001 stays as committed | Conflates access + identity (PO-flagged); non-student free users get labelled `STUDENT`; no clean upgrade path to ORCID-style affiliations; loses interop with academic infrastructure; per-org `ADMIN` clashes with platform `ADMIN` |
| C — Minimal `UserRole` + flat `User.academicStatus` enum (STUDENT/RESEARCHER/INDUSTRY/OTHER) | Simpler schema (no new table); easy dropdown signup UX | Inventing OLS-specific identity taxonomy not aligned with any standard; loses temporal information (no historical affiliations); no path to ORCID iD link verification without migrating to a richer model later — pays the migration tax twice (now + later) instead of once (now) |
| D — Full ORCID-style with all 7 affiliation types (educations + employments + distinctions + memberships + services + invited-positions + qualifications) | Maximally rigorous ORCID alignment | 5 of the 7 ORCID types (distinctions, memberships, services, invited-positions, qualifications) are CV-enrichment categories not needed for OLS use cases (analytics + pricing offers + community filters) — over-engineering for the actual needs |
| E — ABAC fine-grained role+permission model | Industry-standard enterprise IAM | Massive overengineering for OLS v1; CASL already handles fine-grained perms; per-org membership ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)) handles multi-org via the membership table |

## Decision

Chosen: **Option A — minimal `UserRole = {GUEST, USER, SITE_ADMIN}` (GitHub Enterprise pattern) + ORCID-aligned `UserAffiliation` table with ROR `rorId` references — schema adopted v1, OAuth integration as trip-wire**, because:

1. **Standard-aligned from day 1**: ORCID is the de-facto global standard (22M+ researchers, required by major journals/funders). Adopting their schema *now* costs nothing extra vs Option C's flat enum but saves a painful migration later when OLS integrates ORCID OAuth ("Sign in with ORCID") to import users' affiliations automatically. Standard adoption is the boring choice.

2. **Multi-row affiliations preserve temporal identity**: a user who finished their PhD last year and is now a postdoc has *two* relevant affiliations (past EDUCATION + current EMPLOYMENT). A flat self-declared enum (Option C) flattens this — the user picks "RESEARCHER" and loses the "was a student" information. Multi-row matches reality. The current academic status is derived by `affiliations.some(a => a.type === 'EDUCATION' && !a.endDate)`.

3. **ROR `rorId` field unifies organization identity with [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)**: `UserAffiliation.rorId` is the same kind of ID that `Organization.rorId` will carry (trip-wire (d) of LOCAL-0006). Same registry, same persistent identifiers — internal consistency.

4. **ORCID 2 types (EDUCATION + EMPLOYMENT) cover OLS use cases (Option D over-engineering rejected)**: OLS needs current-affiliation derivation for analytics + pricing-discount eligibility. The 5 other ORCID types (distinctions / memberships / services / invited-positions / qualifications) are CV enrichments not needed for these use cases. Trip-wire (e) lets them join the enum later if the use case appears.

5. **`SITE_ADMIN` (GitHub Enterprise term) disambiguates from per-org `ADMIN`**: per-org admin is a regular `USER` with admin powers inside one org ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)); platform `SITE_ADMIN` is OLS staff with access across the whole platform. Different words = different concepts = audit-log readability + zero permission-check ambiguity.

6. **Schema adopted v1, integrations deferred**: v1 ships the table + the self-declared signup form. The OAuth ORCID integration + ROR autocomplete + `.edu`-email verification are trip-wires that activate when offers gate on identity. This is the standard "adopt the data shape now, layer integrations later" pattern that keeps v1 minimal without painting into a corner.

7. **Access tier (LOCAL-0007) handles freemium**: BASIC access (Atlas + Lab common) is the default for any `FREE`-tier-org member, regardless of identity. PRO access requires either `Organization.tier = PRO` or `User.role = SITE_ADMIN`. Identity ≠ tier.

8. **Override mechanism**: paved-road has no decision on user role + academic identity model. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). ORCID-aligned affiliations + ROR references are academic-domain — non-generalisable.

9. **Boring choice (0 McKinley innovation tokens)**: ORCID + ROR + GitHub Enterprise SITE_ADMIN are all incumbent standards. No novel mechanism invented.

10. **`standard-adoption` synthesis kind**: this AgDR adopts named standards (ORCID + ROR + GitHub Enterprise terminology) verbatim. Not `meta-policy` because the schema directly follows the ORCID data model — we adopt a tool/spec, not invent a convention.

## Consequences

### Schema migration

Update [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma):

```prisma
enum UserRole {
  GUEST       // anonymous JWT (zero-friction guest browse)
  USER        // any registered user (default at signup)
  SITE_ADMIN  // OLS staff (founders, super-admin) — GitHub Enterprise "Site administrator" terminology
}

enum AffiliationType {
  EDUCATION   // ORCID `educations` — currently or formerly in education (high school / bachelor / master / doctorate)
  EMPLOYMENT  // ORCID `employments` — currently or formerly employed (academic, research, industry)
  // Other 5 ORCID types (DISTINCTION / MEMBERSHIP / SERVICE / INVITED_POSITION / QUALIFICATION)
  // available to add via Postgres enum migration when use cases require (trip-wire e)
}

model User {
  // ... existing fields ...
  role          UserRole          @default(USER)
  affiliations  UserAffiliation[]
  // ... existing relations ...
}

model UserAffiliation {
  id               BigInt          @id @default(autoincrement())
  userId           BigInt
  type             AffiliationType

  // ORCID-aligned fields (mapped from ORCID API affiliation schema)
  organizationName String          @db.VarChar(500)
  rorId            String?         @db.VarChar(50)   // ROR.org ID (e.g. "04kkpqp65" for MIT); paired with Organization.rorId in LOCAL-0006
  roleTitle        String?         @db.VarChar(255)  // ORCID `role-title` — "PhD Student", "Postdoc", "Associate Professor", "R&D Scientist"
  departmentName   String?         @db.VarChar(500)  // ORCID `department-name`
  startDate        DateTime?       @db.Date          // ORCID `start-date`
  endDate          DateTime?       @db.Date          // ORCID `end-date` — null = currently active
  url              String?         @db.VarChar(500)  // ORCID `url`

  // OLS-specific verification field (trip-wire b)
  verifiedAt       DateTime?       @db.Timestamptz()  // null = self-declared; non-null = verified via ORCID iD OAuth link, .edu email check, or manual review

  createdAt        DateTime        @default(now())   @db.Timestamptz()
  updatedAt        DateTime        @updatedAt        @db.Timestamptz()

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([type])
  @@index([rorId])
  @@map("user_affiliations")
}
```

Per CLAUDE.local.md DB schema override gate (zero users in prod), `pnpm prisma migrate dev --name rework_user_role_and_add_orcid_affiliations` runs cleanly. Bundle with LOCAL-0007's migration into one atomic migration step.

### Derived helpers (service layer)

```typescript
// apps/api/src/modules/user/affiliation-derivations.ts (planned — UserAffiliation model exists in schema.prisma; derived helpers not yet implemented)

export function isCurrentlyStudent(affiliations: UserAffiliation[]): boolean {
  return affiliations.some(a => a.type === 'EDUCATION' && (!a.endDate || a.endDate > new Date()));
}

export function isCurrentlyEmployedInAcademia(affiliations: UserAffiliation[]): boolean {
  // Requires ROR type lookup — for v1, infer by Organization.type ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md))
  // when rorId resolves to a known OLS Organization, else best-effort by name heuristic. Trip-wire (c).
  return affiliations.some(a => a.type === 'EMPLOYMENT' && (!a.endDate || a.endDate > new Date()));
}

export function currentAcademicStatusLabel(
  affiliations: UserAffiliation[],
): 'STUDENT' | 'RESEARCHER' | 'INDUSTRY' | 'OTHER' {
  if (isCurrentlyStudent(affiliations)) return 'STUDENT';
  const activeEmp = affiliations.find(a => a.type === 'EMPLOYMENT' && (!a.endDate || a.endDate > new Date()));
  if (!activeEmp) return 'OTHER';
  // For v1, fall back to OTHER until ROR-type lookup is wired (trip-wire c).
  // Post-MVP: resolve activeEmp.rorId → ROR org type → academic/nonprofit = RESEARCHER; company = INDUSTRY.
  return 'OTHER';  // placeholder for v1; refined in trip-wire (c)
}
```

The flat-enum-shaped `currentAcademicStatusLabel` is provided for backward-compat with analytics queries that expect a categorical bucket. Live derivations always read from the affiliations table.

### Code migration (follow-up commit)

- [`apps/api/src/auth/casl/casl-ability.factory.ts`](../../../apps/api/src/auth/casl/casl-ability.factory.ts) — `switch (user.role)`: STUDENT/PROFESSIONAL cases removed; `USER` case covers regular abilities (Atlas + Lab common); `SITE_ADMIN` case covers staff abilities; per-org `Organization.tier` (LOCAL-0007) composition for PRO promotion.
- [`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) — `getAccessibleModuleKeys(user, org?)` consumes `effectiveAccessTier` (LOCAL-0007).
- [`apps/api/src/auth/jwt.strategy.ts`](../../../apps/api/src/auth/jwt.strategy.ts) `JwtPayload` — `role` field accepts 3-value enum (GUEST/USER/SITE_ADMIN); no `academicStatus` in JWT (kept out for token size; derive on read).
- Frontend `useAuthStore` user type — `role: 'GUEST' | 'USER' | 'SITE_ADMIN'`; `affiliations: UserAffiliation[]` added (lazy-fetched on Profile page open, not on app boot).

### Signup form

[`apps/web/src/pages/auth/register-page.tsx`](../../../apps/web/src/pages/auth/register-page.tsx) — keep signup minimal (email + password + display name). The "Add affiliation" widget lives on the Profile page, not the signup page (avoid friction at acquisition). Optionally a single "Are you a current student?" prompt at signup auto-creates an `EDUCATION` row with `endDate: null` if checked. Profile page exposes full add/edit/remove.

### ORCID OAuth & ROR autocomplete (trip-wire b activation)

When monetisation activates verified-affiliation gates:
- Add "Sign in with ORCID" button → OAuth via [ORCID API public access](https://info.orcid.org/documentation/integration-guide/) → on first link, import user's `educations` + `employments` into OLS `UserAffiliation` rows with `verifiedAt = now()`.
- Add ROR autocomplete on the Profile affiliation form: type "Stanford" → query [ROR API](https://ror.readme.io/) → present matches with their ROR IDs → save the selected `rorId` on the affiliation row.
- Pricing service: `if (isCurrentlyStudent(user.affiliations) && affiliations.some(a => a.verifiedAt && a.type === 'EDUCATION')) → applyStudentDiscount`.

### Trip-wires (must re-evaluate before / when these change)

- **(a) Multi-role users (platform level)**: today `User.role` is scalar. If users genuinely need multiple platform roles, move to a join table. Per-org multi-role is already handled by [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md).
- **(b) Affiliation verification gate**: today self-declared (`verifiedAt: null`). When monetisation gates discounts on verified status, ship: (i) "Sign in with ORCID" OAuth (sets `verifiedAt = now()` on imported affiliations); (ii) `.edu`-domain email auto-verification for EDUCATION affiliations; (iii) optional manual review for edge cases. Use [GitHub Education verification flow](https://education.github.com/discount_requests/application) as the operational baseline.
- **(c) ROR-type lookup for `currentAcademicStatusLabel`**: today the helper returns `OTHER` for any non-student-active-employment because we can't resolve `rorId` to a ROR org type without a ROR API client. Add a `ror-client` service when the RESEARCHER vs INDUSTRY analytics distinction is actually queried; before that the placeholder is honest.
- **(d) Additional ORCID affiliation types**: today `AffiliationType` carries 2 of ORCID's 7 (EDUCATION + EMPLOYMENT). If use cases for DISTINCTION (awards), MEMBERSHIP (society memberships), SERVICE (peer-review service), INVITED_POSITION, or QUALIFICATION appear (e.g. an "Awards" section on the Profile page), add the enum values via single-statement Postgres migration. Resist adding them speculatively.
- **(e) `SITE_ADMIN` scoping**: today `SITE_ADMIN` is a global platform-staff role. If OLS adds tiered platform admin (e.g. a `SUPPORT` staff role who can read tickets but not flip Stripe tiers), evolve via separate `User.adminScopes: AdminScope[]` rather than enum-explosion.
- **(f) Per-affiliation visibility**: ORCID lets users mark each affiliation as public / trusted-parties / private. If OLS adds public Profile pages with selective affiliation display, add `UserAffiliation.visibility: 'public' | 'org' | 'private'` per ORCID's pattern.
- **(g) Affiliation soft-delete**: today removal = hard delete. If audit trail demands soft-delete (e.g. for student-discount fraud investigation), add `deletedAt: DateTime?`.

## Baseline & Deviations

**Baseline:** [ORCID — API tutorial: Read data on a record](https://info.orcid.org/documentation/api-tutorials/api-tutorial-read-data-on-a-record/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://info.orcid.org/documentation/api-tutorials/api-tutorial-read-data-on-a-record/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Affiliation type count | ORCID exposes 7 affiliation types (`educations`, `employments`, `distinctions`, `memberships`, `services`, `invited-positions`, `qualifications`) | OLS v1 adopts 2 (`EDUCATION`, `EMPLOYMENT`) | The 5 omitted types are CV-enrichment categories not needed for OLS use cases (analytics + pricing offers + community filters). Trip-wire (d) extends when use cases appear |
| Organization reference | ORCID stores `organization-name` + `disambiguated-organization` (with ROR ID) | OLS stores `organizationName` (free-text) + `rorId` (optional ROR ID) — same shape | Direct adoption with one rename for Prisma convention (camelCase). ROR client + autocomplete are trip-wire (b) — v1 accepts manual entry |
| Affiliation visibility | ORCID exposes per-affiliation visibility (public / trusted-parties / private) | OLS v1 does not model visibility | OLS Profile pages are not public v1 — visibility is moot. Trip-wire (f) when public profiles ship |
| Identity verification | ORCID iDs are themselves verified via institutional SSO / .edu emails; affiliations marked `trusted` are externally attested | OLS v1 uses `verifiedAt: DateTime?` (null = self-declared) — verification mechanism deferred to trip-wire (b) | Honor system sufficient until monetisation gates on verified affiliations; OAuth ORCID + `.edu` check are the canonical verification paths when activated |
| Platform staff role | Not in ORCID scope (ORCID models people, not SaaS roles) | OLS adopts `SITE_ADMIN` from GitHub Enterprise terminology | Two separate baselines — ORCID for academic identity, GitHub Enterprise for platform-staff naming. Internal consistency: ORCID models who you ARE academically; `SITE_ADMIN` models what you CAN do on the OLS platform |

## Artifacts

- This AgDR
- [ORCID — API tutorial: Read data on a record (affiliation types)](https://info.orcid.org/documentation/api-tutorials/api-tutorial-read-data-on-a-record/) — vendor-docs SourceTier — primary baseline for `UserAffiliation` schema (ORCID's 7 affiliation types)
- [ORCID — Documentation home](https://info.orcid.org/documentation/) — vendor-docs SourceTier — overall ORCID specification
- [ROR — Data structure (organization registry)](https://ror.readme.io/docs/ror-data-structure) — vendor-docs SourceTier — canonical organization-ID registry, source of `rorId` field semantics
- [ROR — About](https://ror.org/about/) — vendor-docs SourceTier — the registry's purpose + Crossref / DataCite / ORCID consumer ecosystem
- [GitHub Enterprise — Roles in an enterprise (Site administrator)](https://docs.github.com/en/enterprise-server/admin/managing-accounts-and-repositories/managing-users-in-your-enterprise/roles-in-an-enterprise) — vendor-docs SourceTier — `SITE_ADMIN` terminology
- [GitHub Education — Student Developer Pack](https://education.github.com/pack) — vendor-docs SourceTier — verified-student-status orthogonal to plan ladder; trip-wire (b) verification reference
- [Slack — Types of roles in Slack](https://slack.com/help/articles/360018112273-Types-of-roles-in-Slack) — vendor-docs SourceTier — confirms mainstream SaaS does NOT expose platform-staff role (Slack/Notion pattern), justifying OLS's deliberate exposure of `SITE_ADMIN`
- [Auth0 — Role-Based Access Control (RBAC)](https://auth0.com/docs/manage-users/access-control/rbac) — vendor-docs SourceTier — RBAC vocabulary
- [OWASP ASVS v4 — V4 Access Control Verification Requirements](https://owasp.org/www-project-application-security-verification-standard/) — standards-body SourceTier — security baseline for role-based authorization
- [NIST SP 800-162 — ABAC Definition and Considerations](https://csrc.nist.gov/publications/detail/sp/800-162/final) — standards-body SourceTier — context for the RBAC-vs-ABAC tradeoff
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — canonical config (verification_config); `UserRole` enum + `AffiliationType` enum + `User` + `UserAffiliation` models
  - [`apps/api/src/auth/casl/casl-ability.factory.ts`](../../../apps/api/src/auth/casl/casl-ability.factory.ts) — CASL abilities branching on `effectiveAccessTier`
  - `apps/api/src/modules/user/affiliation-derivations.ts` _(planned — not yet implemented; the `UserAffiliation` model exists in [schema.prisma](../../../apps/api/prisma/schema.prisma))_ — derived helpers `isCurrentlyStudent` etc.
  - [`apps/web/src/pages/auth/register-page.tsx`](../../../apps/web/src/pages/auth/register-page.tsx) — minimal signup; affiliation widget lives on Profile page
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism this AgDR exercises
  - [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) — CASL authorization stack
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — per-org `OrganizationRole` (orthogonal); `Organization.rorId` shares the ROR namespace with `UserAffiliation.rorId`
  - [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) — `Organization.tier` (access tier on org side); this AgDR's `User.role` no longer carries tier semantics