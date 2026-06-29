// Atlas reference-catalog provisioning constants (AgDR-LOCAL-0046 Stage 1).
//
// Plain TypeScript, deliberately NO Nest DI: the Prisma seed (`prisma/seed.ts`)
// runs in a standalone ts-node process with its own module graph and CANNOT import
// a NestJS service — but it CAN import a dependency-free constants module. This is
// the single source of truth shared by `OrganizationService`, `CollectionService`'s
// bootstrap path, and the seed, killing the previous drift where each mirrored its
// own copy of these values (AgDR-0154 DRY).

/**
 * Reserved display NAME of the single platform organization that OWNS the
 * `system:true` reference catalogs (AgDR-LOCAL-0046 Stage 1). The platform org is a
 * REAL row with a REAL owner FK (never a NULL `Collection.organizationId`); it is
 * reserved by this stable, marker-prefixed name. The prefix cannot be produced by
 * the public create-org flow (which stores the user-supplied name verbatim), so
 * find-or-create-by-name cannot collide with a tenant org in practice.
 */
export const SYSTEM_ORG_NAME = '__ols_platform__ OLS Reference Catalogs';

/**
 * The Atlas catalog module keys, each exposed as one `system:true` reference catalog
 * under the platform org. Mirror of `MUNIN_ATLAS_KEYS`
 * (`src/modules/module-access/module-catalogue.ts`, the server-authoritative
 * catalogue) — kept as a literal here so the dependency-free seed can import it
 * without pulling the Nest module graph; the registry↔catalogue parity check guards
 * the two against drift.
 */
export const ATLAS_MODULE_KEYS = ['bacteriology', 'mycology', 'virology'] as const;
