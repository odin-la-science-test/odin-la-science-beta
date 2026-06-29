-- AgDR-0186 replay detection — soft-delete on logout / refresh rotation
-- so a presented refresh that matches a revoked row can be flagged as
-- compromise.

ALTER TABLE "user_sessions"
  ADD COLUMN "revokedAt" TIMESTAMPTZ;

-- Drop the userId-only index in favour of the composite that supports
-- both "active sessions for user" and "user's revoked sessions" lookups.
DROP INDEX IF EXISTS "user_sessions_userId_idx";
CREATE INDEX "user_sessions_userId_revokedAt_idx"
  ON "user_sessions" ("userId", "revokedAt");
