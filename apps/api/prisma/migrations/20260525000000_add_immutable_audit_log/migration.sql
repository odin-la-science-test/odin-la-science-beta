-- CreateTable: audit_log (AgDR-0136 — immutable, tamper-evident, append-only)
CREATE TABLE "audit_log" (
    "id" BIGSERIAL NOT NULL,
    "occurred_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_id" BIGINT,
    "actor_type" VARCHAR(20) NOT NULL,
    "action" VARCHAR(255) NOT NULL,
    "target_type" VARCHAR(100),
    "target_id" VARCHAR(255),
    "payload" JSONB NOT NULL DEFAULT '{}',
    "ip_address" VARCHAR(64),
    "user_agent" TEXT,
    "prev_hash" VARCHAR(64) NOT NULL,
    "row_hash" VARCHAR(64) NOT NULL,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "audit_log_row_hash_key" ON "audit_log"("row_hash");

-- CreateIndex
CREATE INDEX "audit_log_occurred_at_idx" ON "audit_log"("occurred_at");

-- CreateIndex
CREATE INDEX "audit_log_actor_id_action_idx" ON "audit_log"("actor_id", "action");

-- Append-only enforcement (AgDR-0136): a trigger rejects UPDATE/DELETE
-- regardless of role. REVOKE FROM PUBLIC alone is insufficient because the
-- application connects as the table owner, which bypasses table grants.
-- Combined with the prev_hash/row_hash chain, any deletion or modification is
-- both blocked (trigger) and detectable (broken chain).
CREATE OR REPLACE FUNCTION audit_log_prevent_modify() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_log is append-only (AgDR-0136): % is not permitted', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_no_modify
    BEFORE UPDATE OR DELETE ON "audit_log"
    FOR EACH ROW EXECUTE FUNCTION audit_log_prevent_modify();

REVOKE UPDATE, DELETE ON "audit_log" FROM PUBLIC;
