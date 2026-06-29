---
title: 'Backend API (C4 level 3 — Component)'
description: 'How the OLS NestJS backend works end-to-end: the modular monolith, the controller → service → Prisma layering, validation + the OpenAPI contract, auth/authorization, and the cross-cutting common/ layer.'
last_updated: '2026-05-30'
audience: 'architect'
status: 'published'
agdr_refs:
  [
    'AgDR-0147',
    'AgDR-0064',
    'AgDR-0067',
    'AgDR-0068',
    'AgDR-0065',
    'AgDR-0075',
    'AgDR-0083',
    'AgDR-0084',
    'AgDR-0085',
    'AgDR-0066',
    'AgDR-0135',
    'AgDR-0136',
    'AgDR-0095',
    'AgDR-0078',
    'AgDR-0069',
    'AgDR-0072',
    'AgDR-0070',
    'AgDR-0080',
    'AgDR-LOCAL-0007',
  ]
---

# Backend API (C4 level 3 — Component)

A C4 **Component** view (per [AgDR-0147](../agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md)) of the backend "container" (the NestJS API from [containers.md](containers.md)). It is the single place that explains **how the backend works end-to-end** — read it before touching a feature module, the request pipeline, auth, or the data layer. The decisions that govern each piece are cited inline and indexed by file in [`../agdr/GOVERNANCE-INDEX.md`](../agdr/GOVERNANCE-INDEX.md).

## The picture

```mermaid
flowchart TB
  caddy["Caddy (TLS, reverse proxy)"]
  caddy --> main["main.ts<br/>(NestJS bootstrap, Express adapter)"]
  subgraph pipeline["Global request pipeline (app.module.ts)"]
    guard["APP_GUARD ThrottlerBehindProxyGuard"]
    interceptors["APP_INTERCEPTOR audit-log / presence / cache-control"]
    filter["APP_FILTER GlobalExceptionFilter"]
  end
  main --> pipeline
  subgraph feat["~48 feature modules — src/modules/&lt;mod&gt;/ (AgDR-0067)"]
    ctrl["controller<br/>(REST + zod DTO, @UseGuards JWT/policies)"]
    svc["service<br/>(business logic)"]
  end
  pipeline --> ctrl
  ctrl --> svc
  svc --> prisma["PrismaService (AgDR-0084)"]
  prisma --> pg[("PostgreSQL (AgDR-0083)")]
```

## A modular monolith of flat feature modules

The backend is a **modular monolith**: a single deployable NestJS app composed of **~48 flat feature modules** under `src/modules/<mod>/`, registered in `app.module.ts`. Per [AgDR-0067](../agdr/AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md), each feature module is a **flat trio** — `<mod>.module.ts` (the NestJS module), `<mod>.controller.ts` (REST endpoints), `<mod>.service.ts` (business logic) — plus a `dto/` folder. The module set **mirrors the frontend feature modules** (`collection`, `inventory`, `notebook`, `calendar`, …): the same domain decomposition on both sides of the orval contract.

## Controller → service → Prisma (no repository)

The layering is deliberately **two layers, not three**. Controllers are thin (HTTP + validation + auth); services hold the logic; and per [AgDR-0068](../agdr/AgDR-0068-no-repository-default-over-prisma-with-cal-com-style-escape-hatch.md) there is **no repository layer by default** — services inject `PrismaService` and query Prisma directly (the cal.com-style escape hatch: extract a repository only when a query is reused or genuinely complex). A representative service:

```ts
@Injectable()
export class CollectionService {
  constructor(private readonly prisma: PrismaService) {}
  findAllByOwner(ownerId: bigint, moduleId?: string) {
    return this.prisma.collection.findMany({ where: { ownerId, deletedAt: null /* … */ } });
  }
}
```

Soft-delete (`deletedAt: null` filters) and `bigint` ids are the house conventions visible across services.

## Validation + the API contract

DTOs are validated with **zod** ([AgDR-0065](../agdr/AgDR-0065-zod-as-validation-library.md)) — the controller's DTO schema is the single source of request shape. The API style is **REST, OpenAPI-from-zod-driven** ([AgDR-0075](../agdr/AgDR-0075-rest-openapi-zod-driven-as-api-style.md)): the NestJS OpenAPI document (`openapi-document.ts`) is exported and feeds the frontend's orval client generation ([AgDR-0080](../agdr/AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)). That generated client is the **contract boundary** — the frontend module system consumes it (see [module-system.md](module-system.md)); `pnpm contract:check` fails if the committed contract is stale.

## Auth & authorization

`src/auth/` is the security layer (Passport, [AgDR-0066](../agdr/AgDR-0066-passport-as-the-auth-library.md)):

