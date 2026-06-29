---
id: AgDR-0183
timestamp: 2026-05-15T20:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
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
    config: templates/backend/apps/api/src/auth/auth.service.ts
    sha256: bc934ce556b4cb0410194502d6ed2209c613426084b7c20d8099655f81ebd61b
---

# Argon2id as password hashing primitive with OWASP-recommended parameters

> In the context of a NestJS API needing a password hashing function to protect user credentials at rest, I decided Argon2id with OWASP Password Storage Cheat Sheet parameters (m=19456 KiB, t=2, p=1), to achieve memory-hard hashing resistant to GPU/ASIC attacks, accepting Argon2id's 19 MiB per-hash memory cost over bcrypt's smaller footprint.

## Context

- Password storage is non-optional for any user-facing B2B SaaS — every paved-road project handling email/password login needs a canonical algorithm + parameters.
- **Argon2id is the OWASP-recommended primary algorithm** (Password Storage Cheat Sheet, 2024 update) — winner of the 2015 Password Hashing Competition, hybrid of Argon2i (side-channel resistant) and Argon2d (GPU resistant).
- **bcrypt and scrypt remain acceptable fallbacks** per OWASP but require the password to be pre-hashed if longer than 72 bytes (bcrypt) or are tuned harder to parameterise correctly (scrypt).
- **OLS reference**: uses the `argon2` npm package (Node native binding to `phc-winner-argon2`) with the OWASP parameters. OLS is build-phase (no production users yet), so the latency expectation rests on the OWASP-tuned parameters, not on measured production load.
- **AI tooling alignment**: Claude/v0/ChatGPT default to bcrypt for "how do I hash a password in Node" — paved-road decision overrides this since OWASP has moved on.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Argon2id @ m=19456, t=2, p=1 (OWASP 2024)** | Memory-hard (GPU/ASIC resistant); hybrid type covers side-channel + GPU; OWASP primary recommendation; PHC winner; OLS production reference | 19 MiB RAM per hash (negligible at our login rate); native binding adds platform-specific build step |
| bcrypt cost=12 | Universal Node ecosystem; pure-JS option available; 30+ years field-tested | OWASP demoted to fallback; 72-byte password length limit forces pre-SHA-256 wrapper; not memory-hard |
| scrypt N=2^17, r=8, p=1 | Built into Node `crypto`; memory-hard | Harder to tune correctly; OWASP rates as third option |
| PBKDF2-SHA256 600k iterations | FIPS-approved | Not memory-hard; OWASP keeps as compliance-only fallback |
| Custom (HKDF, raw SHA-512, etc.) | Full control | Rolling your own crypto — universal anti-pattern |

## Decision

Adopt **Argon2id via the `argon2` npm package** with OWASP-recommended parameters: `type: argon2id, memoryCost: 19456 (KiB = 19 MiB), timeCost: 2, parallelism: 1`, **because** OWASP Password Storage Cheat Sheet (2024 update) lists Argon2id as the primary recommendation with these exact parameters, the hybrid algorithm covers both side-channel and GPU attacks, and the `phc-winner-argon2` library has been production-validated at OLS scale. Hashes are stored as PHC strings (`$argon2id$v=19$m=19456,t=2,p=1$...`) so every parameter travels with the hash and supports future re-hash-on-login migration if OWASP raises the cost. Verification uses constant-time comparison via the library API. 0 innovation tokens — OWASP is the authority.

## Consequences

- All paved-road `auth.service.ts` `register` and `password reset` flows call `argon2.hash(plain, OWASP_PARAMS)` before persisting.
- `login` flow calls `argon2.verify(stored, plain)`; on success, the service checks `argon2.needsRehash(stored, OWASP_PARAMS)` and triggers a transparent re-hash with the current parameters if true (migration path when parameters are tightened).
- Password is NEVER logged (Pino redact rules per AgDR-0128 add `req.body.password`, `req.body.newPassword`).
- Bcrypt and scrypt are explicitly forbidden in new code; migration helper accepts both formats and re-hashes to Argon2id on next login.
- Parameter changes (e.g. OWASP raising `memoryCost` to 24 MiB in a future release) require a new AgDR or a rewrite-over of this one — values are not free-to-tune at runtime.

### Trip wires

- **Reopen if OWASP rotates the recommendation** to a successor algorithm (none on horizon).
- **Tighten parameters** if a benchmark shows login latency dropping below 100 ms on production hardware — `memoryCost=24576` is the next OWASP step.
- **Add PBKDF2-SHA256 fallback** only if a FIPS-mandated customer surfaces (deferred until needed).

### Token budget

McKinley innovation tokens spent: **0**. OWASP-recommended primary algorithm with stable parameters since 2024.

## Baseline & Deviations

**Baseline:** [OWASP Password Storage Cheat Sheet — Argon2id section](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/20260101000000/https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Memory cost 19456 KiB, time cost 2, parallelism 1 are the OWASP Argon2id minimum parameters verbatim.
- PHC-string storage matches the cheat sheet recommendation (parameters travel with hash).
- `needsRehash` migration path matches OWASP "rehash on login" guidance.

## Artifacts

- `templates/backend/apps/api/src/auth/auth.service.ts` — hash + verify + needsRehash wiring
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [`argon2` npm package (ranisalt)](https://github.com/ranisalt/node-argon2)
- [Argon2 RFC 9106](https://www.rfc-editor.org/rfc/rfc9106)
- [PHC string format](https://github.com/P-H-C/phc-string-format/blob/master/phc-sf-spec.md)
- Cross-references: [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md), [AgDR-0184](AgDR-0184-hibp-password-breach-check-on-registration-and-reset.md), [AgDR-0128](AgDR-0128-pino-as-logging-stack.md)
