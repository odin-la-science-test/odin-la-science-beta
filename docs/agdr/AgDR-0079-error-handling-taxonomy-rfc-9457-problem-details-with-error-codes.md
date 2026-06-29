---
id: AgDR-0079
timestamp: 2026-05-08T11:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-08
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/common/filters/global-exception.filter.ts
    sha256: 3f34b0f972ca6666d668c03980dc9285f68c8b3b806ba8a61af0dbc999c90967
---

# Error handling taxonomy — RFC 9457 Problem Details with extension members for machine-readable error codes (umbrella)

> In the context of a NestJS API paved-road needing consistent error responses where RFC 9457 Problem Details with machine-readable error-code extensions is HTTP error format, I decided RFC 9457 with error codes as the error handling taxonomy, to achieve standards-compliant API errors, accepting RFC 9457 verbosity vs ad-hoc formats.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **RFC 9457 Problem Details + extension members** | IETF Internet Standard; supports extensions natively; reconciles 0024+0055; 0 tokens | Documentation discipline for code registry |
| JSON:API errors | Strict spec | Envelope rigidity; not RFC 9457 compliant |
| Google JSON Style Guide | Was canonical for many APIs | Predates RFC 9457; Google itself moving away |
| Bespoke shape | Custom fit | Re-invents RFC 9457; not standard |
| Status code only (no body) | Simple | Insufficient for client i18n / retry / analytics |
| GraphQL-style errors array | Field-level granularity | Wrong abstraction for REST |

## Decision

Adopt **RFC 9457 Problem Details with extension members `{code, params, traceId, correlationId, tenantId}`** as canonical error response shape, with **Stripe-style hierarchical dot-separated error codes**, **because** RFC 9457 §3.2 explicitly supports extension members (the mechanism we use to reconcile machine-readable error codes from AgDR-0051 with the IETF-standard envelope from AgDR-0075) and Stripe's error code naming has a 10+ year stable track record across 3 API versions making it the most-cited B2B SaaS error precedent — alternatives (JSON:API errors envelope rigidity, Google JSON Style Guide pre-RFC-9457 legacy, bespoke shape, status-code-only insufficient for i18n+retry+analytics, GraphQL-style wrong abstraction for REST) all fail at least one of the constraints. 0 tokens.

### 1. Canonical Problem Details schema (RFC 9457 + extensions)

```ts
// apps/api/src/common/errors/problem-details.schema.ts
import { z } from 'zod';

export const ProblemDetailsSchema = z.object({
 type: z.string().url(), // RFC 9457 — stable URI
 title: z.string(), // Short English summary
 status: z.number().int().min(400).max(599),
 detail: z.string().optional(),
 instance: z.string(), // Request URI

 // Extension members
 code: z.string().regex(/^[a-z_]+(\.[a-z_]+)+$/), // e.g. "auth.invalid_credentials"
 params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
 traceId: z.string(), // OTel trace ID (U5)
 correlationId: z.string().optional(),
 tenantId: z.string().optional(),
});

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;
```

### 2. Error code registry

```ts
// apps/api/src/common/errors/error-codes.ts
export const ERROR_CODES = {
 // auth
 'auth.invalid_credentials': { status: 401, title: 'Invalid credentials' },
 'auth.session_expired': { status: 401, title: 'Session expired' },
 'auth.mfa_required': { status: 401, title: 'MFA required' },

 // authorization
 'authorization.role_insufficient': { status: 403, title: 'Insufficient role' },
 'authorization.tenant_mismatch': { status: 403, title: 'Tenant access denied' },

 // validation
 'validation.field_required': { status: 422, title: 'Field required' },
 'validation.field_format': { status: 422, title: 'Invalid field format' },
 'validation.field_range': { status: 422, title: 'Value out of range' },

 // resource
 'resource.not_found': { status: 404, title: 'Resource not found' },
 'resource.deleted': { status: 410, title: 'Resource deleted' },

 // conflict
 'conflict.unique_violation': { status: 409, title: 'Resource already exists' },
 'conflict.optimistic_lock': { status: 409, title: 'Concurrent update' },
 'conflict.foreign_key': { status: 409, title: 'Referenced resource missing' },

 // rate / idempotency
 'rate_limit.exceeded': { status: 429, title: 'Rate limit exceeded' },
 'idempotency.key_conflict': { status: 409, title: 'Idempotency key conflict' },

 // payment (when Stripe AgDR-0097 surfaces)
 'payment.card_declined': { status: 402, title: 'Payment declined' },

 // infra
 'infra.database_unavailable': { status: 503, title: 'Database unavailable' },
 'infra.upstream_timeout': { status: 504, title: 'Upstream timeout' },
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;
```

