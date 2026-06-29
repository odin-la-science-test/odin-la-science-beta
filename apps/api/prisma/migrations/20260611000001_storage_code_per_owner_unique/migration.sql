-- agdr-skip-rule:expand-contract-isolation
-- `code` is a per-owner counter (generateCode → R-1, R-2, …), but it carried a
-- GLOBAL unique constraint — so every user's first "R-1" collided with the first
-- user's, returning a permanent 409, and a post-delete COUNT could re-issue an
-- existing code (#244). Replace the global unique with a per-owner unique.
DROP INDEX "storage_locations_code_key";
CREATE UNIQUE INDEX "storage_locations_ownerId_code_key" ON "storage_locations"("ownerId", "code");
