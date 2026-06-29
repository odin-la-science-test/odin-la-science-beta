---
id: AgDR-0077
timestamp: 2026-05-08T00:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: false
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/main.ts
    sha256: dc5666a4d9f3090fa7840eaff3246c7d8a0197bc262cd05927864c587f241482
---

# URI-based API versioning (`/v1/`, `/v2/`) via `@nestjs/versioning` + 24-month deprecation window + RFC 9745 `Deprecation` + RFC 8594 `Sunset` headers

> In the context of a B2B SaaS REST API paved-road needing versioning + deprecation discipline, where URI-based versioning via @nestjs/versioning + 24-month deprecation + RFC 8594 Sunset/Deprecation headers is default, I decided URI versioning + 24-month deprecation + RFC headers, to achieve client-friendly version transitions, accepting URL-multiplicity overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **URI-based `/v1/` + 24-month window + RFC 9745+8594 headers + 410 Gone post-sunset** | Modal pattern verified (Microsoft Graph, Google Cloud AIP-185, Discord, Atlassian, Vercel, Cal.com production); NestJS default; OpenAPI integration straightforward; cheap insurance even before v2 | Hard cutover for clients (mitigated by 24-month window); URL changes for v2 migration |
| Date-header (Stripe `Stripe-Version: 2026-04-22.dahlia`) | Canonical for SDK-first SaaS at scale; preserves URL stability; account pinning model | Requires server-side transformation layer infrastructure; SDK auto-pinning needed; monthly release cadence; over-engineered pre-Series A |
| Numeric header (`X-API-Version: 1`) | NestJS supports natively | No verified B2B SaaS adopter signal; less common than URI |
| Media-type/`Accept` content negotiation | REST-purist preference (Fielding tradition) | Academic concern for non-HATEOAS REST; zero verified adopter; NestJS-supported but rarely used |
| Query parameter (`?version=1`) | Simple | No verified adopter; not built-in NestJS strategy |
| `v1.1`/`v1.2` minor URI segments | Semver-aligned | Google AIP-185 verbatim "must not expose minor or patch version numbers" |
| 12-month deprecation window | Familiar in startup context | "Signals indie SaaS to enterprise procurement" per verified; below 24-month industry standard |
| No formal deprecation policy | Maximum flexibility | Cal.com v1-no-sunset-date is anti-pattern per RFC 8594; enterprise customers need predictability |

## Decision

Adopt URI-based API versioning (paved road v1) **because** verified modal pattern across Microsoft Graph + Google Cloud + Discord + Atlassian + Vercel + Cal.com production proves URI is boring incumbent AND date-header (Stripe/GitHub) requires infrastructure pre-Series A B2B SaaS doesn't have AND 24-month window aligns Microsoft Graph + GitHub verified industry standard AND RFC 9745+8594 headers cost ~10 lines of middleware:

### 1. NestJS `@nestjs/versioning` configuration

```typescript
// apps/api/src/main.ts
import { VersioningType } from '@nestjs/common';

async function bootstrap() {
 const app = await NestFactory.create(AppModule);
 app.enableVersioning({
 type: VersioningType.URI,
 defaultVersion: '1', // all routes default to /v1 unless overridden
 });
 app.enableShutdownHooks(); // per AgDR-0070
 await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

### 2. Per-controller versioning

```typescript
// apps/api/src/modules/scheduling/events/events.controller.ts
@Controller({ path: 'events', version: '1' }) // matches /v1/events
export class EventsControllerV1 {
 //...
}

// When v2 emerges:
@Controller({ path: 'events', version: '2' }) // matches /v2/events
export class EventsControllerV2 {
 //...
}
```

### 3. Deprecation policy (24-month minimum window)

When v(N+1) is released:
- v(N) enters **deprecation phase**
- v(N) responses include `Deprecation` + `Sunset` headers
- v(N) MUST be supported for **24 months minimum** after v(N+1) GA release
- After sunset date: v(N) endpoints return `410 Gone` with migration link

Aligned with Microsoft Graph (verbatim "24 months in advance") + GitHub (24-month support window).

### 4. RFC 9745 `Deprecation` header (Standards Track, March 2025)

```http
GET /v1/events HTTP/1.1
Host: api.example.com

