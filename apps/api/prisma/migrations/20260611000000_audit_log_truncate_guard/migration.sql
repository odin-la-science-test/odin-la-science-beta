-- agdr-skip-rule:expand-contract-isolation
-- Extend the audit_log append-only guard to TRUNCATE (AgDR-0136). The original
-- trigger (20260525000000_add_immutable_audit_log) is BEFORE UPDATE OR DELETE
-- FOR EACH ROW — and a row-level trigger cannot fire on TRUNCATE, leaving a
-- total-wipe path open. Add a STATEMENT-level BEFORE TRUNCATE trigger reusing
-- the same reject function, and revoke the TRUNCATE privilege.
CREATE TRIGGER audit_log_no_truncate
    BEFORE TRUNCATE ON "audit_log"
    FOR EACH STATEMENT EXECUTE FUNCTION audit_log_prevent_modify();

REVOKE TRUNCATE ON "audit_log" FROM PUBLIC;
