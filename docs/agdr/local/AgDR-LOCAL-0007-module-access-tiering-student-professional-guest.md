---
id: AgDR-LOCAL-0007
timestamp: 2026-05-28T23:59:30Z
agent: claude-code
model: claude-opus-4-7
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

# Module-access tiering — code-constant module→tier mapping + per-org `Organization.tier` (FREE / PRO + discount ladder) + per-module `ModuleDefinition.guestAccess`

> In the context of OLS beta with off-platform per-seat 3-discount-tier billing, facing module-access gating, I decided code-constant module-tier keysets + `Organization.tier` (FREE/PRO) + `Organization.discount` (STANDARD/EDUCATION/BETA) + `effectiveAccessTier(user, org)` rule + per-module `guestAccess`.

> **Scope note:** this AgDR owns the access **enforcement mechanism** (keysets, `Organization.tier`/`discount` enums, `effectiveAccessTier`, `guestAccess`) — dev-owned, changes when code changes. The **commercial policy** (free-vs-paid rationale, the price amounts, the two-axis data/action gating, students, the billing workflow) is owned by [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) (**executed, canonical**). Any price/policy figures that remain below are **illustrative of the `discount` data-model substrate only** — LOCAL-0028 is the source of truth for amounts and rationale.

## Context

- OLS positioning ties two product-policy axes to module access: (a) **freemium tiering** between BASIC users (apprentissage audience, broad access excluding advanced LIMS tools) and PRO users (lab-pro audience, full LIMS including budget / inventory / equipment / notebook / SOP / quality / supplier / phylogeny / microplate / oos-alert) ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §5 + §2); (b) **zero-friction acquisition** via anonymous guest browse — *"Un visiteur peut explorer les modules gratuits avec un vrai JWT anonyme — pas juste une landing page marketing. Zero friction pour decouvrir la plateforme. Aucun concurrent (AMBOSS, Osmosis, Benchling) ne permet ca."* ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §5).
- **Beta billing reality (PO clarification)**: in beta, the PO manually creates a paying org with a fixed `seatsTotal` (per [LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md), the cap of user accounts the lab can create). Billing happens off-platform (SEPA / virement / contract invoicing, no Stripe yet) at a per-seat annual rate from a 3-value discount ladder:
  - **STANDARD** (private companies / ENTREPRISE) — 1500 €/seat
  - **EDUCATION** (universities, hospitals, institutes, associations — UNIVERSITE / HOPITAL / INSTITUT / ASSOCIATION) — 1050 €/seat
  - **BETA** (beta testers / early partners regardless of OrganizationType) — 300 €/seat
  All paying customers get the same access (PRO). The discount value modulates the price only. Post-beta evolution: Stripe lands, the same `tier` / `discount` flags drive automated invoicing; per-module à-la-carte ("sur-mesure" the associate mentioned) activates trip-wire (b).
