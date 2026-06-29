-- agdr-skip-rule:expand-contract-isolation
-- Collection becomes the org-owned shareable container (AgDR-LOCAL-0023), mirroring
-- the AgDR-LOCAL-0038 record pattern: organizationId OWNS the collection (survives the
-- creator leaving), createdById is attribution only. Plain BIGINT, no DB FK (app-layer
-- Restrict/SetNull, exactly as the 0038 lab-record models). Also renames the
-- ORGANIZATION visibility/edit-policy enum value to TEAM (source-grounded: eLabFTW
-- names the lab-group tier "Team"; "Organization" is its rejected instance-wide tier).
-- Build-phase atomic cutover (zero production users, `prisma migrate reset`).

-- Enum value rename (RENAME VALUE preserves existing rows)
ALTER TYPE "CollectionVisibility" RENAME VALUE 'ORGANIZATION' TO 'TEAM';
ALTER TYPE "CollectionEditPolicy" RENAME VALUE 'ORGANIZATION' TO 'TEAM';

-- DropIndex (owner-scoped indexes give way to org-scoped)
DROP INDEX IF EXISTS "collections_ownerId_idx";
DROP INDEX IF EXISTS "collections_ownerId_deletedAt_idx";
DROP INDEX IF EXISTS "collections_ownerId_moduleId_idx";

-- Ownership swap: ownerId (user) -> organizationId (owning) + createdById (attribution)
ALTER TABLE "collections"
  DROP COLUMN "ownerId",
  ADD COLUMN "organizationId" BIGINT NOT NULL,
  ADD COLUMN "createdById" BIGINT;

-- CreateIndex (org-scoped + attribution)
CREATE INDEX "collections_organizationId_idx" ON "collections"("organizationId");
CREATE INDEX "collections_organizationId_deletedAt_idx" ON "collections"("organizationId", "deletedAt");
CREATE INDEX "collections_organizationId_moduleId_idx" ON "collections"("organizationId", "moduleId");
CREATE INDEX "collections_createdById_idx" ON "collections"("createdById");
