---
id: AgDR-LOCAL-0042
timestamp: 2026-06-12T12:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-12
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/src/modules/organization/organization.controller.ts
governs:
  - apps/api/prisma/schema.prisma
  - apps/api/src/modules/organization/organization.controller.ts
---

# Manual PRO provisioning — one SITE_ADMIN-only audited endpoint to set `Organization.tier` / `discount` / `paidUntil`

> In the context of OLS beta needing to take a first payment before Stripe (AgDR-0097), facing how the PO flips an org to PRO, I decided one SITE_ADMIN-only, audited `POST /organizations/:id/provisioning` setting tier, discount and `paidUntil` (replacing Prisma Studio), reusing the shipped `RolesGuard` and `AuditService`, accepting it stays manual until Stripe automates it.

## Context

Why now: the first paying lab signs before any Stripe integration exists. Off-platform billing (SEPA or invoice, per [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)) needs exactly one technical move: flip that org to PRO with a paid-through date. Everything else (access gating, seats) already ships.

**Gate A — existing AgDRs** (AgDR-0182 forced retrieval; read, not contradicted):

- **[AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)** (parent). Owns the enforcement mechanism plus the `Organization.tier` (`FREE` / `PRO`) and `discount` data model, and explicitly states the admin UI for tier and discount flipping is **not** built yet (Prisma Studio or SQL until then) plus trip-wire (f) `AppModuleDto.adminOnly` for super-admin panels. This AgDR **executes** that trip-wire: the endpoint is that admin write-path. Its Consequences also list a `paidUntil` column that was **planned but never migrated** (verified absent from `apps/api/prisma/schema.prisma`; the live enums are `OrgTier` and `OrgDiscount`, not the `OrganizationTier` / `OrganizationDiscount` the prose wrote — a doc-to-code drift this AgDR closes).
- **[AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)** (parent). Owns the commercial policy plus the off-platform billing workflow (PO sets `tier`, `discount`, `seatsTotal`, `paidUntil`) and trip-wire (b) (Stripe lands, automates tier flips). This endpoint is the **manual precursor** that trip-wire (b) later automates; it must write the same columns.
- **[AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md)** (sibling, deferred). The future PSP; its webhook handler will flip `Organization.tier` and write `paidUntil`. This endpoint is deliberately the **same write** done by a human, so when Stripe lands the service method is reused by the webhook and only the trigger changes. No throwaway.
- **[AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)** (sibling, governs the audit). OLS already ships the in-app, hash-chained, append-only `AuditService.record` (`apps/api/src/common/audit/audit.service.ts`, header cites AgDR-0136); a billing mutation is in 0136's mandatory event allowlist (`billing.subscription.changed`). The endpoint emits through this existing service — no new audit mechanism.
- **[AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md)** (sibling, checked). The authz stack; the admin gate is the existing `UseGuards(RolesGuard)` + `Roles(UserRole.SITE_ADMIN)` idiom already used by `GET /organizations/admin`, reused verbatim — no new guard.
- **[AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md)** (sibling, checked). Org-ownership + `createdById` attribution + audit idiom; unrelated to billing but confirms the attribution / audit pattern this endpoint follows.

**Gate B — scope:** LOCAL (business-domain). The decision is an admin operation over OLS's own LOCAL `OrgTier` / `OrgDiscount` enums. The generic primitives — an RBAC-gated admin route and an audited state mutation — are already paved (AgDR-0135, AgDR-0136); there is no net-new generalisable primitive to push upstream to `sensa-paved-road`. Hence **pure LOCAL**, no kernel/mapping split. It sits one notch above issue-only only because it adds a schema column, opens a new audited billing write-surface, and records a security baseline (OWASP logging of admin and billing changes).

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| A — Keep Prisma Studio / raw SQL (status quo per LOCAL-0007) | Zero code | Unaudited (bypasses the AgDR-0136 hash chain; Prisma Studio is exactly the gap class 0136 names); PO-laptop-only; no DTO validation; no record of who flipped what and when |
| B — Build the full super-admin billing dashboard now | Complete | Mini-product (LOCAL-0007 trip-wire (f) is explicitly deferred); over-built for one beta customer; not the piece needed to take the first payment |
| **C — One SITE_ADMIN endpoint `POST /organizations/:id/provisioning` carrying `tier`, `discount` and `paidUntil`, audited via `AuditService`, reusing `RolesGuard` (chosen)** | Smallest move that takes a payment; audited (AgDR-0136); validated DTO; **same columns** the Stripe webhook will write (AgDR-0097 forward-compat); reuses existing guards and services | Manual until Stripe; needs the `paidUntil` migration LOCAL-0007 deferred; one new write surface to test |
| D — Wait for Stripe (AgDR-0097) | No interim code | Blocks the first sale indefinitely; Stripe is a multi-week build; the payment is off-platform anyway |

