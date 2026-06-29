import type { PrismaService } from '../../prisma/prisma.service';

/** One ancestor node on a storage-location breadcrumb (root→leaf order). */
export interface LocationAncestor {
  name: string;
  code: string;
}

/**
 * Canonical storage-location breadcrumb resolver — owned by the StorageLocation
 * model's module. Walks the parent chain from `locationId` to the root, org-scoped
 * and cycle-guarded (visited-id set), returning the ancestors ordered root→leaf with
 * name + code. Single source of the path-walk knowledge consumed by equipment,
 * inventory and storage-location (do NOT re-inline the walk).
 *
 * Path resolution is display-only and intentionally spans soft-deleted ancestors, so
 * a live child's breadcrumb never truncates at an ancestor that batchDelete soft-
 * deleted out from under it.
 */
export async function resolveLocationAncestry(
  prisma: PrismaService,
  locationId: bigint,
  organizationId: bigint,
): Promise<LocationAncestor[]> {
  const chain: LocationAncestor[] = [];
  let currentId: bigint | null = locationId;
  const visited = new Set<string>();
  while (currentId) {
    const key = currentId.toString();
    if (visited.has(key)) break;
    visited.add(key);
    // soft-delete-no-leak:allow — ancestor walk intentionally spans deleted rows (display-only).
    const loc: { name: string; code: string; parentLocationId: bigint | null } | null =
      await prisma.storageLocation.findFirst({
        where: { id: currentId, organizationId },
        select: { name: true, code: true, parentLocationId: true },
      });
    if (!loc) break;
    chain.unshift({ name: loc.name, code: loc.code });
    currentId = loc.parentLocationId;
  }
  return chain;
}
