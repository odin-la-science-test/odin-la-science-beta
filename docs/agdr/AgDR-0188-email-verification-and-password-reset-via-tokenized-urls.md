---
id: AgDR-0188
timestamp: 2026-05-15T22:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-15
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/auth/auth.module.ts
    sha256: 8c6c0b96f65c9c2c19857f3d3b4dfe4632804d9ca02de3c05d26482004eec051
---

# Email verification and password reset via single-use crypto-random URL tokens

> In the context of a NestJS API needing email verification and password reset flows, I decided one shared 32-byte crypto-random URL-token primitive (SHA-256 hashed, 8 h TTL, single-use) for both flows, to achieve OWASP-aligned ceremonies with anti-enumeration and post-reset session revocation, accepting one primitive over per-flow custom designs.

## Context

- **Two account-state ceremonies sit alongside login on every B2B SaaS paved-road project**:
  1. **Email verification** at signup — needed to prove the user controls the address, prevents OAuth-takeover when the local account links to a federated identity later (AgDR-0187 already references `authorization.email_unverified` for that interlock).
  2. **Password reset** ("I forgot") — needed because passwords are user-chosen low-entropy secrets and humans forget them; the alternative (manual support ticket) does not scale.
- **OWASP Email Validation & Verification Cheat Sheet** is prescriptive: *"Do not activate accounts before verification is completed"* and tokens must be *"cryptographically secure, random, single-use, time-limited"*. No specific TTL or length is mandated; the framing is left to the implementer.
- **OWASP Forgot Password Cheat Sheet** mandates the URL-token pattern over security questions (*"Use URL tokens for the simplest and fastest implementation"*), requires single-use + time-limited tokens, anti-enumeration on the request endpoint (*"Return a consistent message for both existent and non-existent accounts"* + *"consistent amount of time"*), per-account rate limiting, and post-reset session handling (*"invalidate all of their existing sessions"*).
- **Shared primitive**: both flows generate a server-side random token, embed it in a URL emailed to the user, and consume it on click. Single token spec covers both flows; the differing parts are the side effects (set `emailVerified=true` vs rotate password + revoke sessions).
- **Token entropy / length consensus** (OWASP ASVS, expert sources): 32 bytes (256 bits) cryptographic random hex-encoded is the modern boring choice — overshoots the OWASP 128-bit minimum, matches the refresh-token entropy in AgDR-0186 so a single primitive covers all opaque high-entropy tokens.
- **OLS production reference**: `EmailVerificationService` + `PasswordResetService` already implement this pattern (Postgres `email_verification_token` + `password_reset_token` tables, login throws when `emailVerified` is false, password reset soft-revokes all sessions per the AgDR-0186 fix in commit `fce1e26f`). Validates the shape; the AgDR formalises the invariants and codifies the error code + TTL.
- **AI tooling alignment**: Claude/v0/ChatGPT default to *"send a token in an email, store hashed in DB, expire after N hours"* for both flows — this AgDR pins N, the hash, and the lookup pattern so the agent does not invent fresh ones per project.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **One shared 32-byte token primitive, two flows (verification + reset)** | OWASP-aligned on both flows; single random-+-SHA-256 helper shared with refresh tokens; minimal new code; consistent storage + lookup semantics | Slight risk that one flow needs a different TTL later — mitigated by per-flow constants on a shared primitive |
| Per-flow custom token (different generators, different stores) | Maximally flexible | Duplicated security-sensitive code paths; two places where "I forgot to hash before storing" can happen; harder to audit |
| JWT-as-verification-token | Reuses JWT infra | JWT carries claims in payload — meaningless for a verification ceremony where the only state is "this hash equals that hash"; the size + signature add nothing |
| Magic-link login (no password) | One mechanism for verification + login | Compound modern (AgDR-0066 already chose passwords + Passport); reset still needed because magic-link-only fails when email is also lost |
| Security questions | OWASP-known pattern | OWASP Forgot Password CS explicitly demotes: *"answers frequently being easily guessable or obtainable"* |

## Decision

Adopt **one shared `crypto.randomBytes(32).toString('hex')` URL-token primitive** with SHA-256 storage at rest, 8 h TTL, single-use, per-account rate limiting, and consistent-time / consistent-response anti-enumeration; reuse the primitive across two endpoints — **because** OWASP Email Validation & Verification and Forgot Password cheat sheets each mandate cryptographically-secure, single-use, time-limited URL tokens for these flows, sharing one primitive cuts the security-sensitive surface area in half, and 32-byte random hex hashed with SHA-256 is the same opaque-token shape already pinned by AgDR-0186 for refresh tokens (one mental model, two endpoints):

- `POST /auth/email/send-verification` (idempotent, queues the email; rate-limit per user/email)
- `GET /auth/email/verify?token=...` — verifies the token, sets `emailVerified=true`, single-uses the row
- `POST /auth/password/forgot` (anti-enumeration: always 204, consistent timing, per-email rate-limit; queues the email iff the account exists)
- `POST /auth/password/reset` with `{ token, newPassword }` — verifies token, runs AgDR-0184 HIBP gate, hashes with AgDR-0183 Argon2id, rotates the password, **soft-revokes every active session** (`UPDATE Session SET revokedAt = now() WHERE userId = ? AND revokedAt IS NULL`) per AgDR-0186, single-uses the token row, optionally sends a "password changed" notification.

Both endpoints return canonical error codes (AgDR-0079): `authorization.email_unverified` (403) gates login until verification completes; `auth.invalid_credentials` (401) returns on bad token to avoid revealing whether the token existed; rate-limit hits return `rate_limit.exceeded` (429). 0 innovation tokens — OWASP-mandated pattern with no design degrees of freedom worth re-litigating.

## Consequences

