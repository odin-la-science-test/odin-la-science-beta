---
id: AgDR-0204
timestamp: 2026-05-29T02:30:00Z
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
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/labels-vs-prisma-enums-open-world-closed-world-classification.md
---

# Labels system (open-world, system + user extensible) vs Prisma enums (closed-world, drives logic) — explicit boundary for classification fields

> In the context of multi-domain SaaS facing the classification-field design choice, I decided Prisma enums when the value drives logic (CWA) and Labels (`/api/labels/{module}/{category}`) when the value is for display/organisation only (OWA), accepting two parallel mechanisms.

## Context

- Every SaaS has classification fields ("type", "category", "status", "priority", ...). They split cleanly along an HCI / data-modelling axis:
  - **Closed-world classification (CWA)** — the value drives logic (CASL ability switch, validation rule, business-flow branch). Adding a new value requires code change. Set membership is authoritative.
  - **Open-world classification (OWA)** — the value is for display, filter, sort, user-organisation. Users may invent new values (tags, custom categories). Set membership is incomplete + evolving.
- Wikipedia formalises the distinction ([Open-world assumption](https://en.wikipedia.org/wiki/Open-world_assumption)):
  - **CWA**: *"what is not currently known to be true must be false"* — appropriate when *"the knowledge base is definitively complete"*, *"you need deterministic, definitive responses"*.
  - **OWA**: *"lack of knowledge does not imply falsity"* — appropriate when *"data sources are genuinely incomplete or evolving"*, when *"you must avoid false negatives from assuming missing data means non-existence"*.
- Without an explicit boundary rule, SaaS codebases drift toward two failure modes:
  - **Enum sprawl**: every classification becomes a Postgres enum (because Prisma makes it ergonomic), forcing a migration for every new value, foreclosing user customisation.
  - **String soup**: every classification becomes `VARCHAR`, losing exhaustiveness checks (CASL `switch` silently routes new strings to no-abilities), erosion of business-rule integrity.
- The paved road has Prisma as the ORM ([AgDR-0084](AgDR-0084-prisma-as-the-orm.md)) but no explicit AgDR on the enum-vs-string-with-vocab choice. Confirmed gap.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Two parallel mechanisms: Prisma enum (CWA, drives logic, schema migration cost) + Labels system (`/api/labels/{module}/{category}`, OWA, system + user extensible, no schema migration) — explicit boundary rule (chosen)** | Honors the OWA/CWA distinction (Wikipedia-grounded); CASL `switch (entity.role)` keeps exhaustiveness checks where logic is driven; user-extensibility where it adds value (tags, custom categories); no enum-sprawl + no string-soup; backend governance via the labels endpoint pattern | Two mechanisms to learn; per-field decision discipline (developer must classify "does this drive logic?"); migration when a Label promotes to enum (rare but happens — graduate to CWA) |
| B — All Prisma enums | One mechanism; exhaustive | Forces schema migration for every new value; foreclosure of user customisation; doesn't scale to user-curated taxonomies (every user tag = a migration) |
| C — All free-form strings | Maximum flexibility | Loses exhaustiveness; CASL switch becomes default-fall-through anti-pattern; rule integrity erodes; typos produce silent bad data |
| D — Enum + free-form string `other: String?` per row | Hybrid escape hatch | Doesn't solve the systemic question; still requires migration for first-class members; `other` becomes a junk drawer |
| E — Polymorphic vocabulary tables (`Term` master + `TermClassification` per-entity) | Maximum flexibility for OWA case | Over-engineering for v1; nested relations slow down queries; only needed when one taxonomy serves N domains. Reserve as trip-wire |

## Decision

Chosen: **Option A — Prisma enum for CWA (logic-driving) + Labels system for OWA (display/user-organisation)**, because:

1. **Honors Wikipedia-grounded OWA/CWA distinction**: closed-world for *"deterministic, definitive responses"* (CASL abilities, business rule branches); open-world for *"evolving, incomplete data sources"* (user tags, display categories).

2. **Resolves the two systemic failure modes** (Options B + C rejected): enum sprawl (B) foreclosures user customisation; string soup (C) erodes business-rule integrity. The two-mechanism split avoids both.

3. **Explicit decision rule per field**: when introducing a classification field, ask:
   - *"Does any `switch (entity.field)` or `if (entity.field === ...)` exist in business logic, CASL abilities, validators, audit rules?"* → **Prisma enum (CWA)**.
   - *"Or does the field only feed display, filter chips, sort, user-organisation?"* → **Labels (OWA)**.

4. **Labels system shape**: `Label { id, module, category, value, isSystem, ownerId? }` + `/api/labels/{module}/{category}` endpoint (GET/POST/DELETE). `isSystem` distinguishes seeded vocab from user-added entries. Per-(module, category) namespace prevents collision.

5. **Migration path Label → enum** (rare): when a Label grows business logic (e.g. "we now need to gate `status='URGENT'` differently"), graduate to enum. Expand-contract per [AgDR-0085](AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md): add enum, dual-write, backfill, drop string.

6. **Boring choice (0 McKinley innovation tokens)**: OWA/CWA is foundational data-modelling. Two-mechanism split is the textbook answer.

7. **`standard-adoption` synthesis kind**: this AgDR adopts the OWA/CWA distinction + Prisma enum mechanism verbatim.

## Consequences

### Canonical contract (tier 3 checklist)

A checklist (`fragments/checklists/labels-vs-prisma-enums-open-world-closed-world-classification.md`) enumerates the decision rule + Labels shape conformance.

### Decision rule (mandatory per field)

| Trigger | Choose |
|---|---|
| `switch (entity.field)` / `if (entity.field === ...)` in business logic, CASL abilities, validators, audit rules | **Prisma enum (CWA)** |
| Only feeds display labels, filter chips, sort order, user-organisation | **Labels (OWA)** |
| Both? (rare) | Start CWA enum + use a `secondaryTags: String[]` OWA companion for the open dimension |

### Labels system shape

```prisma
model Label {
  id        BigInt   @id @default(autoincrement())
  module    String   @db.VarChar(50)   // e.g. "inventory", "contacts"
  category  String   @db.VarChar(50)   // e.g. "type", "priority"
  value     String   @db.VarChar(100)  // the actual label
  isSystem  Boolean  @default(false)   // true = seeded vocab; false = user-added
  ownerId   BigInt?                    // null for system labels; otherwise per-user
  createdAt DateTime @default(now())

  @@unique([module, category, value])
  @@index([module, category])
}
```

REST endpoints:
- `GET /api/labels/{module}/{category}` — list system + user labels.
- `POST /api/labels/{module}/{category}` — user adds a label (validate uniqueness within `(module, category)`).
- `DELETE /api/labels/{module}/{category}/{value}` — user removes their own label (admin removes system).

### Composition with other paved-road AgDRs

- **[AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma)** — enum syntax + migration.
- **[AgDR-0085](AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md) (expand-contract)** — Label → enum graduation path.
- **[AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod)** — enums use `z.enum()`; Labels use `z.string().min(1)` + (optional) runtime cross-check against the labels endpoint.
- **[AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL)** — exhaustiveness checks on enum switches.

### Frontend pattern

For Labels-typed fields, the canonical frontend control is a `<LabelSelect module="..." category="..." />` component that fetches the labels endpoint + offers a "+ Add new" button. For enum-typed fields, `<EnumSelect>` driven by the Prisma-generated enum type.

### Trip-wires

- **(a) Enum sprawl audit**: periodic review of all `enum` blocks in `schema.prisma`. Any enum with >15 values is a candidate for OWA migration; any enum with no `switch` references is a candidate for OWA migration.
- **(b) Label promotion to enum**: when a Label gets business logic added, schedule the expand-contract migration. Document the rationale in the migration message.
- **(c) Per-org Label scoping**: today Labels are global OR per-user. When per-org scoping is needed (e.g. "this lab's custom inventory types"), add `orgId: BigInt?`. Per-org Label collision rules: org-scoped labels override system labels within the org's namespace.
- **(d) Label internationalisation**: Label values are stored as their canonical key; display uses the i18n stack ([AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md)) per consumer convention.
- **(e) Label deletion + referential integrity**: deleting a Label that's referenced by entities is a soft anti-pattern; either prevent (recommended) or null-out the referencing fields. Document per-consumer.
- **(f) Polymorphic vocabulary cross-module sharing** (Option E activation): when ≥3 modules need the same vocabulary (e.g. a global "priority" Label shared across 5 modules), promote to a shared `module='global'` namespace.

## Baseline & Deviations

**Baseline:** [Wikipedia — Open-world assumption](https://en.wikipedia.org/wiki/Open-world_assumption) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260527072027/https://en.wikipedia.org/wiki/Open-world_assumption
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- CWA mapped to Prisma enum (deterministic, definitive responses; business-rule branches).
- OWA mapped to Labels (evolving, incomplete, user-extensible).
- Explicit choice per field (the *"successful formalization ... cannot avoid an explicit revelation of whether the implicit logical backgrounds are based on CWA or OWA"* Wikipedia quote).

## Artifacts

- This AgDR
- [Wikipedia — Open-world assumption (CWA vs OWA)](https://en.wikipedia.org/wiki/Open-world_assumption) — community-repo SourceTier — primary baseline
- [Prisma — Data model (enum syntax)](https://www.prisma.io/docs/orm/prisma-schema/data-model/models) — vendor-docs SourceTier — Prisma enum mechanism
- [Schema.org](https://schema.org/) — community-repo SourceTier — open-world vocabulary precedent
- [Wikipedia — Folksonomy](https://en.wikipedia.org/wiki/Folksonomy) — community-repo SourceTier — user-extensible taxonomy precedent (delicious.com, Flickr tags)
- Related AgDRs:
  - [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) — Prisma
  - [AgDR-0085](AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md) — expand-contract (Label → enum graduation)
  - [AgDR-0065](AgDR-0065-zod-as-validation-library.md) — Zod (`z.enum()` vs `z.string()`)
  - [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) — CASL exhaustiveness checks
  - [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) — Label value display via i18n
