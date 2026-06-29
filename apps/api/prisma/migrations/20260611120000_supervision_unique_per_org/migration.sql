-- AgDR-LOCAL-0006 trip-wire (a): supervision is org-scoped (organizationId is a
-- required column), so the same supervisor↔supervisee pair must be recordable in
-- two different organizations. The org-less unique constraint forbade a
-- researcher from following their supervisor from lab A to lab B — a real schema
-- bug. Promote the constraint to include organizationId.

-- DropIndex
DROP INDEX "supervision_relationships_supervisorId_superviseeId_key";

-- CreateIndex
CREATE UNIQUE INDEX "supervision_relationships_supervisorId_superviseeId_organiz_key" ON "supervision_relationships"("supervisorId", "superviseeId", "organizationId");
