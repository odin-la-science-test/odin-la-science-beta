---
id: AgDR-0185
timestamp: 2026-05-15T20:20:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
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

# TOTP (RFC 6238) as MFA second factor with 10 single-use recovery codes mandatory at enrolment

> In the context of a NestJS API needing a second factor for accounts opting into MFA, I decided RFC 6238 TOTP via `otplib` plus 10 single-use recovery codes mandatory at enrolment, to achieve standards-compliant phishing-tolerant MFA with offline recovery, accepting TOTP's shared-secret weakness vs WebAuthn passkeys.

## Context

- **MFA is non-optional for B2B SaaS production** — OWASP Authentication Cheat Sheet, ISO 27001, SOC 2 all expect a second factor for privileged actions at minimum.
- **TOTP (RFC 6238) is the universal incumbent** — every authenticator app (Authy, Google Authenticator, 1Password, Bitwarden, Microsoft Authenticator) supports it; 10+ years field-tested; works offline; no biometric hardware required.
- **WebAuthn / passkeys are the modern phishing-resistant target** — Apple/Google/Microsoft pushing 2024-2026 — but require device-side authenticators users may not have universally yet, and library complexity is higher (`@simplewebauthn/server`).
- **Recovery codes are mandatory per OWASP MFA Cheat Sheet** — lockout on lost device must have a documented escape hatch that does NOT require human support.
- **OLS production reference**: TOTP via `otplib` + 10 hex recovery codes hashed with Argon2id, MFA toggle in user profile, gate on `POST /auth/mfa/verify` after login. Pattern proven in production.
- **Boring 2026 default per memory `feedback_methodology_agdr_for_fast_changing_landscapes.md`** does NOT apply — MFA standards are slow-changing (RFC 6238 unchanged since 2011); standard-adoption is appropriate.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **TOTP + recovery codes** | Universal authenticator-app support; offline; RFC 6238 standard since 2011; OWASP + OLS pattern; recovery codes survive lost device | Shared-secret on server (encrypted at rest); phishable if user types the code into a fake page |
| TOTP + WebAuthn + recovery codes | Adds phishing-resistant factor; future-aligned | Compounded scope; new library; non-trivial enrolment UX (FIDO2 flows); over-engineered for v1 paved road |
| WebAuthn only + recovery codes | Phishing-resistant by design; modern | Breaks users without passkey-compatible device; library complexity; not all browsers/passkey managers interoperate cleanly yet |
| SMS-OTP | Universally supported | SIM-swap attacks documented; NIST SP 800-63B-3 §5.1.3 deprecated SMS for high-assurance; cost per SMS |
| Email-OTP | No new dependency | Email account compromise == MFA bypass; same email as recovery factor = circular dependency |
| TOTP only (no recovery codes) | Simplest | Lost device = permanent lockout requiring support — OWASP anti-pattern |

## Decision

Adopt **TOTP RFC 6238 via the `otplib` npm package + 10 single-use recovery codes generated at MFA enrolment**, **because** OWASP MFA Cheat Sheet and NIST SP 800-63B §5.1.4 establish TOTP + backup codes as the baseline interoperable second factor, every modern authenticator app implements RFC 6238 unchanged since 2011, and the OLS production deployment validates the exact pattern (`otplib` + Argon2id-hashed recovery codes) at user scale. Concrete parameters: 6-digit OTP, 30-second window, SHA-1 HMAC (RFC 6238 default; SHA-256 not interoperable with most authenticator apps); ±1 window tolerance for clock drift. Recovery codes are 8-byte cryptographically-random hex strings, hashed with Argon2id (AgDR-0183) before storage, single-use (deleted on consumption). TOTP secret stored encrypted at rest with the application-level data-key (AgDR-0105 OVH-Secret-Manager-managed KEK). **Anti-replay protection** on the TOTP value itself is mandatory per RFC 6238 §5.2 ("The verifier MUST NOT accept the second attempt of the OTP after the successful validation has been issued for the first OTP") and OWASP MFA Cheat Sheet ("Ensure OTPs are single use" / "Invalidate the OTP on successful verification") — implemented via a short-lived cache keyed by `(userId, code)` with a 90 s TTL (covers the 30 s window plus the ±1 step drift). 0 innovation tokens — TOTP + recovery codes is the OWASP boring MFA pattern.

## Consequences

