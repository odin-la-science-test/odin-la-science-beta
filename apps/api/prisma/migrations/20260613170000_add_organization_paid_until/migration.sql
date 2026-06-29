-- AgDR-LOCAL-0042: the manual PRO-provisioning endpoint writes a paid-through
-- date. Closes the LOCAL-0007 `paidUntil` drift (specified but never migrated).
-- null = never paid.
ALTER TABLE "organizations" ADD COLUMN "paidUntil" TIMESTAMPTZ;
