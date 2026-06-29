import { Injectable } from '@nestjs/common';
import { CollectionEditPolicy, CollectionRole } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

/**
 * The read-path access scope of a collection-carrying module (AgDR-LOCAL-0023):
 * the owning org's records OR records filed into a collection the caller may
 * view. Structurally assignable to every record model's Prisma `WhereInput`
 * (they all carry `organizationId` + nullable `collectionId`). ALWAYS compose it
 * under `AND` next to any pre-existing text-search `OR` so the two OR groups
 * never merge:
 *   `{ deletedAt: null, AND: [ orgOrCollectionScope(...), { OR: [<text>] } ] }`
 */
export function orgOrCollectionScope(
  organizationId: bigint,
  viewableCollectionIds: bigint[],
): { OR: ({ organizationId: bigint } | { collectionId: { in: bigint[] } })[] } {
  return {
    OR: [
      { organizationId },
      ...(viewableCollectionIds.length ? [{ collectionId: { in: viewableCollectionIds } }] : []),
    ],
  };
}

/**
 * Org-LESS-tolerant sibling of {@link orgOrCollectionScope} for the catalog READ
 * paths (AgDR-LOCAL-0046 Stage 1): the caller's active orgs (0..n) are passed as a
 * list rather than a single required org, so a guest / org-less caller (`orgIds=[]`)
 * is supported. The catalogs advertise `guestAccess:'read'`, so an org-less read must
 * still surface the platform reference catalog instead of 403-ing.
 *
 * Semantics:
 *   - Both arrays empty → `{ OR: [] }`, which Prisma treats as "match nothing" — a
 *     SAFE deny: a caller with no orgs AND no viewable collection sees no rows.
 *   - The `viewableCollectionIdsForModule` set ALWAYS contains the `system:true`
 *     reference catalog for any caller, so an org-less reader still receives the
 *     reference rows (via the `collectionId IN (...)` branch), never another org's
 *     contributed rows (which are gated behind `organizationId`).
 *
 * Compose it under `AND` exactly like {@link orgOrCollectionScope} so this access OR
 * never merges with a text-search OR:
 *   `{ deletedAt: null, AND: [ orgOrCollectionScopeMany(...), { OR: [<text>] } ] }`
 */
export function orgOrCollectionScopeMany(
  orgIds: bigint[],
  viewableCollectionIds: bigint[],
): { OR: ({ organizationId: { in: bigint[] } } | { collectionId: { in: bigint[] } })[] } {
  return {
    OR: [
      ...(orgIds.length ? [{ organizationId: { in: orgIds } }] : []),
      ...(viewableCollectionIds.length ? [{ collectionId: { in: viewableCollectionIds } }] : []),
    ],
  };
}

/**
 * Owner-scoped sibling of {@link orgOrCollectionScope} for the personal modules
 * (AgDR-LOCAL-0038): their records carry `ownerId` (the creating user) instead of
 * `organizationId`, so the read scope is the caller's own records OR records filed
 * into a collection the caller may view. Compose it under `AND` exactly like the
 * org variant so the access OR and any text-search OR never merge.
 */
export function ownerOrCollectionScope(
  ownerId: bigint,
  viewableCollectionIds: bigint[],
): { OR: ({ ownerId: bigint } | { collectionId: { in: bigint[] } })[] } {
  return {
    OR: [
      { ownerId },
      ...(viewableCollectionIds.length ? [{ collectionId: { in: viewableCollectionIds } }] : []),
    ],
  };
}

/**
 * The single shared resolver that makes collection sharing PROPAGATE to records
 * (AgDR-LOCAL-0023). Every collection-carrying module consults it so a collection
 * VIEWER/EDITOR can see/edit the records filed into that collection through the
 * module's own endpoints — closing the "collectionId is a write-only label no
 * service reads" island.
 *
 * Access rules (org-owned container, AgDR-LOCAL-0023):
 *   - viewable: caller is the creator, OR the collection's owning org is one of
 *     the caller's ACTIVE orgs (the TEAM tier = the whole owning lab), OR the
 *     caller has a CollectionMembership (any role). PUBLIC is NOT an auto
 *     cross-tenant grant here — genuine public publishing goes through the
 *     explicit quickshare share-link path, never an implicit "all accounts" read.
 *   - editable: creator, OR (editPolicy=TEAM AND owning org ∈ caller's orgs),
 *     OR (editPolicy=COLLABORATORS AND membership.role=EDITOR). OWNER_ONLY → only
 *     the creator.
 *   - system (AgDR-LOCAL-0046 Stage 1): a `system:true` reference catalog is PLATFORM
 *     data — READ-widened to every org (read-only), NEVER editable (the fork is the
 *     sanctioned write path). This is orthogonal to the org/membership tiers above.
 *
 * Cost: O(1) in the number of rows. Read paths call `viewableCollectionIdsForModule`
 * once per request (2 batched queries) and inject the returned ids into their
 * existing `where` as an `OR` branch — never per-row.
 */