- **Authentication** — JWT (`jwt.strategy.ts`, `jwt-auth.guard.ts`) plus OAuth, OIDC (`oidc.service.ts`), CAS (`cas.client.ts`) and **MFA** (`mfa.service.ts`). Guards are applied per-controller via `@UseGuards`, not globally.
- **Authorization** — [AgDR-0135](../agdr/AgDR-0135-casl-postgres-rls-as-authorization-stack.md) is **CASL + (tenant) Postgres RLS**, but its two halves apply differently to OLS. **CASL is the OLS authorization mechanism and is implemented**: `auth/casl/` ships an ability factory, a `policies.guard.ts`, and a `@CheckPolicies` decorator. **Tenant Postgres RLS is N/A for OLS by 0135's own consumer-applicability clause**: 0135 scopes the RLS layer to _multi-tenant_ deployments with a hard `tenant_id` boundary, and explicitly classifies OLS as the _single-tenant / owner-scoped_ case (records owned by `owner_id`, with intentional rich cross-user sharing). A flat `owner_id` RLS policy would **break** that sharing (see [collection sharing, LOCAL-0023](../agdr/local/AgDR-LOCAL-0023-collection-sharing-visibility-fork-domain.md)), so **CASL + owner-scoped `where` clauses are the isolation mechanism** and the absence of RLS migrations is correct, not a gap. Tenant-RLS becomes relevant only if OLS introduces a hard multi-org isolation boundary (0135's re-evaluation trigger).
- **Access tiering** — `deny-guest.guard.ts` / `requires-pro-tier.guard.ts` / `roles.guard.ts` enforce the student / professional / guest tiers ([AgDR-LOCAL-0007](../agdr/local/AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)), the backend half of the frontend `guestAccess` capability.

## The cross-cutting `common/` layer

`src/common/` holds what every module shares, much of it wired **globally** in `app.module.ts` so individual modules stay clean:

- **Global exception filter** — `GlobalExceptionFilter` (`APP_FILTER`) normalises errors to RFC-style responses.
- **Rate limiting** — `ThrottlerBehindProxyGuard` (`APP_GUARD`, proxy-aware) per [AgDR-0095](../agdr/AgDR-0095-nestjs-throttler-as-app-rate-limiting.md).
- **Interceptors** (`APP_INTERCEPTOR`) — `AuditLogInterceptor` (immutable, tamper-evident audit logs, [AgDR-0136](../agdr/AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)), `PresenceInterceptor`, `CacheControlInterceptor`.
- **Other** — `cache/`, `circuit-breaker/`, `minio/` (object storage), `erasure/` (GDPR data erasure), `audit/`, `validation/`. **Idempotency** for side-effecting POSTs is opt-in via an `Idempotency-Key` header ([AgDR-0078](../agdr/AgDR-0078-idempotency-key-header-opt-in-on-side-effecting-posts-postgres-backed.md), the `idempotency` module).

## Data layer

PostgreSQL ([AgDR-0083](../agdr/AgDR-0083-postgresql-as-the-canonical-database.md)) via **Prisma** ([AgDR-0084](../agdr/AgDR-0084-prisma-as-the-orm.md)). `src/prisma/prisma.service.ts` is the single `PrismaClient` wrapper injected by services. The schema lives in `apps/api/prisma/schema.prisma`; migrations follow the **expand/contract** strategy ([AgDR-0085](../agdr/AgDR-0085-schema-migration-strategy-expand-contract-with-prisma-migrate.md)) so deploys stay backward-compatible. The Prisma CLI runs via `pnpm --filter @ols/api exec prisma …`.

## Config, health, lifecycle

- **Config** — `nestjs-config` + zod env validation (`config/env.validation.ts`), OVH Secret Manager for secrets ([AgDR-0069](../agdr/AgDR-0069-configuration-management-nestjs-config-zod-with-ovh-secret-manager.md)).
- **Health** — nestjs-terminus with a live/ready split (`health/`, [AgDR-0072](../agdr/AgDR-0072-nestjs-terminus-as-health-check-stack-with-live-ready-split.md)).
- **Graceful shutdown** — NestJS lifecycle hooks + readiness flip ([AgDR-0070](../agdr/AgDR-0070-graceful-shutdown-with-nestjs-lifecycle-hooks-and-readiness-flip.md)).
- **Observability** — `nestjs-pino` structured logs + a Prometheus metrics endpoint (`metrics/`, `@willsoto/nestjs-prometheus`).

## See also

- [module-system.md](module-system.md) — the frontend that consumes this API over the orval contract
- [containers.md](containers.md) — the C4 level-2 container this sits inside
- [`../reference/`](../reference/) — the API reference + inter-module Published Language
