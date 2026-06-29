-- AgDR-LOCAL-0032: storage-location (kind:'product') migrated to the shared
-- collection lifecycle (soft-delete + canonical batch contract). Adds the
-- `deletedAt` soft-delete column and re-indexes the org predicate to the
-- canonical `(organizationId, deletedAt)` shape used by every peer org-owned
-- model. The `(organizationId, code)` unique deliberately spans soft-deleted
-- rows (a deleted code is never reused, so a restore can never collide).

ALTER TABLE "storage_locations" ADD COLUMN "deletedAt" TIMESTAMPTZ;

DROP INDEX IF EXISTS "storage_locations_organizationId_idx";

CREATE INDEX "storage_locations_organizationId_deletedAt_idx" ON "storage_locations"("organizationId", "deletedAt");
