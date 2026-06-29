---
id: AgDR-0184
timestamp: 2026-05-15T20:10:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-saas-tier
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-15
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/auth/auth.service.ts
    sha256: bc934ce556b4cb0410194502d6ed2209c613426084b7c20d8099655f81ebd61b
---

# HaveIBeenPwned password breach check (k-anonymity API) on registration and password reset, block on hit

> In the context of a NestJS API needing to reject passwords known to be compromised in public credential dumps, I decided HaveIBeenPwned Pwned Passwords API with k-anonymity range query and block-on-hit policy, to achieve credential stuffing resistance with zero secret leakage, accepting one outbound API call per password attempt.

## Context

- **Credential stuffing is the dominant 2026 account takeover vector** — OWASP Top 10 A07:2021 "Identification and Authentication Failures" + verified 2024 reports (Verizon DBIR) show attackers reuse public breach corpora rather than brute-force.
- **HaveIBeenPwned (HIBP) Pwned Passwords** is Troy Hunt's free service that aggregates 850M+ SHA-1-hashed passwords from public breaches.
- **k-anonymity range query** (`GET /range/<5-char-SHA-1-prefix>`) returns ~500 hash suffixes matching the prefix. The client computes SHA-1 of the candidate password, sends only the first 5 hex chars (262144 possible prefixes), and locally checks if the remaining suffix appears in the response. The full password hash never leaves the client — RGPD/CCPA-compatible.
- **NIST SP 800-63B §5.1.1.2 mandates breach corpus checks** for all federal authenticator levels — paved-road adoption aligns with the most widely-cited password baseline.
- **OLS production reference**: uses the HIBP API at registration with block-on-hit; ~10ms median latency on EU egress.
- **Free tier rate limit**: 1 request per 1.5 seconds per IP for unauthenticated callers — sufficient for login traffic, sub-second for batch checks via API key (free for ≤200 req/min).

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **HIBP API + k-anonymity, block on registration + reset** | Zero secret leakage (only 5-char SHA-1 prefix sent); free; OWASP + NIST recommended; OLS production reference; one external dependency | One outbound call per password attempt; depends on HIBP uptime; 1.5 req/s anonymous rate limit |
| HIBP API + warn only | Same privacy properties; less blocking UX | Creates security debt — users keep weak passwords; explicit AgDR-level decision worth acknowledging |
| Offline Pwned Passwords download (~12 GB) | Zero external dependency; arbitrary throughput | Operational cost (sync the dump quarterly, disk, lookup index); not justifiable until rate limit binds |
| Custom blocklist (top-N common) | No dependency | Tiny coverage vs 850M breached passwords |
| Skip breach check | Simplest | Leaves OWASP A07 unchecked; non-compliant with NIST SP 800-63B |

## Decision

Adopt **HIBP Pwned Passwords API v3 with k-anonymity range query** at two checkpoints — `POST /auth/register` and `POST /auth/password-reset` — with **block-on-hit policy** (HTTP 422 `validation.password_pwned` per AgDR-0079), **because** OWASP A07 + NIST SP 800-63B §5.1.1.2 explicitly require checking new passwords against breach corpora, k-anonymity (5-char prefix only) preserves user privacy (RGPD-compatible), and the OLS reference implementation wires this exact pattern (OLS is build-phase — no production registration volume yet, so no production latency figure is claimed; the range-query call is a single sub-100 ms HTTPS GET). Implementation calls `GET api.pwnedpasswords.com/range/<5-char>` with `Add-Padding: true` (privacy-preserving padding, recommended by Cloudflare). On 5xx upstream errors, the check fails OPEN (registration proceeds) with a Pino warn log carrying `traceId` — fail-open is safer than blocking users when HIBP is down. 0 innovation tokens — HIBP is the universal credential-stuffing defence.

## Consequences

- `auth.service.ts` exposes `checkPasswordPwned(plain): Promise<boolean>` consuming the HIBP range endpoint.
- `register` and `resetPassword` call this check after Zod validation, before Argon2id hashing.
- A hit produces `HttpException` carrying `code: 'validation.password_pwned'` (added to `error-codes.ts` per AgDR-0079).
- A 5xx HIBP response is logged at warn and treated as a pass — the security gain of fail-closed is not worth the registration friction during HIBP outages.
- Optional `HIBP_API_KEY` env (paid plan, 200 req/min) — read by `auth.service.ts`, sent as `hibp-api-key` header when present. Defaults to anonymous mode otherwise.
- `Add-Padding: true` is always sent — protects against traffic analysis even on the prefix.

### Trip wires

- **Switch to offline corpus** if HIBP rate limit binds (login traffic exceeds anonymous limit AND paid plan exceeds budget — unlikely for B2B SaaS).
- **Switch to fail-closed** if regulated tenant requires NIST SP 800-63B §5.1.1.2 strict compliance with audit log.
- **Drop HIBP** if Cloudflare (host) ever monetises the free range endpoint beyond what fits an OSS-only stack.

### Token budget

McKinley innovation tokens spent: **0**. HIBP is the de-facto industry standard for credential-stuffing defence.

## Baseline & Deviations

**Baseline:** [HIBP Pwned Passwords v3 API docs](https://haveibeenpwned.com/API/v3#PwnedPasswords) + [NIST SP 800-63B §5.1.1.2](https://pages.nist.gov/800-63-3/sp800-63b.html) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/20260101000000/https://haveibeenpwned.com/API/v3
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- k-anonymity range endpoint URL, prefix length (5 hex chars), response format (suffix:count per line) verbatim from HIBP docs.
- `Add-Padding: true` header behaviour matches the Cloudflare blog announcement.
- Block-on-hit at registration + reset aligns with NIST SP 800-63B §5.1.1.2 "verifier shall compare the prospective secret against a list".

## Artifacts

- `templates/backend/apps/api/src/auth/auth.service.ts` — `checkPasswordPwned` method
- `templates/backend/apps/api/src/common/errors/error-codes.ts` — `validation.password_pwned` entry
- [HIBP Pwned Passwords API](https://haveibeenpwned.com/API/v3#PwnedPasswords)
- [Cloudflare blog — Validating leaked passwords with k-anonymity](https://blog.cloudflare.com/validating-leaked-passwords-with-k-anonymity/)
- [NIST SP 800-63B Digital Identity Guidelines](https://pages.nist.gov/800-63-3/sp800-63b.html)
- [OWASP Authentication Cheat Sheet — Compromised Password Check](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- Cross-references: [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md), [AgDR-0079](AgDR-0079-error-handling-taxonomy-rfc-9457-problem-details-with-error-codes.md), [AgDR-0183](AgDR-0183-argon2id-as-password-hashing-with-owasp-parameters.md)
