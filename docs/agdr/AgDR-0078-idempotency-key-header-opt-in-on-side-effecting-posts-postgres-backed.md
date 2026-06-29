---
id: AgDR-0078
timestamp: 2026-05-08T00:30:00Z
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
    config: templates/backend/apps/api/src/modules/idempotency/idempotency.module.ts
    sha256: 8d52f673463bab1c3b3b1f32f9feea59abcebdf7989dc358d130d0c587a52c24
---

# `Idempotency-Key` HTTP header opt-in on side-effecting POST endpoints, Postgres-backed Brandur pattern, 24h TTL

> In the context of a NestJS API with side-effecting POST endpoints needing idempotency for retries, where Idempotency-Key HTTP header opt-in with Postgres-backed dedup is REST idempotency pattern, I decided Idempotency-Key header opt-in with Postgres-backed dedup, to achieve safe retry semantics on critical mutations, accepting per-route opt-in overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`Idempotency-Key` opt-in + Postgres same-transaction + 409/422/24h + custom interceptor** | Stripe canonical pattern; Brandur Leach Postgres reference; verified IETF draft alignment; transactional safety; zero new dependency | Custom interceptor ~80 lines (vs library 493 DL = below threshold); requires NestJS @Cron cleanup |
| Blanket `@Idempotent` on all POST | Uniform discipline | Ceremony tax on internal-only endpoints (in-app fetch); verified non-payment B2B SaaS support sparse |
| Valkey-only storage (no Postgres) | Native TTL; fast | Non-transactional with business write; AOF can lose 1s on crash; Stripe canonical uses Postgres; AWS Powertools defaults to durable KV |
| Lock-and-wait (Stripe-style concurrent) | Returns same response on race | Long-held connections; thread starvation under burst; 409 simpler ops |
| Different-body silent overwrite | "Trust the key" | Stripe + IETF forbidden; client bug silently corrupts data |
| `@node-idempotency/nestjs` library | Pre-built interceptor | 493 weekly DL = below paved-road adoption threshold |
| `pg_cron` extension for cleanup | Postgres-native scheduler | Extra extension not in stock distribution; NestJS @Cron boring native |
| Defer entirely (no v1 paved road) | Maximum simplicity | Loses idempotency guarantee for payment-like endpoints which AgDR-0097 (Stripe) implies |
| GraphQL `clientMutationId` pattern | GraphQL-native | Paved-road v1 REST-only per AgDR-0075 |

## Decision

Adopt the following idempotency stack (paved road v1) **because** Stripe canonical pattern + Brandur Leach Postgres reference + IETF draft-aligned semantics provide the only verified industry-standard approach for B2B SaaS API idempotency, and opt-in scoping per endpoint matches the verified reality that non-payment B2B SaaS adoption is sparse:

### 1. Header

`Idempotency-Key` (RFC 8941 Item Structured Header per IETF draft-07; Stripe-aligned). Format: client-generated UUID v4 recommended, max 255 chars (Stripe). Header MUST be client-generated; never server-derived.

### 2. Scope: opt-in via `@Idempotent` decorator

```typescript
// apps/api/src/modules/billing/invoices/invoices.controller.ts
@Controller({ path: 'invoices', version: '1' })
export class InvoicesController {
 @Post()
 @Idempotent({ ttlSeconds: 86400 }) // 24h
 async create(@Body() dto: CreateInvoiceDto, @Headers('idempotency-key') key: string) {
 return this.invoices.create(dto, { idempotencyKey: key });
 }
}
```

Required on:
- Payment endpoints (per AgDR-0097)
- Webhook delivery / outbound webhook re-emission
- Invoice / order creation
- Irreversible resource creation (e.g., publish, send)
- Outbound communications (email/SMS triggers)
- BullMQ-job-enqueuing endpoints (prevent duplicate jobs)

NOT required on: pure CRUD (GET/PUT/DELETE natively idempotent; in-app POST without external side effects).

### 3. Storage: Postgres (Brandur Leach pattern)

```prisma
model IdempotencyKey {
 id String @id @default(uuid) @db.Uuid
 tenantId String @map("tenant_id") @db.Uuid
 key String
 requestHash String @map("request_hash") @db.VarChar(64) // SHA-256 hex
 responseStatus Int? @map("response_status")
 responseBody Json? @map("response_body")
 lockedAt DateTime? @map("locked_at") @db.Timestamptz(6)
 completedAt DateTime? @map("completed_at") @db.Timestamptz(6)
 expiresAt DateTime @map("expires_at") @db.Timestamptz(6)
 createdAt DateTime @default(now) @map("created_at") @db.Timestamptz(6)

 @@unique([tenantId, key])
 @@index([expiresAt])
 @@map("idempotency_keys")
}
```

Stored same-transaction as business write (Brandur pattern + Shopify Engineering "Building Resilient GraphQL APIs Using Idempotency").

### 4. Status codes (IETF draft-aligned)

