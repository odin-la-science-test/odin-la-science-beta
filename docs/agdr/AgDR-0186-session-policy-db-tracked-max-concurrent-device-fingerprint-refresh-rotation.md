---
id: AgDR-0186
timestamp: 2026-05-15T20:30:00Z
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

# Session policy — DB-tracked sessions, max 5 concurrent per user, device fingerprint, refresh token rotation

> In the context of a NestJS API issuing JWT-based sessions, I decided DB-tracked sessions with max 5 concurrent per user, device fingerprint via SHA-256(UA+IP/24), and refresh-token rotation on every renew, to achieve server-side revocation, audit logs, and replay resistance, accepting one Postgres row per session over pure-stateless JWTs.

## Context

- **Stateless JWTs alone fail several B2B SaaS requirements**: cannot revoke server-side (without a blacklist that defeats statelessness), cannot list "your active devices" for the user, cannot enforce "max sessions per user" or "sign out from all devices", cannot detect refresh-token replay.
- **OWASP Session Management Cheat Sheet recommends server-side session tracking** for any application with non-trivial revocation needs — verbatim *"servers should be able to invalidate sessions on demand"*.
- **OLS production reference**: `Session` table with `(userId, deviceFingerprint, refreshTokenHash, lastSeenAt, expiresAt)`, max 5 active per user, device fingerprint = SHA-256(`User-Agent` + IP `/24` block), refresh token rotated on every `/auth/refresh` call. Validated at OLS production scale.
- **NIST SP 800-63B §7.1** recommends session idle timeout of 30 min for AAL2 and absolute timeout of 12 hours — paved-road adopts these as defaults, configurable per project.
- **Refresh-token rotation** is OAuth 2.1 Best Current Practice (BCP) — re-issuing the refresh token on every renew detects replay because the previous token is invalidated.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **DB-tracked + max 5 + device fingerprint + refresh rotation** | Server-side revocation; audit log; "your devices" UX; "sign out from all"; refresh replay detection; OWASP-aligned; OLS production reference | 1 Postgres row per session (negligible); cleanup job for expired rows |
| Stateless JWT + short access + long refresh, no DB | Simplest; scalable; CDN-cacheable | No revocation without blacklist; no audit; no max sessions; no replay detection |
| OWASP defaults (idle 30 min + absolute 12 h) without extensions | Compliant baseline | Misses max-concurrent + device fingerprint + rotation; partial coverage |
| Redis-only session store | Faster than Postgres | Adds a second data store as critical path; revocation works but audit log requires a second sink |
| Cookie sessions (express-session + connect-pg-simple) | Universal Express pattern | Cookies don't fit SPA + mobile clients cleanly; bigger payloads than JWT |

## Decision

Adopt **DB-tracked sessions with max 5 concurrent per user, device fingerprint, and refresh-token rotation**, **because** OWASP Session Management Cheat Sheet + NIST SP 800-63B §7 + OAuth 2.1 BCP §6.1 each independently require server-side session tracking, AAL2-compliant idle/absolute timeouts, and refresh-token rotation with replay detection, and pure-stateless JWT alone cannot satisfy any of these without a blacklist that defeats statelessness. Concrete schema (Prisma):

```prisma
model Session {
  id                String   @id @default(cuid())
  userId            String
  user              User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  deviceFingerprint String   // SHA-256(UA + IP /24 block)
  userAgent         String   // for UI display, NOT for matching
  ipLastSeen        String   // for UI display, NOT for matching
  refreshTokenHash  String   // SHA-256 hex of the current refresh token — see "Hash choice for high-entropy tokens" below
  issuedAt          DateTime @default(now())
  lastSeenAt        DateTime @default(now())
  expiresAt         DateTime
  revokedAt         DateTime?

  @@index([userId, revokedAt])
  @@index([deviceFingerprint])
}
```

Behavioural rules:

- **Access token**: signed JWT, 15 min TTL (NIST SP 800-63B AAL2 idle ceiling).
- **Refresh token**: opaque random 32-byte hex (256 bits of entropy), 7 day TTL, hashed (SHA-256, see *Hash choice for high-entropy tokens* below) in DB. Rotated on every `/auth/refresh` — old hash zeroed, new hash stored, response carries the new value.
- **Refresh replay detection**: if a refresh token reaches the verifier and its hash matches a record where `revokedAt IS NOT NULL`, treat as compromise — revoke EVERY active session for the user and require re-login. Logs to audit at error severity.
- **Max concurrent**: on issuing the 6th active session for a user, the oldest non-revoked session is automatically revoked (FIFO). Default is 5, configurable per project via env `MAX_SESSIONS_PER_USER`.
- **Device fingerprint** is SHA-256(`User-Agent` + IP truncated to /24 block). NOT used for security gating (UAs change too easily) — used to (a) detect "new device" for optional MFA challenge, (b) populate "your devices" UI.
- **Idle timeout**: 30 min — last_seen_at update on every authenticated request via NestJS interceptor; if older than 30 min on refresh attempt, force re-login.
- **Absolute timeout**: 12 h on access path, 7 days on refresh path. Matches NIST SP 800-63B AAL2.

