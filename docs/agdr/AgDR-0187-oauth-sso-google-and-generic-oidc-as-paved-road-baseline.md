---
id: AgDR-0187
timestamp: 2026-05-15T20:40:00Z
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

# OAuth/SSO providers paved-road — `openid-client` as the single OIDC strategy (Google + generic IdPs)

> In the context of a NestJS API needing federated login for B2B SaaS users, I decided `openid-client` (Passport-wrapped) as the single OIDC strategy covering Google and every other OIDC-compliant IdP via standards-based discovery, to achieve broad enterprise compatibility with one OpenID-Certified actively-maintained library, accepting one OIDC abstraction over per-provider strategies.

## Context

- **B2B SaaS customers reliably request three federated login families**:
  1. Google Workspace (default for SMB)
  2. Microsoft Entra ID / Azure AD (default for enterprise Windows shops)
  3. Self-hosted IdP / on-prem (Keycloak, Zitadel, Authentik, Okta, Auth0, ADFS, CAS for academic) — the long tail.
- **OIDC (OpenID Connect)** is the canonical 2026 federation protocol — every modern IdP (Google included) exposes an OIDC `/.well-known/openid-configuration` discovery document. Google publishes `https://accounts.google.com/.well-known/openid-configuration` and an OIDC-compliant client speaks to it without any Google-specific code.
- **Passport per-provider strategy ecosystem is mostly abandoned**: `passport-google-oauth20` latest npm publish is 2019-03-08 (v2.0.0, 7 years stale per the npm registry timestamps); `passport-microsoft`, `passport-okta` etc. follow the same drift. `passport-openidconnect` (passportjs.org-maintained) is alive but minimal — it requires the consumer to fill `authorizationURL` / `tokenURL` / `userInfoURL` manually because it does not auto-discover from `/.well-known/openid-configuration`.
- **`openid-client` (panva)** is the OpenID Certified™ JavaScript Relying Party — v6.8.4 released 2026-04-27, 163 releases in its lifetime, used by Auth.js / NextAuth internally. Native OIDC discovery, PKCE-by-default, JAR + Pushed Authorization Requests + DPoP support. Ships a Passport strategy adapter (`Strategy` from `openid-client/passport`).
- **OLS production reference**: custom HTTP `GoogleOAuthClient` (98 lines, direct calls to `/o/oauth2/token` + `/oauth2/v3/userinfo`) plus a `CasClient` for Université Lille. CAS is the only one that does NOT speak OIDC — handled via a CAS-to-OIDC bridge if needed (Keycloak supports CAS-as-broker), keeping the paved-road auth surface OIDC-only.
- **Per memory `feedback_no_overformalization.md`**: project-specific providers (OLS CAS) stay as `locals[]` extensions, NOT baked into the paved road.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **`openid-client` (Passport-wrapped), single strategy for Google + generic** | One library covers Google AND every OIDC IdP via standard discovery; OpenID Certified™; actively maintained by panva (releases monthly); native PKCE / DPoP / JAR support; same library is the engine behind Auth.js | One new dependency (vs zero before — but replaces two unmaintained ones) |
| `passport-google-oauth20` + `passport-openidconnect` (prior paved-road choice) | Two boring named strategies; covered "Sign in with Google" UX badges | `passport-google-oauth20` latest publish 2019-03 — de-facto abandoned; `passport-openidconnect` requires manual endpoint config (no auto-discovery); two libs to track vs one |
| Direct HTTP client (matches OLS) | Zero dependency surface | 100 LoC of token + userinfo + state plumbing per provider; no PKCE / JAR / DPoP unless added by hand; reinvents the wheel against an OpenID-Certified library |
| `google-auth-library-nodejs` (Google official) for Google + `openid-client` for the rest | Vendor-blessed for Google | google-auth-library is sized for Google Cloud auth (Workload Identity Federation, JWT service accounts) — overkill for a simple consumer "Sign in with Google" flow; splits the auth path across two libs for no net gain |
| Auth.js / NextAuth | All-in-one | Next.js-coupled; paved road is SPA + NestJS, not Next |
| Better Auth | Modern challenger | Beta NestJS adapter; AgDR-0066 already rejected for paved-road auth |

## Decision

Adopt **`openid-client` v6+ (Passport adapter from `openid-client/passport`) as the single federated-login strategy on the paved-road backend**, configured at boot for one or more issuers via env (Google by default; consumer adds more by populating extra `OIDC_*` blocks), **because** OIDC discovery covers every modern IdP including Google through one standards-based code path, `openid-client` is OpenID Certified™ and actively maintained (v6.8.4 published 2026-04-27, by panva — the maintainer trusted across the Node OIDC ecosystem and used by Auth.js), and the alternative `passport-google-oauth20` is de-facto abandoned (last npm publish 2019-03-08). One library replaces two; PKCE + DPoP + JAR support arrives by default.

CAS (and any other non-OIDC legacy protocol) stays out of the paved road: consumer projects needing it either front it with a Keycloak / Zitadel / Authentik OIDC broker, or ship it as a `locals[]` extension (AgDR-0006 override mechanism).