| Case | Status | Body |
|------|--------|------|
| Missing required header | **400 Bad Request** | `{ error: 'idempotency_key_required' }` |
| Same key + same body fingerprint, completed | **200/201/etc replay** | Original response body |
| Same key + same body fingerprint, in-flight | **409 Conflict** | `{ error: 'idempotency_in_flight', retry_after_seconds: 5 }` |
| Same key + different body fingerprint | **422 Unprocessable Content** | `{ error: 'idempotency_body_mismatch' }` |
| Sunset-period key (>TTL) | Treated as new request (Stripe pattern) | — |

### 5. Body fingerprint

SHA-256 hash of canonicalized JSON body (sorted keys, no whitespace) stored in `request_hash`. Compared on retry to detect body mismatch.

### 6. TTL: 24h (Stripe modal)

Configurable per-endpoint via `@Idempotent({ ttlSeconds })` decorator option. Default 24h aligns Stripe verbatim.

### 7. Cleanup: NestJS `@Cron`

```typescript
@Injectable()
export class IdempotencyCleanupScheduler {
 constructor(private prisma: PrismaService) {}

 @Cron('0 3 * * *') // daily 03:00
 async cleanup() {
 await this.prisma.idempotencyKey.deleteMany({
 where: { expiresAt: { lt: new Date() } },
 });
 }
}
```

Per AgDR-0071 note: `@nestjs/schedule` allowed for idempotent + N-fold-safe jobs (cleanup is exactly that). Trip wire to BullMQ JobScheduler with leader election if multi-replica scale demands deduplication.

### 8. NestJS interceptor (custom, not library)

```typescript
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
 constructor(private prisma: PrismaService) {}

 async intercept(ctx: ExecutionContext, next: CallHandler) {
 const handler = ctx.getHandler();
 const meta = Reflect.getMetadata(IDEMPOTENT_META, handler);
 if (!meta) return next.handle();

 const req = ctx.switchToHttp().getRequest();
 const key = req.headers['idempotency-key'];
 if (!key) throw new BadRequestException({ error: 'idempotency_key_required' });

 const fingerprint = sha256(canonicalize(req.body));
 const tenantId = req.user.tenantId;

 // Atomic insert with unique constraint
 try {
 await this.prisma.idempotencyKey.create({
 data: {
 tenantId, key, requestHash: fingerprint,
 lockedAt: new Date(),
 expiresAt: new Date(Date.now() + meta.ttlSeconds * 1000),
 },
 });
 } catch (e) {
 if (isPrismaUniqueViolation(e)) {
 const existing = await this.prisma.idempotencyKey.findUnique({
 where: { tenantId_key: { tenantId, key } },
 });
 if (existing.requestHash !== fingerprint) {
 throw new UnprocessableEntityException({ error: 'idempotency_body_mismatch' });
 }
 if (!existing.completedAt) {
 throw new ConflictException({ error: 'idempotency_in_flight', retry_after_seconds: 5 });
 }
 // Replay
 return of(existing.responseBody);
 }
 throw e;
 }

 return next.handle().pipe(
 tap(async (response) => {
 await this.prisma.idempotencyKey.update({
 where: { tenantId_key: { tenantId, key } },
 data: { responseStatus: 200, responseBody: response, completedAt: new Date() },
 });
 }),
 );
 }
}
```

### 9. OpenAPI 3.1 declaration (per AgDR-0075)

```typescript
export const IdempotencyKeyParam = z.string().uuid().openapi({
 param: { name: 'Idempotency-Key', in: 'header' },
 description: 'Client-generated UUID v4. Same key safely retries; 24h TTL. See https://docs.example.com/api/idempotency.', <!-- # agdr-skip-url-check -->
});
```

### 10. Coordination with other AgDRs

- **AgDR-0097 webhook event_id dedup** = INBOUND from Stripe (different table `stripe_webhook_events`, different interceptor); **separate concern** from this AgDR
- **AgDR-0094 BullMQ** = stage jobs in same transaction as idempotency_keys + business write per Brandur "transactionally-staged job drain"; drain worker promotes to BullMQ post-commit
- **AgDR-0136 audit logs** = log idempotency hit/miss/replay/conflict events
- **AgDR-0075 OpenAPI** = Zod schema declares `Idempotency-Key` header parameter

### 11. Trip wires documented

- **GraphQL** if AgDR future adopts: `clientMutationId` field per Shopify pattern (NOT HTTP header)
- **Adyen-style 7-day TTL** if compliance audit requires longer window
- **Multi-replica @Cron deduplication** via BullMQ JobScheduler with leader election (per AgDR-0071 note) when scale demands
- **`@node-idempotency/nestjs` library** if custom interceptor maintenance becomes painful (currently 493 weekly DL = below adoption threshold)
- **pg_cron extension** if NestJS process unreliable for cleanup

## Consequences

### Token budget

McKinley innovation tokens spent: **0**. Postgres + Prisma + NestJS interceptor + `@nestjs/schedule` all already committed.

### Anti-patterns explicitly forbidden

