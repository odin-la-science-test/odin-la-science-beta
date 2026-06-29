---
id: AgDR-0066
timestamp: 2026-05-06T13:30:00Z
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
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/package.json
    sha256: e468f77578e724e838d49303804f71e1966b293b6dcadb7b781a6813e6e038a3
---

# Passport.js (with @nestjs/passport) as the authentication library

> In the context of a NestJS backend needing an authentication library with broad strategy support, I decided Passport.js as the auth library, to achieve NestJS-native auth with broad strategy ecosystem, accepting Passport's age-show callback API.

## Context

- **Authentication needs on the paved road**:
 - Email/password (with argon2 hashing per OLS pattern)
 - OAuth providers (Google + future Microsoft, Apple, GitHub)
 - JWT sessions in httpOnly cookies (15min access, 7d refresh)
 - MFA TOTP (otplib + qrcode)
 - Custom flows (CAS for Université Lille per OLS, future paved-road project may need SAML)
 - Roles + permissions (ADMIN, USER, etc.)
 - Account flows (signup, password reset, email verification, account deletion)
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **Passport.js = the boring NestJS auth incumbent**: ~1.9M weekly npm downloads, 10+ years production, official NestJS docs path (`docs.nestjs.com/security/authentication`), official `@nestjs/passport` module
 - **Better Auth = modern challenger**: launched 2024, v1.x in 2026, NestJS adapter `nestjs-better-auth` is community-maintained beta
 - **No documented Passport failure** for our use cases — Passport excels at email/password + OAuth + JWT exactly which is 95% of B2B SaaS auth
 - **Auth.js / NextAuth** is Next.js-coupled (we're SPA + NestJS API per [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)) → not the relevant incumbent for our context
- **OLS production reference**: OLS uses `@nestjs/passport` + `passport-jwt` for JWT auth, custom Google OAuth + CAS clients, argon2 password hashing, MFA via otplib — production-validated pattern at OLS scale
- **AI tooling alignment**: Claude/v0/ChatGPT output `@nestjs/passport` + `passport-jwt` scaffolding by default for NestJS auth questions
- 2026 ecosystem signals (cross-checked):
 - **Passport.js v0.7.x** stable, Jared Hanson maintenance, 500+ strategy ecosystem
 - **`@nestjs/passport` v11.x** = official NestJS wrapper, well-documented
 - **passport-jwt** = JWT strategy, widely used
 - **passport-google-oauth20**, **passport-microsoft**, **passport-saml** etc. = first-class OAuth/SAML strategies

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Passport.js + @nestjs/passport** | Boring NestJS auth incumbent (~1.9M weekly dl, 10+ years); official NestJS docs path; 500+ strategy ecosystem (every OAuth/SAML/custom flow); AI tooling default; OLS production continuity; zero innovation token; @nestjs/passport official module integration | Verbose wiring (assemble strategies + guards + sessions/JWT + refresh explicitly); session/JWT logic written by application (not a single `auth.api` call) |
| Better Auth + nestjs-better-auth | Modern unified API (`auth.api.signInEmail` etc.); built-in MFA, magic links, passkeys, account linking; modern TS-first DX | **Modern token spend** without documented Passport failure; Better Auth launched 2024 (2 years vs Passport 10+ years); `nestjs-better-auth` is community-maintained beta with Fastify support (we use Express adapter); smaller community = fewer StackOverflow answers; AI tooling defaults to Passport for NestJS |
| NextAuth / Auth.js | Largest React auth ecosystem (~1.5M weekly dl) | **Next.js-coupled**, not relevant for our SPA + NestJS API architecture |
| Lucia | TS-first modern, popular 2024 | **Going maintenance mode 2024** — explicitly announced by maintainer |
| Clerk / Auth0 / Supabase Auth (SaaS) | Zero auth code | SaaS = paid + sub-processor — clash with self-hosted posture |
| Custom (raw bcrypt + JWT) | Full control | Reinvents Passport's 10 years of OAuth strategies + session management; security risk |

## Decision

Chosen: **Passport.js with the official `@nestjs/passport` module**, because (1) **Choose Boring Technology framework rigorously applied** — Passport.js is the boring NestJS auth incumbent with ~1.9M weekly npm downloads, 10+ years of production hardening, the OFFICIAL NestJS docs path (`docs.nestjs.com/security/authentication`), and an ecosystem of 500+ strategies covering every OAuth provider + SAML + LDAP + custom flow we'll ever need; (2) **No documented Passport failure** for our use cases — email/password + JWT + OAuth + MFA is exactly Passport's sweet spot, with explicit code patterns documented for 10+ years; (3) **AI tooling alignment** — Claude/v0/ChatGPT default to `@nestjs/passport` + `passport-jwt` scaffolding for NestJS auth questions, AI agents developing the paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) hit fewer hallucinations on stack they already understand (Brethorst 2025); (4) **OLS production continuity** — OLS uses `@nestjs/passport` + `passport-jwt` + custom Google OAuth + CAS Lille + argon2 + otplib MFA in production, validating the pattern at our scale; (5) **Zero innovation token spent** per McKinley — strict boring choice; (6) **Better Auth eliminated** by being a 2-year-old library with community-maintained beta NestJS adapter (with Fastify support — we use Express per [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md)) when Passport handles all our needs without spending a token; **NextAuth eliminated** by Next.js coupling (we're SPA + NestJS); **Lucia eliminated** by maintenance mode announcement; **Clerk/Auth0/Supabase eliminated** by SaaS posture; **custom auth eliminated** by reinventing 10 years of OAuth strategies + security risk; (7) **trade-offs accepted**: Passport requires more explicit wiring than Better Auth's unified `auth.api` API, but the explicit wiring fits NestJS DI + Guards architecture and is documented by every NestJS auth tutorial.

## Consequences

- All paved-road backend projects use **Passport.js** (current stable v0.7.x line) via the official **`@nestjs/passport`** module (current stable v11.x line).
- **Strategies adopted per project as needed** (Passport ecosystem):
 - `passport-jwt` for JWT bearer + cookie auth
 - `passport-local` for email/password
 - `passport-google-oauth20` for Google OAuth
 - `passport-microsoft` / `passport-apple` / `passport-github` etc. as needed
 - `passport-saml` for enterprise SSO when needed
- **JWT pattern** (per OLS): access token 15min in httpOnly cookie, refresh token 7d, MFA TOTP via `otplib` + `qrcode`, password hashing via `argon2`.
- **Guards + decorators**: NestJS standard `@UseGuards(AuthGuard('jwt'))` + custom `@Roles(...)` decorator for RBAC.
- **Session storage**: JWT-only (stateless) by default; if persistent sessions needed, store session metadata in Postgres (per OLS pattern with SQL triggers for cleanup).
- **Account flows** (signup, password reset, email verification): wired explicitly via NestJS controllers + Email service ([AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md)) for magic-link / verification / reset emails.
- **OLS reference**: direct continuity — OLS already uses this pattern.
- **Re-evaluation triggers** for moving from Passport:
 - Better Auth ecosystem matures with official (not community) NestJS adapter and Express compat
 - Auth.js drops Next.js coupling and becomes framework-agnostic with first-class NestJS support
 - A specific paved-road project requires features Passport doesn't cover (passkey-only flows, complex account linking) without significant glue code
- **Migration path** if superseded: auth code is wrapped in NestJS guards + controllers → swap Passport strategies to Better Auth handlers behind the same controller interface. Bounded migration but real refactor (days per project).

## Baseline & Deviations

**Baseline:** [NestJS Authentication guide (Passport-based, official path)](https://docs.nestjs.com/security/authentication) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095702/https://docs.nestjs.com/security/authentication
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Password hashing | NestJS guide examples use bcrypt | `argon2` (per OLS production pattern) | argon2 is the OWASP-recommended modern KDF (PHC winner); stronger memory-hardness than bcrypt |
| JWT delivery | NestJS guide shows JWT in `Authorization: Bearer` header from local storage / client | httpOnly cookie (access 15min, refresh 7d) | XSS hardening — httpOnly cookies are not reachable by JS unlike header-based tokens stored in localStorage |
| MFA | NestJS guide does not cover MFA in the canonical Authentication chapter | `otplib` + `qrcode` for TOTP MFA enrollment + verification | MFA is a B2B SaaS table-stakes feature; OLS-validated stack |
| Sessions | NestJS guide shows session-based variant with `express-session` as one of two paths | JWT-only stateless by default; persistent metadata in Postgres only if explicitly required | Stateless scaling fits horizontal Docker Compose replicas without session-store coordination |

## Artifacts

- This AgDR
- Passport.js official site: <https://www.passportjs.org>
- Passport.js GitHub (MIT): <https://github.com/jaredhanson/passport>
- @nestjs/passport official module: <https://docs.nestjs.com/recipes/passport>
- NestJS Authentication docs (Passport-based, the official path): <https://docs.nestjs.com/security/authentication>
- passport-jwt strategy: <https://github.com/mikenicholson/passport-jwt>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Better Auth (modern alternative considered + eliminated): <https://better-auth.com>
- nestjs-better-auth (community-maintained beta — eliminated): <https://github.com/ThallesP/nestjs-better-auth>
- Auth.js / NextAuth (eliminated — Next.js coupled): <https://authjs.dev>
- Encore — NestJS Authentication Guide 2026: <https://encore.dev/articles/nestjs-authentication-guide>
- Related decisions: [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres for session storage if persistent), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS + Express adapter), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (OVH Secret Manager for JWT secret), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md) (Infomaniak SMTP for auth emails), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework)
- OLS reference: OLS lines 74-77, 110-118 — OLS uses @nestjs/passport + passport-jwt + argon2 + otplib MFA in production. Direct continuity.