- New Prisma models `EmailVerificationToken` and `PasswordResetToken`:
  ```prisma
  model EmailVerificationToken {
    id        String   @id @default(cuid())
    userId    String
    user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
    tokenHash String   @unique  // SHA-256 hex
    expiresAt DateTime
    usedAt    DateTime?
    createdAt DateTime @default(now())
    @@index([userId])
  }

  model PasswordResetToken {
    id        String   @id @default(cuid())
    userId    String
    user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
    tokenHash String   @unique  // SHA-256 hex
    expiresAt DateTime
    usedAt    DateTime?
    createdAt DateTime @default(now())
    @@index([userId])
  }
  ```
- TTL = **8 h** for both flows. The `expiresAt` is enforced on read; expired rows survive until the daily cleanup scheduler (see below) sweeps them.
- Tokens are hashed with **SHA-256** at rest. Rationale per AgDR-0186 §"Hash choice for high-entropy tokens": a 32-byte random is already 256 bits of entropy; Argon2id provides no marginal security and pays 50 ms latency + 19 MiB per verify. SHA-256 also makes the row lookup deterministic (`WHERE tokenHash = sha256(presented)`).
- Per AgDR-0095 throttler — `@Throttle({ default: { limit: 5, ttl: 60_000 } })` on both `POST` endpoints, scoped by IP + email. Per-account scoping when the user is identifiable.
- **Anti-enumeration** is mandatory on `POST /auth/password/forgot`: always return `204`; do the same async work (timing-equalised — call the same hash + DB read path even when the user does not exist) so the response timing does not leak existence. Mirror this on `POST /auth/email/send-verification` when called unauthenticated.
- **Post-reset session handling**: `auth.service.revokeAllSessions(userId)` is called inside the same transaction that rotates the password. The user is forced to re-login on every device.
- **Cleanup scheduler**: extend the existing `SessionCleanupScheduler` (AgDR-0186 §Consequences) or add a sibling that purges `EmailVerificationToken` and `PasswordResetToken` rows where `expiresAt < now()` past a 24 h grace window (forensics).
- **Token transport**: the verification / reset link goes through SMTP (AgDR-0093) using the configured transactional sender. The token MUST be in the URL path or query, NEVER logged (Pino redact rule per AgDR-0128 adds `req.query.token` and `req.body.token`).
- **Email verification gate on login**: the `login()` path in `auth.service.ts` already rejects with `authorization.email_unverified` (403) when `user.emailVerified === false` — this AgDR formalises the error code (AgDR-0079) used.
- **OAuth account linking**: AgDR-0187 already references `authorization.email_unverified` to block account-takeover when a federated identity matches an unverified local email. This AgDR is the source of the `emailVerified` flag it gates on.

### Trip wires

- **Drop the verification gate** if a regulated tenant demands self-service activation without email confirmation — `locals[]` override only.
- **Tighten TTL** to 2 h if a measured token-stolen-from-email incident occurs (8 h is the boring industry default, not the only safe value).
- **Magic-link login** (single token replacing the password) becomes a paved-road option only if Better Auth or a similar lib lands a credible NestJS adapter and a customer asks.
- **Email-as-second-factor** is explicitly excluded per AgDR-0185 trip wire (email compromise == MFA bypass).
- **Move tokens to Valkey** if the Postgres row volume on token tables becomes a measurable hot spot — unlikely at our scale.

### Token budget

McKinley innovation tokens spent: **0**. URL-token + SHA-256 + single-use + 8 h TTL is the OWASP-mandated baseline.

## Baseline & Deviations

**Baseline:** [OWASP Email Validation & Verification Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html) + [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) + [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/20260605082102/https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- "Do not activate accounts before verification is completed" — quoted from the OWASP Email Validation & Verification Cheat Sheet.
- "Use URL tokens for the simplest and fastest implementation" + single-use + time-limited — quoted from OWASP Forgot Password Cheat Sheet.
- Anti-enumeration on `POST /auth/password/forgot` matches the OWASP Forgot Password Cheat Sheet *"Return a consistent message for both existent and non-existent accounts"* + *"consistent amount of time"*.
- Invalidate all sessions on reset matches the OWASP Forgot Password Cheat Sheet recommendation *"Ask the user if they want to invalidate all of their existing sessions, or invalidate the sessions automatically"* — paved road chooses automatic.
- SHA-256 storage of opaque 32-byte tokens is consistent with AgDR-0186 §"Hash choice for high-entropy tokens".

## Artifacts

- `templates/backend/apps/api/src/auth/auth.module.ts` — registers EmailVerificationService + PasswordResetService + ResetController
- `templates/backend/apps/api/src/auth/email-verification.service.ts` (forthcoming template)
- `templates/backend/apps/api/src/auth/password-reset.service.ts` (forthcoming template)
- `templates/backend/apps/api/src/auth/account.controller.ts` (forthcoming template — both endpoints)
- `templates/backend/apps/api/prisma/schema.prisma` — `EmailVerificationToken` + `PasswordResetToken` models
- [OWASP Email Validation & Verification Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html)
- [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet — Federated identity](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- Cross-references: [AgDR-0079](AgDR-0079-error-handling-taxonomy-rfc-9457-problem-details-with-error-codes.md), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md), [AgDR-0128](AgDR-0128-pino-as-logging-stack.md), [AgDR-0183](AgDR-0183-argon2id-as-password-hashing-with-owasp-parameters.md), [AgDR-0184](AgDR-0184-hibp-password-breach-check-on-registration-and-reset.md), [AgDR-0186](AgDR-0186-session-policy-db-tracked-max-concurrent-device-fingerprint-refresh-rotation.md), [AgDR-0187](AgDR-0187-oauth-sso-google-and-generic-oidc-as-paved-road-baseline.md)