- **Industry pattern (3-source triangulation)**: Notion (Free / Plus / Business / Enterprise — [Notion pricing](https://www.notion.com/pricing)), GitHub (Free / Team / Enterprise — [GitHub pricing](https://github.com/pricing)), and Odoo (One App Free / Standard 19.90€/user/mo / Custom 29.90€/user/mo — [Odoo pricing](https://www.odoo.com/pricing-plan)) all use the same shape: free entry tier + paid tier(s) with all-features-included per-user pricing. **Notably, Odoo is NOT per-module à la carte** despite its app-store branding — paying plans include all apps for one per-user fee. OLS adopts the same shape; the per-module à-la-carte is reserved as trip-wire (b) for the sur-mesure path.
- **Identity ≠ access (LOCAL-0001 split, this AgDR aligns)**: per the rewritten [LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md), `User.role = GUEST | USER | SITE_ADMIN` is **pure access control** (anonymous / regular / OLS staff). Academic identity lives in the orthogonal `UserAffiliation` table (ORCID-aligned) and only feeds future pricing offers + analytics. Access tier is now driven by `Organization.tier`, not by `User.role`. The old `STUDENT` / `PROFESSIONAL` roles are removed in LOCAL-0001's migration.
- **Drift between code and CONVENTIONS to resolve**: [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Source de verite : registry vs catalogue" claims *"Le **backend catalogue** (`data.sql` / API `/api/modules`) est la source de verite pour la logique metier (prix, acces, verrouillage)"*. The actual implementation in [`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) is purely code-driven: 3 constant keysets (`MUNIN_ATLAS_KEYS` = `['bacteriology', 'mycology']`, `HUGIN_LAB_COMMON_KEYS` ≈ 20 utility modules, `HUGIN_LAB_PROFESSIONAL_KEYS` ≈ 15 LIMS modules) + `getAccessibleModuleKeys(role)`. No `data.sql`, no `module_catalogue` DB table. CONVENTIONS must be updated to reflect the truth (Consequences §CONVENTIONS.md fix).
- Guest mode is implemented end-to-end: backend [`DenyGuestGuard`](../../../apps/api/src/auth/deny-guest.guard.ts) rejects mutations from `GUEST` users; frontend [`GuestModuleGuard`](../../../apps/web/src/router/index.tsx) redirects guests from non-`guestAccess: 'read'` modules to the platform hub. Per-module opt-in: `guestAccess: 'read'` is declared on **4 of 36** `ModuleDefinition` objects (`bacteriology`, `biotools`, `buffer-calc`, `mycology`); three more declare it explicitly `'none'` (`calendar`, `chat`, `video-call`) and the rest default to `'none'` ([features/](../../../apps/web/src/features/)).
- The paved road has no AgDR on SaaS tier modelling or freemium gating mechanisms. AgDR-0095 (rate limiting), AgDR-0097 (Stripe), AgDR-0148 (Unleash feature flags) are orthogonal mechanisms. Confirmed gap via `grep -i "tier|freemium|access|module-access" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| A — Code-constant keysets + only `User.role` to gate (no per-org tier) | Simplest; zero migration | Insufficient for beta org-level billing (one org pays for N seats); would require flipping each member's role manually + reverting on departure — operationally fragile |
| B — Full DB-driven `module_catalogue` + `OrganizationModuleAccess` join for per-module à-la-carte from day 1 | Maximum flexibility; future-proof | Over-engineered for beta (orgs buy whole tier, not à la carte); Odoo itself does not do this; two new tables + seed parity + tests; admin UI complexity |
| C — Frontend `ModuleDefinition.tier`, backend infers | Single source aligned with [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) | Loses backend authorisation independence — frontend-supplied tier could be faked; OWASP ASVS L2 violation ([AgDR-0131](../AgDR-0131-application-security-baseline-owasp-asvs-l2.md)) |
| **D — Hybrid: code-constant module→tier keysets + `Organization.tier = FREE/PRO` (binary access) + `Organization.discount = STANDARD/EDUCATION/BETA` (orthogonal pricing) + `effectiveAccessTier(user, org)` service rule + per-module `guestAccess` (chosen)** | Matches beta billing operationally (mark `Org.tier=PRO`, all members inherit PRO access; pick `discount` for invoice amount); matches Notion / GitHub / Odoo pattern (Free / paid, no per-module à la carte); minimal migration (2 enums + 2 columns on `Organization`); type-safe constants stay in code; backend-authorised; clean trip-wire path to Stripe (a) and sur-mesure (b) | One Prisma migration; `effectiveAccessTier` is a new service helper (~5 LOC); admin UI for `tier`/`discount` flipping not built yet (Prisma Studio / SQL until then) |
| E — `Unleash` feature-flagged tier mapping ([AgDR-0148](../AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md)) | Flexible runtime; admin UI free | Abuse of the tool — Unleash is for experiments/rollout, not product-tier modelling |

## Decision

Chosen: **Option D — code-constant module→tier keysets + `Organization.tier` (binary FREE/PRO) + `Organization.discount` (3-value pricing ladder) + `effectiveAccessTier(user, org)` rule + per-module `guestAccess`**, because:

1. **Matches beta billing operationally**: PO marks an org as `tier=PRO` + picks `discount` for per-seat invoicing. All members inherit PRO access without flipping individual `User.role`s. Departure = membership-row deletion, no role-revert needed.

2. **Mainstream SaaS pattern (3-source verified)**: Notion, GitHub, Odoo all use Free + paid tier(s) with all-features-included pricing, NOT per-module à la carte. OLS adopts the same shape. Per-module is reserved for the sur-mesure path (trip-wire b).

3. **Identity ≠ access (alignment with LOCAL-0001 rewrite)**: `User.role` is now minimal access-control (GUEST/USER/SITE_ADMIN). Access tier lives on `Organization.tier`. Academic identity (the `UserAffiliation` table) is orthogonal and unrelated to access. Each axis on its right substrate.

4. **`tier` ⟂ `discount` split is honest**: the access decision (which modules you can see) and the price decision (how much per seat) change for different reasons + at different cadences. Two paying orgs at `tier=PRO` get the same access; one paying `STANDARD` and one paying `EDUCATION` differ only on the invoice. Mixing them into a single 4-value enum (`FREE/PRIVATE/PUBLIC/BETA_PARTNER`) loses the structural split.

5. **Minimal migration scope**: 2 enums + 2 columns on `Organization`. Per CLAUDE.local.md "Override gate: DB schema" (zero users in prod), `pnpm prisma migrate dev` runs cleanly.

6. **Type-safe module→tier mapping stays in code**: which modules belong to which tier (BASIC vs PRO) is a product policy that changes via PR review. Which orgs are on which tier is per-org state that changes via Prisma Studio / Stripe webhook. Two cadences, two substrates.

7. **Backend authorisation independence preserved**: `effectiveAccessTier` is a backend service computation. The frontend can hint UI but never decides authorisation — OWASP ASVS L2 satisfied ([AgDR-0131](../AgDR-0131-application-security-baseline-owasp-asvs-l2.md)). Option C rejected on that ground.

8. **Per-module `guestAccess` is the right grain for guest opt-in**: matches Notion's per-page Publish toggle pattern ([Notion — Public pages](https://www.notion.com/help/public-pages-and-web-publishing)), at the OLS module-manifest grain. Each module-author opts in to guest read in their `definition.ts`. Backend `DenyGuestGuard` rejects mutations across the board for guests.

9. **Override mechanism**: paved-road has no decision on SaaS tier modelling. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The OLS-specific tier mapping + discount ladder is non-generalisable.

10. **Boring choice (0 McKinley innovation tokens)**: binary tier flag + discount enum + max-style composition rule is the standard SaaS tier-resolution recipe (Notion / GitHub / Odoo verified).

11. **`meta-policy` synthesis kind**: this AgDR is an internal product policy. No transverse standard prescribes "how to model SaaS tiers". R44 user-validation gate fires accordingly.

## Consequences

### Schema migration (immediate, lands alongside LOCAL-0001's migration)

Add to [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) near the existing `Organization` model:

```prisma
enum OrganizationTier {
  FREE  // default; BASIC-effective access for members
  PRO   // members inherit full LIMS access (all modules)
}

enum OrganizationDiscount {
  STANDARD   // 1500 €/seat — private companies (ENTREPRISE)
  EDUCATION  // 1050 €/seat — universities/hospitals/institutes/associations
  BETA       // 300 €/seat — beta testers, early partners
}

model Organization {
  // ... existing fields ...
  tier      OrganizationTier      @default(FREE)
  discount  OrganizationDiscount? // null when tier=FREE; required when tier=PRO
  paidUntil DateTime?             @db.Timestamptz()  // off-platform billing period end
  // ... existing relations ...
}
```

`discount` is nullable but expected non-null for `tier=PRO` orgs — enforce via a service-layer invariant on tier flip (not a DB constraint, because Postgres CHECKs are awkward to migrate). Per-seat prices are policy data, not decision data — they live in a code constant map `Record<OrganizationDiscount, number>` in `apps/api/src/modules/module-access/pricing.ts` _(planned — per-seat billing is off-platform today; the price map is not yet a code constant)_ so price changes ship via PR review.

Per CLAUDE.local.md DB schema override gate (zero users in prod), `pnpm prisma migrate dev --name add_organization_tier_and_discount` runs cleanly. Bundle with LOCAL-0001's migration into one Prisma migration to land both schema changes atomically.

### Effective access tier computation

The shipped service helper (`apps/api/src/auth/access-tier.ts`) resolves a **binary** `FREE | PRO` tier **asynchronously** from the user's org membership. The originally-planned 4-value `GUEST | BASIC | PRO | SITE_ADMIN` collapsed in implementation: **GUEST** is handled separately by `GuestModuleGuard` (per-module `guestAccess`), **SITE_ADMIN** folds into `PRO`, and the **BASIC** audience tier ships under the value `FREE`. "BASIC" therefore survives only as the *audience/commercial* label (LOCAL-0028); the *technical* tier value is `FREE`.

```typescript
// apps/api/src/auth/access-tier.ts (verified)
export type AccessTier = 'FREE' | 'PRO';

export async function effectiveAccessTier(
  prisma: PrismaService,
  user: Pick<AuthUser, 'id' | 'role'>,
): Promise<AccessTier> {
  if (user.role === 'SITE_ADMIN') return 'PRO';
  if (!user.id) return 'FREE';                       // anonymous → FREE
  const proMembership = await prisma.organizationMembership.findFirst({
    where: { userId: user.id, status: 'ACTIVE', organization: { tier: 'PRO' } },
    select: { id: true },
  });
  return proMembership ? 'PRO' : 'FREE';
}
```

`module-access.controller.ts` `getAccessibleModuleKeys(role, tier)` consumes the resolved `tier` (from `effectiveAccessTier(prisma, user)`), never raw `user.role` for the tier decision (it still short-circuits `role === 'GUEST' → []`).

### Canonical config (the module→tier mapping, in code)

[`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) is the source of truth for the modules→tier mapping (verification_config). Keyset names stay as they are today (the rename to `BASIC/PRO` is out of scope for this AgDR — focus on the data model):

| Keyset | Accessible to tier | Modules |
|---|---|---|
| `MUNIN_ATLAS_KEYS` (2) | FREE + PRO | bacteriology, mycology |
| `HUGIN_LAB_COMMON_KEYS` (22) | FREE + PRO | annotation, archive, biblio-watch, biotools, buffer-calc, calendar, collection, contact, favorites, file-storage, history, mail, meeting, messaging, note, notification, quickshare, reference, reservation, signet, support, video-call |
| `HUGIN_LAB_PROFESSIONAL_KEYS` (15) | PRO only | budget, cell-count, cell-culture, equipment, inventory, microplate, notebook, oos-alert, organization, phylogeny, project, sop, storage-location, supplier, validation |
| (none) | GUEST | guests reach only modules declaring `guestAccess: 'read'` in their `ModuleDefinition` (currently `bacteriology`, `biotools`, `buffer-calc`, `mycology` — **4 modules**) |

`getAccessibleModuleKeys(role, tier)` algorithm (shipped — `SITE_ADMIN` already resolved to `tier='PRO'` upstream):
- `role === 'GUEST'` → `[]` (guests reach allowed modules via `GuestModuleGuard` reading per-module `guestAccess`, not via this method).
- `tier === 'FREE'` (registered USER on a FREE org / no org) → `MUNIN_ATLAS_KEYS ∪ HUGIN_LAB_COMMON_KEYS`.
- `tier === 'PRO'` (USER on a PRO org, or SITE_ADMIN) → all modules.

> **Pending de-overload ([LOCAL-0030](AgDR-LOCAL-0030-module-kind-classification-notifications-system-modulekey-de-overload.md)).** `HUGIN_LAB_COMMON_KEYS` above still carries **non-product** keys (`annotation`, `archive`, `collection`, `favorites`, `history`, `notification`, `signet`, `file-storage`) — these are SYSTEM / CROSS-CUTTING / SHARED-SERVICE surfaces (AgDR-0224 / LOCAL-0030), not tier-gated products, and LOCAL-0030 removes them so the gating catalogue lists **only `kind:'product'` keys**. The AI-egress allow-list `ALL_MODULE_KEYS` (LOCAL-0029) that today reuses this set is split into its own constant so the narrowing does not shrink it. This table reflects the **current** code; the narrowing is the LOCAL-0030 implementation step.

(Note) Frontend registry has 36 modules; backend keysets enumerate 39 keys (2 + 21 + 16). `biotools` is now reconciled into `HUGIN_LAB_COMMON_KEYS`; registry↔catalogue parity is guarded by the `run-modulekey-catalogue-sync` fitness check (trip-wire (c) — **wired into `scripts/fitness/run-all.ts`** so `pnpm fitness:check` runs it, and extended to overlay-slug parity per [AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md)).

### Guest mode opt-in contract

Per-module `guestAccess?: 'none' | 'read'` on `ModuleDefinition` ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)). Default `'none'` = locked. Opt-in `'read'` = guest can view; mutations rejected by backend `DenyGuestGuard`.