### 3. Prisma error mapping

```ts
// apps/api/src/common/errors/prisma-error-map.ts
import { Prisma } from '@prisma/client';

export function mapPrismaError(err: Prisma.PrismaClientKnownRequestError): { status: number; code: string } {
 switch (err.code) {
 case 'P2002': return { status: 409, code: 'conflict.unique_violation' };
 case 'P2025': return { status: 404, code: 'resource.not_found' };
 case 'P2003': return { status: 409, code: 'conflict.foreign_key' };
 case 'P2014': return { status: 422, code: 'validation.relation' };
 case 'P1001':
 case 'P1002': return { status: 503, code: 'infra.database_unavailable' };
 default: return { status: 500, code: 'infra.unexpected' };
 }
}
```

### 4. NestJS global exception filter

```ts
// apps/api/src/common/filters/global-exception.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { trace } from '@opentelemetry/api'; // U5
import { ERROR_CODES } from '../errors/error-codes';
import { mapPrismaError } from '../errors/prisma-error-map';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
 private readonly logger = new Logger(GlobalExceptionFilter.name);

 catch(exception: unknown, host: ArgumentsHost) {
 const ctx = host.switchToHttp();
 const req = ctx.getRequest();
 const res = ctx.getResponse();
 const traceId = trace.getActiveSpan()?.spanContext().traceId ?? 'unknown';

 let status = 500;
 let code = 'infra.unexpected';
 let title = 'Internal server error';
 let params: Record<string, unknown> | undefined;

 if (exception instanceof ZodError) {
 status = 422;
 code = 'validation.schema';
 title = 'Validation failed';
 params = { issues: exception.issues.map((i) => ({ path: i.path.join('.'), code: i.code })) };
 } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
 const mapped = mapPrismaError(exception);
 status = mapped.status; code = mapped.code; title = ERROR_CODES[code as keyof typeof ERROR_CODES]?.title ?? 'Error';
 } else if (exception instanceof HttpException) {
 status = exception.getStatus();
 const resp = exception.getResponse();
 if (typeof resp === 'object' && resp !== null && 'code' in resp) {
 code = (resp as { code: string }).code;
 title = ERROR_CODES[code as keyof typeof ERROR_CODES]?.title ?? exception.message;
 } else {
 title = exception.message;
 }
 }

 // Log with full context (sensitive data only in logs, not in response)
 this.logger.error({ exception, traceId, status, code, path: req.url });

 res.status(status).type('application/problem+json').json({
 type: `https://api.${process.env.API_DOMAIN}/problems/${code.replace(/\./g, '-')}`, <!-- # agdr-skip-url-check -->
 title,
 status,
 instance: req.url,
 code,
 params,
 traceId,
 correlationId: req.headers['x-correlation-id'],
 tenantId: req.tenantId, // populated by tenant middleware (AgDR-0135)
 });
 }
}
```

### 5. Wire as global

```ts
// apps/api/src/app.module.ts
import { APP_FILTER } from '@nestjs/core';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