### Hash choice for high-entropy tokens

AgDR-0183 mandates Argon2id for password storage. That mandate covers
low-entropy inputs (user-chosen passwords, MFA recovery codes). Refresh
tokens in this AgDR are opaque cryptographically-random 32-byte values
(256 bits of entropy, keyspace 2^256). At that entropy level Argon2id
provides **no marginal security** over a fast hash — brute-force search
of a 2^256 keyspace is computationally infeasible regardless of hash
speed — and adds ~50 ms latency plus 19 MiB per verify call.

The hash for refresh-token storage is therefore **SHA-256** (deterministic,
which also lets the lookup go straight through
`WHERE refresh_token_hash = sha256(presented)`). Consumers wanting an
additional defence against a DB-leak-then-rainbow-table attack can
substitute **HMAC-SHA-256** with a server-side secret read from OVH Secret Manager
(AgDR-0105) — same properties at storage, plus the attacker now also
needs the server secret to forge any candidate.

[OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
and [OAuth 2.1 BCP §4.14](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-security-topics)
are both silent on the hash choice for refresh-token storage; expert
sources ([Paragon Initiative — Split Tokens](https://paragonie.com/blog/2017/02/split-tokens-token-based-authentication-protocols-without-side-channels),
[Apigee — Hashing tokens](https://docs.apigee.com/api-platform/security/oauth/hashing-tokens))
converge on SHA-256 as sufficient for ≥32-byte random tokens.

0 innovation tokens — every primitive is OWASP/NIST/OAuth 2.1 BCP textbook.

## Consequences

- New Prisma migration `add_session_table` shipped with paved-road backend cluster.
- `auth.service.ts` `issueTokens(userId, deviceCtx)`, `refresh(userId, oldToken)`, `revokeSession(sessionId)`, `revokeAllSessions(userId)`.
- New API endpoints: `GET /auth/sessions` (list), `DELETE /auth/sessions/:id` (revoke), `DELETE /auth/sessions` (revoke all).
- BullMQ scheduler (AgDR-0094) runs `cleanup-expired-sessions` daily — purge `Session` rows where `expiresAt < now - 30d` (audit retention window).
- Audit log entry (per AgDR-0136) on every session issue/revoke/replay-detected.
- Refresh tokens are NEVER logged (Pino redact rules per AgDR-0128 add `refresh_token`).

### Trip wires

- **Tighten `MAX_SESSIONS_PER_USER` to 3** if abuse pattern (one user juggling 20 devices) materialises.
- **Switch to Redis session store** if `Session` table contention measurably impacts auth latency (>50 ms p99) — Postgres + index suffices at our scale.
- **Add binding to TLS client cert** for regulated tenants requiring token binding.
- **Adopt RFC 9449 DPoP** if proof-of-possession refresh tokens become a customer requirement.

### Token budget

McKinley innovation tokens spent: **0**. Every piece (DB tracking, max concurrent, device fingerprint for UX, refresh rotation, replay detection) is OWASP / NIST / OAuth 2.1 BCP textbook.

## Baseline & Deviations

**Baseline:** [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) + [NIST SP 800-63B §7 Session Management](https://pages.nist.gov/800-63-3/sp800-63b.html) + [OAuth 2.1 BCP refresh rotation](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/20260516015325/https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- DB tracking + revocation aligns with OWASP Session Management CS verbatim.
- 30 min idle / 12 h absolute matches NIST SP 800-63B AAL2 §7.1.
- Refresh-rotation + replay detection matches OAuth 2.1 BCP §6.1 verbatim.
- SHA-256 storage for opaque ≥32-byte refresh tokens is consistent with the
  silence of OWASP / NIST / OAuth 2.1 BCP on the hash choice and the
  converging expert guidance (Paragon Initiative, Apigee); Argon2id is
  reserved for low-entropy inputs per AgDR-0183.

## Artifacts

- `templates/backend/apps/api/src/auth/auth.module.ts` — Session repo wiring
- `templates/backend/apps/api/src/auth/auth.service.ts` — issueTokens / refresh / revoke
- `templates/backend/apps/api/prisma/schema.prisma` — `Session` model
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [NIST SP 800-63B Digital Identity Guidelines](https://pages.nist.gov/800-63-3/sp800-63b.html)
- [OAuth 2.1 BCP — refresh rotation](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1)
- [RFC 9449 — OAuth 2.0 DPoP](https://datatracker.ietf.org/doc/html/rfc9449)
- Cross-references: [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md), [AgDR-0183](AgDR-0183-argon2id-as-password-hashing-with-owasp-parameters.md), [AgDR-0185](AgDR-0185-totp-mfa-with-recovery-codes-as-second-factor.md), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md), [AgDR-0128](AgDR-0128-pino-as-logging-stack.md)
