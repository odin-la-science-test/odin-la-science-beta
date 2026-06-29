-- AgDR-LOCAL-0011 trip-wire (a) — Post-SIGN immutability enforced at the DB layer.
--
-- A SIGNED `notebook_entries` row is immutable except for the counter-signature
-- (`counterSignedBy` / `counterSignedAt`) and soft-delete (`deletedAt`); `updatedAt`
-- is the Prisma-managed bookkeeping column. Any other change RAISEs, so NO code
-- path — including the generic per-field inline-edit PATCH (AgDR-0202) now reachable
-- from the collection views (AgDR-LOCAL-0021 §3) — can mutate a signed regulated
-- record. Promoted from "future" to "required-now" because a generic per-field
-- PATCH is exactly the back-door the trip-wire guards (FDA 21 CFR Part 11 §11.10(e),
-- OECD GLP). The service layer still gates transitions; this is defence in depth.

CREATE OR REPLACE FUNCTION enforce_signed_notebook_entry_immutability()
RETURNS TRIGGER AS $$
BEGIN
  -- Column list deliberately omits ownership/bookkeeping columns: ownerId is
  -- dropped by the org-ownership cutover (20260612120000, AgDR-LOCAL-0038) and a
  -- reference here would break every UPDATE after it; createdById is SetNull-able
  -- for GDPR Art. 17 erasure and must stay writable on SIGNED rows.
  IF OLD.status = 'SIGNED'
     AND ROW(
       NEW."notebookId", NEW.title, NEW.content, NEW."entryDate", NEW.tags,
       NEW.template, NEW.status, NEW."signedBy", NEW."signedAt", NEW."projectId",
       NEW."assigneeId", NEW."alertPriority", NEW."dueDate", NEW."linkedEquipmentIds",
       NEW."sopId", NEW."createdAt"
     ) IS DISTINCT FROM ROW(
       OLD."notebookId", OLD.title, OLD.content, OLD."entryDate", OLD.tags,
       OLD.template, OLD.status, OLD."signedBy", OLD."signedAt", OLD."projectId",
       OLD."assigneeId", OLD."alertPriority", OLD."dueDate", OLD."linkedEquipmentIds",
       OLD."sopId", OLD."createdAt"
     )
  THEN
    RAISE EXCEPTION 'notebook_entries: a SIGNED entry is immutable except counter-signature and soft-delete (AgDR-LOCAL-0011 / FDA 21 CFR Part 11 §11.10(e))'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_signed_notebook_entry_immutability ON notebook_entries;

CREATE TRIGGER trg_signed_notebook_entry_immutability
  BEFORE UPDATE ON notebook_entries
  FOR EACH ROW
  EXECUTE FUNCTION enforce_signed_notebook_entry_immutability();