0 innovation tokens — OpenID Certified™, vendor-agnostic, single-library OIDC client is the boring 2026 federation stack.

## Consequences

- `auth.module.ts` registers one `OidcStrategy` per configured issuer (Google + zero or more generic issuers). Each issuer is read from env at boot; `openid-client.discovery(issuerURL)` resolves the endpoints. PKCE is enabled by default.
- Endpoints follow the pattern `GET /auth/oidc/:issuer` (initiate) and `GET /auth/oidc/:issuer/callback`. The legacy alias `GET /auth/google` MAY be wired to the `google` issuer for the "Sign in with Google" button UX; that is an alias, not a separate strategy.
- All flows return the JWT pair (access + refresh, per AgDR-0186) on success, set as httpOnly cookies, and redirect to the frontend.
- User auto-provisioning on first OAuth/OIDC login: `email`, `name`, `picture` map to `User`; `OAuthIdentity (provider, sub)` links the external identity to local `User.id`. Second-time login matches by `(provider, sub)`.
- Email-based account linking: if the OIDC profile's email matches an existing `User.email`, link the identity ONLY if `User.emailVerified === true` (else respond `403 authorization.email_unverified` — prevents account takeover via OAuth on unverified accounts).
- Per-provider scope: `openid email profile` minimum, additional scopes opt-in per consumer project.
- CAS, SAML, custom protocols are explicitly **not** in the paved road. Consumer projects needing them either (a) configure Keycloak/Zitadel/Authentik as an OIDC broker fronting the legacy IdP, or (b) ship the provider as a `locals[]` extension.
- All OIDC `client_secret` values come from OVH Secret Manager (AgDR-0105) — never committed.
- **Module system**: `openid-client` v6 is ESM-only by design (panva, `"type": "module"`). Paved-road backend consumers compile to CommonJS per [AgDR-0193](AgDR-0193-commonjs-with-require-esm-bridge-as-backend-module-system.md) and consume it via the Node 22.12+ `require(esm)` bridge — no ESM migration prerequisite. The strategy file at `templates/backend/apps/api/src/auth/strategies/oidc.strategy.ts` works as shipped on the [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) LTS baseline.

### Trip wires

- **Reopen if `openid-client` itself is abandoned** (no signal — v6.8.4 is 3 weeks old at time of writing).
- **Add `passport-saml` as paved-road strategy** if SAML becomes a recurring procurement requirement across multiple paved-road consumers (single occurrence = `locals[]` extension; pattern repetition = paved road).
- **Pre-configure named issuers for Microsoft Entra / Okta** at the env-template level if those become dominant in the customer base — currently the generic flow covers them.
- **Add WebFinger / RFC 7033 issuer discovery** for "enter your email, we resolve your IdP" UX if multi-tenant SSO becomes a UX bottleneck.
- **Enable DPoP** (RFC 9449, supported by `openid-client` natively) once browser passkey/DPoP-capable clients reach the paved-road frontend stack.

### Token budget

McKinley innovation tokens spent: **0**. OpenID Certified™ single-library OIDC client is the canonical 2026 boring federation stack.

## Baseline & Deviations

**Baseline:** [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) + [`openid-client` (panva)](https://github.com/panva/openid-client) + [`openid-client` on passportjs.org](https://www.passportjs.org/packages/openid-client/) — **Accessed:** 2026-05-15
**Archived:** https://web.archive.org/web/20260514234235/https://openid.net/specs/openid-connect-core-1_0.html
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- OIDC discovery URL `/.well-known/openid-configuration` matches OIDC Core §4 verbatim; Google's discovery doc lives at `https://accounts.google.com/.well-known/openid-configuration`.
- Authorization Code Flow with PKCE (the `openid-client` default) matches OAuth 2.1 BCP §2.1.1.
- Email-verified gate on account linking aligns with OWASP Authentication Cheat Sheet §"Federated identity providers".
- `openid-client` v6.8.4 published 2026-04-27 (npm registry timestamps) — actively maintained. `passport-google-oauth20` v2.0.0 published 2019-03-08 — the prior choice was de-facto abandoned.

## Artifacts

- `templates/backend/apps/api/src/auth/auth.module.ts` — wires the OIDC strategy
- `templates/backend/apps/api/src/auth/strategies/oidc.strategy.ts` — `openid-client` Passport strategy, one instance per configured issuer
- `templates/backend/apps/api/prisma/schema.prisma` — `OAuthIdentity` model
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [`openid-client` (panva, OpenID Certified™)](https://github.com/panva/openid-client)
- [`openid-client` Passport adapter — passportjs.org](https://www.passportjs.org/packages/openid-client/)
- [Google OIDC discovery endpoint](https://accounts.google.com/.well-known/openid-configuration)
- [OWASP Authentication Cheat Sheet — Federated identity](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Keycloak — Identity Brokering (CAS broker)](https://www.keycloak.org/docs/latest/server_admin/#_identity_broker)
- Cross-references: [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md), [AgDR-0006](AgDR-0006-paved-road-override-mechanism.md), [AgDR-0186](AgDR-0186-session-policy-db-tracked-max-concurrent-device-fingerprint-refresh-rotation.md)