## Decision

Chosen: **Option C**, because:

1. **It is the minimum technical unit of a first payment.** Off-platform billing ([AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md)) needs only a PRO flip plus a paid-through date. This endpoint is that, and nothing more.
2. **Audited by construction.** The write goes through the shipped `AuditService.record` with action `billing.org.provisioned`, `actorType: user`, `targetType: organization`, `targetId` the org id, payload `{ tier, discount, paidUntil }` — extending the AgDR-0136 hash chain. This is the control Option A (Prisma Studio) structurally cannot give; 0136 names direct DB tools as the un-auditable gap class.
3. **Reuses the existing admin idiom (AgDR-0135).** `UseGuards(JwtAuthGuard, RolesGuard)` + `Roles(UserRole.SITE_ADMIN)`, identical to `GET /organizations/admin` already in the controller. No new guard, no CASL change.
4. **Forward-compatible with Stripe (AgDR-0097).** The service method `provision(orgId, fields, actor)` writes exactly the columns the future Stripe webhook writes. When trip-wire (b)/(a) fires, the webhook calls the same method; only `actorType` becomes `system`. The manual endpoint is retained for back-office overrides. Zero rework.
5. **Closes the LOCAL-0007 `paidUntil` drift.** The column was specified in LOCAL-0007 Consequences but never migrated. This AgDR adds `paidUntil` as `DateTime?` `@db.Timestamptz()` on `Organization`. Per `CLAUDE.local.md` DB-override gate (zero prod users), `prisma migrate dev` runs cleanly.
6. **DTO-validated.** `discount` must be non-null when `tier` is `PRO` (the service-layer invariant LOCAL-0007 specified); `paidUntil` must be a future date; both enforced in the DTO and service, not the DB.
7. **OWASP-baselined.** Logging user-administration, privilege and billing-state changes with who, what and when is the OWASP Logging baseline; not logging payment details is ASVS V7.1.1 (the payload carries no card data — only tier, discount and date — so V7.1.1 is satisfied).
8. **Boring (0 innovation tokens).** RBAC admin route + audited mutation + one Prisma column, all standard, all already in the codebase.
9. **Validated by the PO.** This is an internal billing-ops policy with a money side-effect; the user-validation gate applies and the PO has signed off (`user_validated_by: Gabriel Mille`, 2026-06-12). Implementation tracked by the linked issue.

## Consequences

- **Schema migration** (`apps/api/prisma/schema.prisma`, `Organization` model): add `paidUntil` as `DateTime?` `@db.Timestamptz()` (null = never paid). Migration name e.g. `add_organization_paid_until`. `tier` and `discount` already exist as `OrgTier` / `OrgDiscount`.
- **New endpoint** `POST /organizations/:id/provisioning` on `organization.controller.ts`, gated `Roles(UserRole.SITE_ADMIN)` via `RolesGuard`; body `{ tier: OrgTier, discount: OrgDiscount, paidUntil?: string }`; returns the updated `OrganizationDto`.
- **New service method** `OrganizationService.provision` performing the update inside the **same transaction** that records the audit event, so a failed audit write rolls back the tier change (atomic and tamper-evident).
- **Audit event** `billing.org.provisioned` added to the OLS action vocabulary (AgDR-0136 allowlist family `billing`).
- **Frontend super-admin control is out of scope here** (LOCAL-0007 trip-wire (f) stays open); the PO calls the endpoint directly (curl / REST client) in the beta. A UI is a later, separate decision.
- **Trip-wires:** (a) **Stripe lands** (AgDR-0097): the webhook reuses `provision` with `actorType: system`, adds `stripeSubscriptionId`; this endpoint becomes the back-office override path. (b) **Seats / quantity billing:** if invoicing needs `seatsTotal` mutation too, extend the same endpoint and DTO rather than adding a second one. (c) **First non-PO admin:** it already works (gated on the role, not the person); revisit only if finer-grained billing-admin separation is wanted.

