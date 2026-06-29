-- Rework UserRole to pure access-control roles (AgDR-LOCAL-0001):
-- {GUEST, STUDENT, PROFESSIONAL, ADMIN} -> {GUEST, USER, SITE_ADMIN}.
-- Module access moves to Organization.tier (AgDR-LOCAL-0007); academic identity
-- moves to user_affiliations. Existing data is remapped: STUDENT/PROFESSIONAL ->
-- USER, ADMIN -> SITE_ADMIN, GUEST -> GUEST (CASE keeps this safe on a populated
-- DB; on a fresh `migrate reset` the table is empty at this point).
BEGIN;

CREATE TYPE "UserRole_new" AS ENUM ('GUEST', 'USER', 'SITE_ADMIN');

ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "users" ALTER COLUMN "role" TYPE "UserRole_new" USING (
  CASE "role"::text
    WHEN 'ADMIN' THEN 'SITE_ADMIN'
    WHEN 'GUEST' THEN 'GUEST'
    ELSE 'USER'
  END::"UserRole_new"
);

ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "UserRole_old";

ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'USER';

COMMIT;
