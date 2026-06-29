-- AgDR-LOCAL-0040 inspection audit-review (#478): the org-wide review projects
-- the immutable AuditLog scoped by the owning lab (AgDR-LOCAL-0038 key). Add a
-- nullable organization_id PROJECTION column — intentionally NOT part of the
-- AgDR-0136 hash-chain (the row_hash canonical excludes it, so existing rows are
-- unaffected and verifyChain stays valid). Existing rows keep NULL (pre-scoping).
ALTER TABLE "audit_log" ADD COLUMN "organization_id" BIGINT;

CREATE INDEX "audit_log_organization_id_occurred_at_idx" ON "audit_log"("organization_id", "occurred_at");