- `templates/backend/apps/api/src/modules/mfa/mfa.service.ts` exposes `enrol(userId): { secret, otpauthUrl, recoveryCodes }`, `verify(userId, code): boolean`, `consumeRecoveryCode(userId, code): boolean`, `disable(userId)`.
- `verify(userId, code)` first checks a 90 s replay marker in Valkey via the canonical `ioredis` client (AgDR-0091; ioredis-direct per AgDR-0092 Pattern 2 — **not** the `@nestjs/cache-manager` abstraction, which AgDR-0092 forbids) keyed by `mfa:totp:used:<userId>:<code>`; a hit returns false (replay rejected per RFC 6238 §5.2). On `verifySync({ token, secret, epochTolerance: 30 })` returning `{ valid: true }`, the marker is written (`SET … PX 90000`) before the boolean is returned. 90 s = 30 s step × 2 ± 1 drift window + safety margin. **otplib v13** replaced the v12 `authenticator` singleton (and its global `.options`) with a functional API — `generateSecret()`, `generateURI({ issuer, label, secret })`, `verifySync({ token, secret, epochTolerance })`; the RFC 6238 parameters (SHA-1 / 6 digits / 30 s period) are otplib's defaults, and `epochTolerance: 30` expresses the ±1-step clock-drift tolerance per-call.
- Enrolment UI displays the otpauth URL as a QR code (via `qrcode` npm package) AND prints the 10 recovery codes ONCE — user must store them before completing enrolment.
- Login flow: after Passport JWT issues, if `user.mfaEnabled === true`, the access token is downgraded to `mfa_pending` scope and `/auth/mfa/verify` must be called with a valid TOTP or recovery code before any regular API call succeeds.
- TOTP secret in DB is encrypted (AES-256-GCM) with a data-key fetched from OVH Secret Manager at startup (AgDR-0105). Plaintext never persisted.
- Recovery code hashes use Argon2id with the AgDR-0183 parameters; consumption clears the hash.
- WebAuthn is **deferred** to a follow-up AgDR — out of scope for v1.
- SMS-OTP, email-OTP, "no recovery codes" are **forbidden** by this AgDR.

### Trip wires

- **Adopt WebAuthn as additional factor** when (a) a customer mandates phishing-resistant MFA in a procurement RFP, OR (b) WebAuthn library footprint stabilises across passkey ecosystem (still maturing in 2026).
- **Switch to TOTP SHA-256** if/when major authenticator apps support it interoperably (currently only some; SHA-1 remains the safe default).
- **Add device-trust flow** (skip MFA on remembered device for 30 days) if user friction surveys justify; explicit follow-up AgDR.

### Token budget

McKinley innovation tokens spent: **0**. TOTP + recovery codes is the OWASP boring MFA baseline.

## Baseline & Deviations

**Baseline:** [OWASP Multifactor Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html) + [RFC 6238 TOTP](https://datatracker.ietf.org/doc/html/rfc6238) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/20260516201940/https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- 6-digit + 30s window + SHA-1 + ±1 drift matches RFC 6238 §4 verbatim parameters used by the majority of authenticator apps.
- 10 recovery codes hashed with the password algorithm matches OWASP Cheat Sheet "Backup Codes" verbatim.
- otpauth URL format follows the [Google Authenticator key URI format](https://github.com/google/google-authenticator/wiki/Key-Uri-Format).
- Anti-replay mandate quoted verbatim from RFC 6238 §5.2 ("The verifier MUST NOT accept the second attempt of the OTP after the successful validation has been issued for the first OTP") and reinforced by the OWASP MFA Cheat Sheet "Ensure OTPs are single use".

## Artifacts

- `templates/backend/apps/api/src/modules/mfa/mfa.service.ts` (forthcoming template)
- `templates/backend/apps/api/src/modules/mfa/mfa.controller.ts` (forthcoming template)
- [OWASP MFA Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
- [RFC 6238 TOTP](https://datatracker.ietf.org/doc/html/rfc6238)
- [`otplib` npm package](https://github.com/yeojz/otplib)
- [Google Authenticator Key URI Format](https://github.com/google/google-authenticator/wiki/Key-Uri-Format)
- [NIST SP 800-63B §5.1.4 Out-of-Band devices](https://pages.nist.gov/800-63-3/sp800-63b.html)
- Cross-references: [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md), [AgDR-0183](AgDR-0183-argon2id-as-password-hashing-with-owasp-parameters.md), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md), [AgDR-0186](AgDR-0186-session-policy-db-tracked-max-concurrent-device-fingerprint-refresh-rotation.md)