Frontend enforcement: `GuestModuleGuard` ([`apps/web/src/router/index.tsx`](../../../apps/web/src/router/index.tsx)) redirects guests from non-`'read'` modules to the platform hub (`/atlas` or `/lab` per [LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)).

Backend enforcement: `DenyGuestGuard` ([`apps/api/src/auth/deny-guest.guard.ts`](../../../apps/api/src/auth/deny-guest.guard.ts)) decorates every mutating endpoint.

The two guards together implement Notion's *"Anyone on the web can view it / Visitors cannot modify the underlying workspace"* model at module grain.

### Beta billing workflow

The off-platform billing workflow (PO sets `tier` / `discount` / `seatsTotal` / `paidUntil` in Prisma Studio; invoice = `seatsTotal × PRICE[discount]` annually; renewal reviewed at `paidUntil`) is **canonical in [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)**. This AgDR provides only the `Organization` data-model fields that workflow operates on.

### CONVENTIONS.md fix (follow-up commit)

[`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Source de verite : registry vs catalogue" currently states *"Le **backend catalogue** (`data.sql` / API `/api/modules`) est la source de verite pour la logique metier (prix, acces, verrouillage)"*. Update to: *"Module→tier mapping est code-driven dans `module-access.controller.ts` (3 keysets). Tier-attribution org→tier est DB-driven via `Organization.tier`. Pricing est code-driven via `Record<OrganizationDiscount, number>`. Pas de table `module_catalogue` séparée; `effectiveAccessTier(user, org)` compose les deux."*

### `AppModuleDto` field semantics

[`apps/api/src/modules/module-access/dto/app-module.dto.ts`](../../../apps/api/src/modules/module-access/dto/app-module.dto.ts) ships `price: number | null`, `locked: boolean`, `adminOnly: boolean`. Today hardcoded `price: null`, `locked: false`, `adminOnly: false`. Reserved:
- `price`: per-seat €amount when Stripe lands (computed from `Organization.discount`).
- `locked`: org-specific lock state (trial ended, payment overdue) — DB-driven.
- `adminOnly`: super-admin internal panels — set when those ship (trip-wire f).

### Trip-wires (must re-evaluate before / when these change)

- **(a) Stripe integration ([AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md))**: Stripe webhook flips `Organization.tier` + writes `paidUntil` automatically. Add `Organization.stripeSubscriptionId` field. The data model shape stays the same — just automated.
- **(b) Per-module à-la-carte (sur-mesure)**: add `OrganizationModuleAccess` join table on `Organization` with `(orgId, moduleKey)` unique + optional `expiresAt`. `effectiveAccessTier` extends to check overrides first: if explicit per-module access exists → use it; else fall back to tier-based mapping. Triggers when sur-mesure customers come — the associate mentioned this is the "premium" path with setup fees. *Note: Odoo itself does NOT do per-module à-la-carte despite the app-store branding — this is genuinely OLS-specific if pursued.*
- **(c) Backend ↔ frontend `moduleKey` drift** — **realized & wired**: `scripts/fitness/run-modulekey-catalogue-sync.sh` compares `registry.getAll().map(m => m.moduleKey)` against the backend keysets union and fails on either-side drift. It is **registered in the `scripts/fitness/run-all.ts` VERIFIERS array** so `pnpm fitness:check` actually runs it — a prior gap (the script existed but was never registered, so the harness silently skipped it; the doc claimed "mechanical" while the code did not run it) is closed by this change. Per [AgDR-0231](../AgDR-0231-polymorphic-entity-identifiers-canonical-slug.md) the check is **extended** beyond `definition.ts` to also assert every overlay-resolved `entityType` (the `createCollectionPage` / `createDrilldownPage` default, after declared overrides) is a member of the canonical morph map `ENTITY_TYPE_SLUGS` — catching the `page.tsx` plural-vs-singular divergence that `definition.ts`-only scanning was structurally blind to. `biotools` (frontend, formerly absent from the keysets — un-gated server-side) was the original gap, now reconciled into `HUGIN_LAB_COMMON_KEYS`. Frontend 36 modules; backend keysets 39 keys.
- **(d) Guest-mode telemetry**: if guest-mode usage <2% of `/api/modules/accessible` over a quarter, the freemium-acquisition pitch in `avantages-concurrentiels.md` §5 isn't delivering — review CTA / module subset / conversion funnel.
- **(e) BASIC-vs-PRO boundary recalibration**: if telemetry shows BASIC users frequently hitting paywalls on a PRO tool (e.g. `inventory`, `notebook`), the boundary is too strict — promote modules from `HUGIN_LAB_PROFESSIONAL_KEYS` to `_COMMON_KEYS` deliberately. (This is the lever that resolved audit #15: `buffer-calc` — a stateless calculator with `guestAccess:'read'`, free per [LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)'s consume-vs-produce rule — was promoted to `_COMMON_KEYS`, removing the frontend-guest-read vs backend-PRO-403 contradiction.)
- **(f) `AppModuleDto.adminOnly` adoption**: when super-admin panels ship (user management, billing dashboard, system-health), set `adminOnly: true` — adds a 4th access tier (ADMIN-only modules).
- **(g) `discount` taxonomy erosion**: if customer types accumulate beyond the 3 enum values (e.g. `RESELLER`, `PARTNER_INSTITUTION`), extend the enum or migrate to a `pricing_plan` table. Keep `tier` binary regardless.
- **(h) CONVENTIONS.md follow-up enforcement**: if the CONVENTIONS §"Source de verite" line still claims pure DB-catalog at 30 days post-merge, write the follow-up commit.

## Baseline & Deviations

**Baseline:** [Odoo — Pricing](https://www.odoo.com/pricing-plan) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://www.odoo.com/pricing-plan
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Pricing dimension | Odoo: per-user monthly (€19.90 Standard / €29.90 Custom) | OLS: per-seat annual (1500 / 1050 / 300 € depending on `discount`) | OLS targets longer-cycle academic-org contracts (annual budget cycles vs Odoo's monthly SaaS); per-seat instead of per-user matches the lab-as-tenant model where the org pre-buys capacity |
| Tier count | Odoo: 3 tiers (One App Free / Standard / Custom) | OLS: binary (FREE / PRO) | Beta has 1 paid tier (PRO); the Custom-equivalent (sur-mesure with per-module) is deferred to trip-wire (b). Simpler beta surface |
| Discount mechanism | Odoo: no built-in discount ladder (uniform per-user price) | OLS: 3-value `Organization.discount` (STANDARD / EDUCATION / BETA) | OLS academic positioning explicitly differentiates education vs private pricing (1050 € vs 1500 €); Odoo's audience doesn't need this distinction |
| App selection | Odoo: One App Free = pick 1 app; paid = all apps | OLS: FREE = BASIC modules (Atlas + Lab common) subset; PRO = all modules | OLS positions BASIC as "apprentissage + utility tools" (not "1 arbitrary app"); the curated BASIC subset is the freemium acquisition vehicle (per [`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §5) |
| Anonymous access | Odoo: no guest mode | OLS: per-module `guestAccess: 'read'` opt-in | OLS pitch §5 explicitly differentiates on zero-friction anonymous browse — load-bearing for student-acquisition funnel |