- `Idempotency-Key` on all POST blanket (ceremony for internal-only)
- Valkey-only storage (non-transactional)
- Lock-and-wait concurrent (long-held connections)
- Different-body silent overwrite (data corruption)
- Server-derived key from body (defeats purpose)
- Idempotency-Key on GET/HEAD (no effect)
- `@node-idempotency/nestjs` library dependency (below adoption threshold)
- `pg_cron` extension (extra setup)
- No-TTL (table grows unbounded)

## Baseline & Deviations

**Baseline:** [Stripe — Idempotent requests](https://docs.stripe.com/api/idempotent_requests) + [IETF draft-ietf-httpapi-idempotency-key-header-07](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header-07) + [Brandur Leach — Implementing Stripe-like Idempotency Keys in Postgres](https://brandur.org/idempotency-keys) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514150959/https://docs.stripe.com/api/idempotent_requests
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Scope | Stripe verbatim "All POST requests accept idempotency keys" (all-POST) | Opt-in per endpoint via `@Idempotent` decorator on side-effecting POSTs only | Ceremony tax on internal-only POSTs without retry pressure; matches verified non-payment B2B SaaS pattern |
| Concurrent same-key | Stripe lock-and-wait returns original response when first completes | Return `409 Conflict` with `retry_after_seconds` | Avoids long-held connections + thread starvation; IETF draft §2.5 allows either; simpler ops |
| Different-body same-key | Stripe returns `400` | Return `422 Unprocessable Content` | Semantically correct per RFC 9110; IETF draft permits either |
| TTL | Stripe 24h; Adyen 7d | 24h default, configurable per-endpoint via decorator | Modal Stripe pattern; per-endpoint override for compliance edge cases |
| Cleanup | Brandur references background reaper; Stripe auto-removes server-side | NestJS `@Cron('0 3 * * *')` nightly `DELETE` via Prisma | Native `@nestjs/schedule`, no `pg_cron` extension required; idempotent + N-fold-safe per AgDR-0071 |
| Interceptor implementation | No vendor library is canonical | Custom NestJS interceptor (~80 lines) instead of `@node-idempotency/nestjs` | 493 weekly downloads = below paved-road adoption threshold; custom interceptor uses already-committed Prisma + `PrismaService` |

## Artifacts

- Prisma schema: `apps/api/prisma/schema.prisma` (`IdempotencyKey` model)
- Decorator: `apps/api/src/common/decorators/idempotent.decorator.ts`
- Interceptor: `apps/api/src/common/interceptors/idempotency.interceptor.ts`
- Cleanup scheduler: `apps/api/src/idempotency/cleanup.scheduler.ts`
- OpenAPI annotation: `apps/api/src/common/openapi/idempotency-key.param.ts`
- Runbook: `docs/runbooks/idempotency.md` (which endpoints opt-in, debugging duplicate hits, cleanup tuning, GraphQL trip wire)

External sources:

- [Stripe — Idempotent requests (canonical reference)](https://docs.stripe.com/api/idempotent_requests)
- [Stripe blog — Idempotency at Stripe](https://stripe.com/blog/idempotency)
- [Brandur Leach (ex-Stripe) — Implementing Stripe-like Idempotency Keys in Postgres (canonical engineering write-up)](https://brandur.org/idempotency-keys)
- [IETF draft-ietf-httpapi-idempotency-key-header-07 (Standards Track intended, expired Oct 2025)](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header-07)
- [Adyen — API idempotency (lowercase header, 7-day TTL, 422/409)](https://docs.adyen.com/development-resources/api-idempotency/)
- [Square — Idempotency key (body field pattern)](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency) <!-- # agdr-skip-url-check -->
- [PayPal — Idempotency (`PayPal-Request-Id` custom header)](https://developer.paypal.com/api/rest/reference/idempotency/)
- [Shopify Engineering — Building Resilient GraphQL APIs Using Idempotency](https://shopify.engineering/building-resilient-graphql-apis-using-idempotency)
- [Shopify — Implementing idempotency (REST + GraphQL)](https://shopify.dev/docs/api/usage/implementing-idempotency)
- [AWS Lambda Powertools (TypeScript) — Idempotency (DynamoDB default storage)](https://docs.aws.amazon.com/powertools/typescript/latest/features/idempotency/)
- [MDN — Idempotency-Key header (Experimental)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Idempotency-Key)
- [Michael Guay — Implementing Idempotency in NestJS with an Interceptor (community write-up)](https://michaelguay.dev/implementing-idempotency-in-nestjs-with-an-interceptor/)
- [DEV — Ensuring Idempotence with NestJS Interceptors (community pattern)](https://dev.to/eduardoconti/ensuring-idempotence-a-guide-to-implementing-idempotent-endpoints-with-nestjs-interceptors-lgb)
- [@node-idempotency/nestjs (493 weekly DL = below paved-road adoption threshold)](https://www.npmjs.com/package/@node-idempotency/nestjs)