@Injectable()
export class CollectionAccessResolver {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The ids of `moduleId` collections the caller may READ — their own org's
   * collections plus any they are a member of. Feed straight into a module read
   * `where`: `OR: [ <org/owner scope>, { collectionId: { in: <these> } } ]`.
   * Two batched queries regardless of result-set size.
   */
  async viewableCollectionIdsForModule(
    userId: bigint,
    orgIds: bigint[],
    moduleId: string,
  ): Promise<bigint[]> {
    const [orgScoped, memberScoped, systemScoped] = await this.prisma.$transaction([
      this.prisma.collection.findMany({
        where: { moduleId, deletedAt: null, organizationId: { in: orgIds } },
        select: { id: true },
      }),
      this.prisma.collection.findMany({
        where: { moduleId, deletedAt: null, memberships: { some: { userId } } },
        select: { id: true },
      }),
      // AgDR-LOCAL-0046 Stage 1: a `system:true` reference catalog is PLATFORM data,
      // readable by EVERY org (read-only). This is NOT the cross-tenant tier LOCAL-0023
      // rejects (that would expose another org's data) — it widens READ for platform
      // data only. The write path (editableCollectionIds) never widens to system, so a
      // system catalog stays read-only; an org's editable copy is obtained by forking it.
      this.prisma.collection.findMany({
        where: { moduleId, deletedAt: null, system: true },
        select: { id: true },
      }),
    ]);
    const ids = new Set<bigint>();
    for (const c of orgScoped) ids.add(c.id);
    for (const c of memberScoped) ids.add(c.id);
    for (const c of systemScoped) ids.add(c.id);
    return [...ids];
  }

  /**
   * For a single record's write path: can the caller EDIT the records of this
   * collection? Used to allow a non-owner collection EDITOR to mutate a record
   * filed into the collection. Returns false for an undefined/null collectionId.
   */
  async canEditCollection(
    collectionId: bigint | null | undefined,
    userId: bigint,
    orgIds: bigint[],
  ): Promise<boolean> {
    if (collectionId == null) return false;
    const editable = await this.editableCollectionIds([collectionId], userId, orgIds);
    return editable.has(collectionId);
  }

  /**
   * For a single record's read path: can the caller VIEW the records of this
   * collection? Returns false for an undefined/null collectionId.
   */
  async canViewCollection(
    collectionId: bigint | null | undefined,
    userId: bigint,
    orgIds: bigint[],
  ): Promise<boolean> {
    if (collectionId == null) return false;
    const cols = await this.prisma.collection.findMany({
      where: { id: collectionId, deletedAt: null },
      select: { id: true, organizationId: true, createdById: true, system: true },
    });
    const col = cols[0];
    if (!col) return false;
    // Platform reference data — readable by every org (AgDR-LOCAL-0046 Stage 1).
    if (col.system) return true;
    if (col.createdById === userId) return true;
    if (orgIds.includes(col.organizationId)) return true;
    const membership = await this.prisma.collectionMembership.findUnique({
      where: { collectionId_userId: { collectionId, userId } },
      select: { id: true },
    });
    return !!membership;
  }

  /**
   * The subset of `collectionIds` the caller may EDIT — batched (3 queries max,
   * org membership already known from the JWT-resolved `orgIds`).
   */
  async editableCollectionIds(
    collectionIds: bigint[],
    userId: bigint,
    orgIds: bigint[],
  ): Promise<Set<bigint>> {
    if (collectionIds.length === 0) return new Set();
    const [cols, memberships] = await this.prisma.$transaction([
      this.prisma.collection.findMany({
        where: { id: { in: collectionIds }, deletedAt: null },
        select: {
          id: true,
          organizationId: true,
          createdById: true,
          editPolicy: true,
          system: true,
        },
      }),
      this.prisma.collectionMembership.findMany({
        where: { collectionId: { in: collectionIds }, userId },
        select: { collectionId: true, role: true },
      }),
    ]);
    const roleByCollection = new Map<bigint, CollectionRole>();
    for (const m of memberships) roleByCollection.set(m.collectionId, m.role);

    const editable = new Set<bigint>();
    for (const col of cols) {
      // System (platform reference) collections are read-only to every tenant — never
      // editable here. The fork is the sanctioned write path: an org gets its own
      // editable copy whose rows are stamped `source='org:<id>'` (AgDR-LOCAL-0046 §3).
      if (col.system) continue;
      if (col.createdById === userId) {
        editable.add(col.id);
        continue;
      }
      if (col.editPolicy === CollectionEditPolicy.TEAM && orgIds.includes(col.organizationId)) {
        editable.add(col.id);
        continue;
      }
      if (
        col.editPolicy === CollectionEditPolicy.COLLABORATORS &&
        roleByCollection.get(col.id) === CollectionRole.EDITOR
      ) {
        editable.add(col.id);
      }
    }
    return editable;
  }
}