## Artifacts

- This AgDR
- [Odoo — Pricing](https://www.odoo.com/pricing-plan) — vendor-docs SourceTier — primary baseline (Free / Standard / Custom — confirmed NOT per-module despite app-store branding)
- [Notion — Pricing](https://www.notion.com/pricing) — vendor-docs SourceTier — Free/Plus/Business/Enterprise tier-as-attribute pattern
- [GitHub — Pricing](https://github.com/pricing) — vendor-docs SourceTier — Free/Team/Enterprise tier-as-attribute pattern
- [Notion — Public pages and web publishing](https://www.notion.com/help/public-pages-and-web-publishing) — vendor-docs SourceTier — opt-in publish/unpublish toggle baseline for guest mode
- [OWASP ASVS v4 — V4 Access Control Verification Requirements](https://owasp.org/www-project-application-security-verification-standard/) — standards-body SourceTier — backend authorisation independence (Option C rejection grounding)
- Code surface this AgDR governs:
  - [`apps/api/src/modules/module-access/module-access.controller.ts`](../../../apps/api/src/modules/module-access/module-access.controller.ts) — canonical config (verification_config)
  - [`apps/api/prisma/schema.prisma`](../../../apps/api/prisma/schema.prisma) — `OrganizationTier` + `OrganizationDiscount` enums + new `Organization` columns
  - [`apps/api/src/modules/module-access/dto/app-module.dto.ts`](../../../apps/api/src/modules/module-access/dto/app-module.dto.ts) — DTO shape (with reserved billing fields)
  - [`apps/api/src/auth/deny-guest.guard.ts`](../../../apps/api/src/auth/deny-guest.guard.ts) — backend guest mutation rejection
  - [`apps/web/src/router/index.tsx`](../../../apps/web/src/router/index.tsx) — `GuestModuleGuard` redirect logic
  - [`apps/web/CONVENTIONS.md`](../../../apps/web/CONVENTIONS.md) §"Source de verite : registry vs catalogue" — updated per Consequences §CONVENTIONS.md fix
  - [`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §5 — marketing pitch this AgDR encodes
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism this AgDR exercises
  - [AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md) — Stripe stack that trip-wire (a) hands off to
  - [AgDR-0131](../AgDR-0131-application-security-baseline-owasp-asvs-l2.md) — OWASP ASVS L2 (backend authorisation independence)
  - [AgDR-0148](../AgDR-0148-unleash-as-feature-flag-platform-with-openfeature-sdk.md) — Unleash flags (Option E rejected here)
  - [AgDR-LOCAL-0001](AgDR-LOCAL-0001-user-role-academic-enum.md) — `User.role` (GUEST/USER/SITE_ADMIN) + the `UserAffiliation` table (orthogonal identity); this AgDR's `effectiveAccessTier` composes with `User.role`
  - [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) — platform split the keysets honor (`MUNIN_ATLAS_KEYS` ⟂ `HUGIN_LAB_*_KEYS`)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — `ModuleDefinition.guestAccess` field
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — `Organization` model (tier + discount + paidUntil land here); per-org-membership the seats cap