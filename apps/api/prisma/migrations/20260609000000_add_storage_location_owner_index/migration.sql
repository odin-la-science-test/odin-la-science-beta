-- Foundations re-verify (AgDR-LOCAL-0008): StorageLocation is a top-level
-- owner-scoped entity whose primary list/lookup predicate is ownerId
-- (storage-location.service: findMany/findFirst/count all filter on ownerId),
-- yet it lacked the @@index([ownerId]) every peer owned model carries
-- (StoredFile, cell_counts, archive_entries…). Add it.
CREATE INDEX "storage_locations_ownerId_idx" ON "storage_locations"("ownerId");