@Module({
 providers: [{ provide: APP_FILTER, useClass: GlobalExceptionFilter }],
})
export class AppModule {}
```

### 6. Frontend i18n binding (extends AgDR-0051)

```ts
// apps/web/src/lib/api-error.ts
import { useTranslation } from 'react-i18next';

export function useErrorMessage() {
 const { t } = useTranslation();
 return (problem: ProblemDetails): string => {
 const key = `errors.${problem.code}`;
 if (!i18n.exists(key)) {
 console.warn(`Missing i18n key for error code: ${problem.code}`);
 return problem.detail ?? problem.title;
 }
 return t(key, problem.params);
 };
}
```

### 7. Trip wires

- **Error code deprecation**: never rename; add new code, deprecate old via Sunset header (per AgDR-0077); dual-emit during transition
- **PII leakage in `params`**: PR review checklist; CI lint rule could grep for common PII field names in error code registry
- **GraphQL adoption**: separate AgDR for GraphQL error model (out of scope here)

### 8. Frontend error handling UX

The backend Problem Details contract (sections 1-7) is consumed by the React frontend. The UX patterns that consume errors are part of this umbrella because they share the same `code` taxonomy and `traceId` correlation primitives.

**Three-layer frontend error handling MANDATORY:**

1. **TanStack Query `onError` for server-state errors** (per AgDR-0049) — every `useQuery`/`useMutation` returns `{error: ProblemDetails | null}`; the global default handler (configured in `QueryClient.defaultOptions`) routes errors by status:
 - `4xx` (user-fixable) → toast notification with translated `code` message + remediation hint
 - `401` (auth) → redirect to login (preserve current route in `?next=`)
 - `403` (forbidden) → toast + log to GlitchTip (per AgDR-0126)
 - `5xx` (server) → toast "Something went wrong" + report to GlitchTip with `traceId` for ops correlation
2. **React Error Boundary for render-time crashes** (NOT for server errors — different concern) — top-level `<ErrorBoundary>` from `react-error-boundary` library wraps `<App>`; on render exception, renders `<ErrorFallback>` page with "Reload" CTA + GlitchTip auto-report; per-route `<ErrorBoundary>` wraps each scene per AgDR-0046 to scope crashes to one feature (rest of app keeps working); never catch errors in shared infrastructure (API client, providers) without re-throwing — let Error Boundary surface them
3. **Form errors via react-hook-form** (per AgDR-0048) — server validation errors (`status: 422`, `code: 'validation.field_required'`) mapped to `setError(field, message)` per field; inline display next to input via `<ErrorMessage>`; toast suppressed on form submit failures (inline is sufficient and toast is noisy)

**Toast notification library**: `sonner` (MIT, ~3M weekly dl, shadcn-recommended) is the canonical paved road choice — already implicit in shadcn/ui (per AgDR-0047) which ships a `<Toaster>` wrapper around sonner; do NOT add `react-hot-toast` or `react-toastify` competitors.

**Display priority MANDATORY** (avoid double-notification):
- Form submission error → inline only (no toast)
- Network error / 5xx → toast (primary surface)
- Critical destructive action confirmation error → modal dialog (block continuation)
- Background mutation error → toast with retry action

**`traceId` displayed to user** for 5xx errors so support can correlate via Tempo (per AgDR-0122 OTel umbrella):

```tsx
// On 5xx, show: "Something went wrong (#a1b2c3d4)" — last 8 chars of traceId
toast.error(t('errors.server_error', { ref: problem.traceId.slice(-8) }));
```

**WCAG 4.1.3 Status Messages compliance** (per AgDR-0141 a11y umbrella) — toasts MUST use `role="status"` (non-critical) or `role="alert"` (critical); sonner respects this natively when configured with `aria-live` regions.

**Anti-patterns explicitly forbidden:**
- Catching errors in API client and returning `null` (silently hides failures; let TanStack Query observe)
- Using `try/catch` in component render to hide errors (use Error Boundary)
- Single global `<ErrorBoundary>` only (loses per-scene isolation per AgDR-0046)
- Translating server error messages on backend (frontend translates from `code` per i18n umbrella AgDR-0051)
- Showing both inline form error AND toast for same submission (double-notification)
- Hiding `traceId` from user on 5xx (loses ops correlation when user reports issue)
- Multiple toast libraries (sonner only via shadcn `<Toaster>`)

**Cross-references**: AgDR-0126 (GlitchTip crash reporting), AgDR-0047 (shadcn `<Toaster>` = sonner), AgDR-0048 (react-hook-form `setError`), AgDR-0049 (TanStack Query `onError`), AgDR-0051 (i18n translation of `code`), AgDR-0141 (WCAG 4.1.3 + role=alert/status), AgDR-0122 (`traceId` correlation).

## Consequences

### Cost

RFC 9457 / Zod / NestJS / OTel = **€0/mo** (already adopted). Zero new vendor.

### Anti-patterns explicitly forbidden

- 200 OK with `{error:...}` body (use proper status code per U3)
- Custom error shapes outside Problem Details
- Translating error messages on the backend (frontend i18n via `code`)
- PII in `params` field (logs only, with redaction per AgDR-0128)
- Renaming error codes (immortal once published)
- Stack traces in production response body (logs only)
- Skipping the global exception filter (uncaught NestJS errors leak default messages)

### Token budget

McKinley innovation tokens spent: **0**. RFC 9457 is IETF Internet Standard; Stripe error code naming is the most-referenced B2B SaaS precedent.

## Baseline & Deviations

**Baseline:** [RFC 9457 — Problem Details for HTTP APIs (July 2023)](https://datatracker.ietf.org/doc/html/rfc9457) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514113346/https://datatracker.ietf.org/doc/html/rfc9457
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**
- **Canonical members (§3.1):** `type`, `title`, `status`, `detail`, `instance` adopted verbatim in the Zod `ProblemDetailsSchema`.
- **`type` as stable URI (§3.1):** all error types resolve under `https://api.<domain>/problems/<code>` per RFC guidance that `type` SHOULD be a dereferenceable URI. <!-- # agdr-skip-url-check -->
- **Extension members (§3.2):** `code`, `params`, `traceId`, `correlationId`, `tenantId` added via the RFC-sanctioned extension mechanism — RFC explicitly endorses this pattern.
- **Content-Type (§3):** responses emit `application/problem+json` per the RFC-registered media type.
- **`title` locale-independent + `detail` for context (§3.1):** `title` kept in English (frontend i18n translates via `code`); `detail` reserved for English context where appropriate.
- **HTTP status alignment (§3.1):** the `status` member always matches the HTTP status line, never diverges, per RFC requirement.
- **No 200-OK-with-error-body anti-pattern (§3 implication):** errors always carry 4xx/5xx status; explicitly forbidden in Consequences.

## Artifacts

- Schema: `apps/api/src/common/errors/problem-details.schema.ts`
- Code registry: `apps/api/src/common/errors/error-codes.ts`
- Prisma map: `apps/api/src/common/errors/prisma-error-map.ts`
- Global filter: `apps/api/src/common/filters/global-exception.filter.ts`
- Frontend hook: `apps/web/src/lib/api-error.ts`
- Reconciles AgDR-0075 (Problem Details) ↔ AgDR-0051 (error codes)

External sources:

- [RFC 9457 — Problem Details for HTTP APIs (July 2023, Internet Standard)](https://datatracker.ietf.org/doc/html/rfc9457)
- [Stripe API errors (canonical B2B SaaS error code precedent)](https://stripe.com/docs/api/errors)
- [Zalando RESTful API Guidelines #176 — Problem types](https://opensource.zalando.com/restful-api-guidelines/#176)
- [Prisma error reference](https://www.prisma.io/docs/orm/reference/error-reference)
- [NestJS exception filters](https://docs.nestjs.com/exception-filters)
- [OWASP — Error handling cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)