HTTP/1.1 200 OK
Deprecation: @1735689600
Link: <https://docs.example.com/api/v1/migrate-to-v2>; rel="deprecation" <!-- # agdr-skip-url-check -->
Content-Type: application/json
```

- Structured Date field (Unix timestamp prefixed with `@`)
- `Link` header with `rel="deprecation"` pointing to migration documentation

### 5. RFC 8594 `Sunset` header (Informational)

```http
HTTP/1.1 200 OK
Sunset: Sat, 31 Dec 2027 23:59:59 GMT
Link: <https://docs.example.com/api/v1/sunset-notice>; rel="sunset" <!-- # agdr-skip-url-check -->
```

- HTTP-date format (RFC 7231)
- Constraint per RFC 9745: `Sunset` MUST NOT be earlier than `Deprecation` date

### 6. Post-sunset `410 Gone` (GitHub pattern)

```http
GET /v1/events HTTP/1.1
Host: api.example.com

HTTP/1.1 410 Gone
Content-Type: application/json

{
 "error": "api_version_sunset",
 "message": "API v1 was sunset on 2027-12-31. Please migrate to /v2.",
 "migration_url": "https://docs.example.com/api/v1/migrate-to-v2" <!-- # agdr-skip-url-check -->
}
```

### 7. OpenAPI 3.1 `deprecated: true` per operation (AgDR-0075 integration)

Zod-driven OpenAPI generation (AgDR-0075) annotates deprecated routes with `deprecated: true` flag — single source of truth across docs + headers + monitoring.

### 8. Trip wires documented

- **Date-header (Stripe-style)** when public API >100 endpoints with frequent breaking shape changes OR official SDKs in 4+ languages OR engineering capacity for version-change modules — typically post-Series A
- **Per-endpoint version (Vercel pattern)** if specific endpoints diverge in cadence from rest of API
- **GraphQL field-level @deprecated (Linear pattern)** if shifting from REST to GraphQL

## Consequences

### Caddy routing (no changes needed)

URI versioning is transparent to Caddy reverse proxy — `/v1/*` and `/v2/*` both forward to the NestJS upstream which handles version dispatch internally.

### Deprecation middleware (NestJS)

```typescript
// apps/api/src/common/middleware/deprecation-headers.middleware.ts
@Injectable()
export class DeprecationHeadersMiddleware implements NestMiddleware {
 use(req: Request, res: Response, next: NextFunction): void {
 const route = req.route;
 if (route?.deprecated) {
 const deprecationDate = Math.floor(route.deprecatedSince.getTime() / 1000);
 const sunsetDate = route.sunsetAt.toUTCString();
 res.setHeader('Deprecation', `@${deprecationDate}`);
 res.setHeader('Sunset', sunsetDate);
 res.setHeader('Link', [
 `<${route.deprecationDocsUrl}>; rel="deprecation"`,
 `<${route.sunsetDocsUrl}>; rel="sunset"`,
 ].join(', '));
 }
 next();
 }
}
```

### Audit log integration (AgDR-0136)

Deprecated route hits logged to AgDR-0136 audit pipeline = visibility on which clients still use sunset-impending versions (proactive customer outreach for migration).

### Token budget

McKinley innovation tokens spent: **0**. `@nestjs/versioning` is NestJS first-party module + RFC headers via middleware + OpenAPI annotation already part of AgDR-0075 stack.

## Baseline & Deviations

**Baseline:** [NestJS — Versioning](https://docs.nestjs.com/techniques/versioning) + [IETF RFC 9745 Deprecation header](https://datatracker.ietf.org/doc/draft-ietf-httpapi-deprecation-header/) + [IETF RFC 8594 Sunset header](https://datatracker.ietf.org/doc/html/rfc8594) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260420081617/https://docs.nestjs.com/techniques/versioning
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Versioning enablement timing | NestJS docs present `enableVersioning` as opt-in; no guidance on enabling before v2 exists | Enable `VersioningType.URI` with `defaultVersion: '1'` from day 1 | Cheap future-proofing; routes are addressable as `/v1/...` immediately; zero migration penalty when v2 arrives |
| Deprecation window | RFC 9745/8594 are advisory, no prescribed duration | 24 months minimum after v(N+1) GA | Aligned with Microsoft Graph + GitHub verbatim 24-month industry standard; B2B enterprise annual budget cycles |
| Post-sunset behaviour | RFC 8594 informational, leaves post-sunset behaviour unspecified | Return `410 Gone` with migration URL | Matches GitHub published pattern; clearer client signal than ambiguous 404/503 |
| `Deprecation` header format | RFC 9745 allows Date or @timestamp | Structured `@<unix>` form + `Link: rel="deprecation"` to migration docs | Single canonical form simplifies middleware + client tooling; matches GitHub adoption |
| Minor URI segments | NestJS supports arbitrary `version` strings (e.g., `'1.1'`) | Forbidden — only major integer segments | Aligns with Google AIP-185 verbatim "must not expose minor or patch version numbers" |

## Artifacts

- Bootstrap: `apps/api/src/main.ts` (`enableVersioning`)
- Controller decorators: `@Controller({ path, version: 'N' })` per route
- Deprecation middleware: `apps/api/src/common/middleware/deprecation-headers.middleware.ts`
- OpenAPI annotations: `deprecated: true` flag in Zod schema metadata (AgDR-0075)
- Runbook: `docs/runbooks/api-versioning.md` (release v2 procedure, deprecation announcement template, sunset checklist, customer migration support)

External sources:

- [NestJS — Versioning (canonical, URI default)](https://docs.nestjs.com/techniques/versioning)
- [Microsoft Graph — Versioning and support (24-month verbatim)](https://learn.microsoft.com/en-us/graph/versioning-and-support)
- [Google AIP-185 — Versioning ("must not expose minor or patch version numbers")](https://google.aip.dev/185)
- [Discord — API reference (versioning)](https://docs.discord.com/developers/reference)
- [Atlassian Jira — Deprecation guide](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/)
- [Vercel — REST API reference (per-endpoint URI versioning)](https://vercel.com/docs/rest-api/reference)
- [Supabase — REST API (`/rest/v1/`)](https://supabase.com/docs/guides/api)
- [Cal.com NestJS API v2 (verified production B2B SaaS adopter)](https://github.com/calcom/cal.com/tree/main/apps/api/v2)
- [Cal.com API v2 docs (URI pattern evidence)](https://cal.com/docs/api-reference/v2/introduction)
- [Stripe — API versioning (date-header reference; trip-wire pattern)](https://docs.stripe.com/api/versioning)
- [Stripe blog — APIs as infrastructure: future-proofing with versioning (transformation-layer model)](https://stripe.com/blog/api-versioning)
- [GitHub — REST API versions (date-header + 24-month + RFC 9745+8594)](https://docs.github.com/en/rest/overview/api-versions)
- [Twilio — URI date-segment (`/2010-04-01/`)](https://www.twilio.com/docs/usage/api/upgrade-from-2008-to-2010-api)
- [Shopify — API versioning (URI date-prefix, 12-month minimum support)](https://shopify.dev/docs/api/usage/versioning)
- [IETF RFC 8594 — Sunset HTTP header (Informational)](https://datatracker.ietf.org/doc/html/rfc8594)
- [IETF RFC 9745 — Deprecation HTTP header (Standards Track March 2025)](https://datatracker.ietf.org/doc/draft-ietf-httpapi-deprecation-header/)