## Baseline & Deviations

**Baseline:** [OWASP Logging Cheat Sheet (which events to log: user administration actions, changes to privileges, data modification)](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) + [OWASP ASVS 4.0 V7 — Error Handling and Logging (V7.1.1 do not log payment details; V7.2.2 log access-control decisions)](https://github.com/OWASP/ASVS/blob/master/4.0/en/0x15-V7-Error-Logging.md) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- **Admin/billing event logging (OWASP Logging Cheat Sheet):** every provisioning write emits the `billing.org.provisioned` audit event with who (actor), what (`{ tier, discount, paidUntil }` payload) and when — exactly the user-administration / privilege / data-modification class the cheat sheet says to log.
- **No payment details in logs (ASVS V7.1.1):** the audited payload carries only tier, discount and paid-through date — never card or bank data, which off-platform billing keeps outside OLS entirely.
- **Access-control decision logging (ASVS V7.2.2):** the write path is gated by `RolesGuard` + `Roles(SITE_ADMIN)` and the audit record captures the acting admin, so each privileged billing mutation is attributable.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
| ------ | ----------------------- | ---------- | --------- |
| Audit transport | OWASP leaves the store open (SIEM / log file) | In-DB hash-chained audit via `AuditService` | OLS already committed to AgDR-0136 immutable in-DB audit, and a billing change is in its mandatory allowlist |
| Admin UI | Mature admin surfaces ship a console | A headless endpoint the PO calls directly in beta | LOCAL-0007 trip-wire (f) explicitly defers the super-admin UI; one beta customer does not justify the mini-product |
| Automation | A payment system flips tier automatically | A manual flip by SITE_ADMIN | Stripe (AgDR-0097) is deferred and off-platform billing (AgDR-LOCAL-0028) is the beta reality; same columns means automatable later with no rework |

## Artifacts

- This AgDR
- [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) — standards-body — which events to log (user administration, privilege changes, data changes)
- [OWASP ASVS 4.0 V7 — Error Handling and Logging](https://github.com/OWASP/ASVS/blob/master/4.0/en/0x15-V7-Error-Logging.md) — standards-body — V7.1.1 do not log payment details; V7.2.2 log access-control decisions
- [OLS `docs/explanation/business-model.md`](../../explanation/business-model.md) — first-party — freemium model + off-platform beta-billing rationale (canonical AgDR-LOCAL-0028)
- [Odoo Pricing](https://www.odoo.com/pricing-plan) — vendor-docs — Free + all-features paid tier shape (baseline reused from AgDR-LOCAL-0007)
- Code surface this AgDR governs: `apps/api/prisma/schema.prisma` (`Organization.paidUntil` column added); `apps/api/src/modules/organization/organization.controller.ts` (`POST :id/provisioning`, SITE_ADMIN); `apps/api/src/common/audit/audit.service.ts` (`billing.org.provisioned` event)
- Related AgDRs: [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) (parent — data model + trip-wire f), [AgDR-LOCAL-0028](AgDR-LOCAL-0028-business-model-freemium-data-action-gating.md) (parent — commercial policy + manual workflow), [AgDR-0097](../AgDR-0097-stripe-direct-with-stripe-tax-and-stripe-billing-as-payment-stack.md) (sibling — Stripe automates this later), [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (sibling — immutable audit), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (sibling — RolesGuard SITE_ADMIN gate), [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (sibling — org-ownership + attribution idiom), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (the LOCAL override mechanism this exercises)