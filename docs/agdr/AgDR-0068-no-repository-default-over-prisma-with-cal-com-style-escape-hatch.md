---
id: AgDR-0068
timestamp: 2026-05-07T23:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: false
cost_model: free-self-host
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/no-repository-default-over-prisma-with-cal-com-style-escape-hatch.md
---

# No-repository default over Prisma + Cal.com-style thin query-helper escape hatch + Prisma extensions for cross-cutting concerns

> In the context of a NestJS + Prisma paved-road needing a data-access layering decision, I decided to default no-Repository over Prisma with a Cal.com-style thin query-helper escape, to achieve direct Prisma usage with optional escape for complex queries, accepting discipline to avoid over-abstraction.

## Honest evidence disclosure

This decision rests on:
- **N=1 verified production B2B SaaS NestJS+Prisma adopter** (Cal.com) — direct adopter signal at our profile is limited
- **Strong corroborating framework/library guidance** (Prisma maintainer position + Prisma official NestJS guide + Prisma Client Extensions docs + NestJS official samples) all converge on no-repository default + extensions for cross-cutting
- **Full Fowler PoEAA Repository signal comes from DDD reference projects that do NOT use Prisma** (Sairyss/brocoders use TypeORM/Mongoose) — relevance to Prisma context specifically = effectively zero
- **Single verified Prisma → Drizzle migration story** confirms repository pattern helped (~25% LOC reduction) BUT TypeScript + clean separation mattered equally — not strong enough signal alone

The decision is defensible by triangulation (framework guidance + Cal.com production proof + DDD-references-without-Prisma indirect evidence) but readers should know the direct B2B SaaS NestJS+Prisma adopter sample = N=1.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **No-repository default + Cal.com-style escape hatch + Prisma extensions** | Matches Prisma maintainer position; matches Prisma official NestJS guide; matches NestJS official samples; matches Cal.com production (N=1 but verified); zero ceremony for cross-cutting via extensions | Adopter signal = N=1 (honestly disclosed); migration-insurance argument deferred to trip wire |
| Full Fowler PoEAA Repository (interface + adapter + entity + mapper) v1 | DDD-aligned; clean separation; testability via interface mocking | Zero verified B2B SaaS NestJS+Prisma adopter; Sairyss/brocoders use TypeORM not Prisma; ceremony for thin domain logic; contradicts AgDR-0067 Service Layer Fowler |
| DAO renaming as default (`*.repository.ts` everywhere) | Matches Cal.com naming verbatim | Indirection without value when no query collocation justifies it; Prisma maintainer position discourages |
| Direct PrismaService injection only (no escape hatch) | Maximum simplicity | Loses Cal.com's documented value (read/write split + named query collocation); rigid |
| Prisma middleware (legacy) for cross-cutting | Older familiar API | Superseded by Prisma Client Extensions per official docs |
| Abstract interface per repository (`IUsersRepository`) | Theoretical swap-ability | TypeScript structural typing; ceremony for marginal value; trip wire only if 2+ implementations |

## Decision

Adopt the following data access policy (paved road v1) **because** the framework/library guidance (Prisma maintainer + Prisma official NestJS guide + Prisma Extensions docs + NestJS official samples) converges on no-repository default + extensions for cross-cutting AND the single verified B2B SaaS NestJS+Prisma production adopter (Cal.com) confirms thin query-helper escape hatch is the boring choice when query collocation justifies it AND DDD-reference adopter signal for full Fowler Repository pattern in Prisma context specifically is effectively zero:

### 1. Default: direct PrismaService injection in services

```typescript
@Injectable()
export class UsersService {
 constructor(private readonly prisma: PrismaService) {}

 async findActive(tenantId: string): Promise<User[]> {
 return this.prisma.user.findMany({
 where: { tenantId, deletedAt: null },
 include: { profile: true },
 });
 }
}
```

Service Layer pattern preserved per AgDR-0067: controllers do NOT inject PrismaService; services own transactional boundaries via `prisma.$transaction`; services hold business logic.

### 2. Cross-cutting concerns: Prisma Client Extensions

Mandatory mechanism for:
- **Multi-tenant RLS** (per AgDR-0135) via `nestjs-cls` AsyncLocalStorage + per-request extended PrismaClient injecting `tenantId` automatically into `where` clauses
- **Audit log** (per AgDR-0136) via `query` extension intercepting all writes
- **Soft delete** via `prisma-extension-soft-delete` (community OSS, recursive into nested relations)
- **Computed fields** via `result` extension
- **Access control** removing methods (e.g., `delete`) per user role

NOT in repository methods (would duplicate + drift + lose Prisma type-safety).

### 3. Escape hatch: Cal.com-style thin query-helper class

Authorized per-feature when ANY of:
- **>3 services share non-trivial query logic** (collocation justifies)
- **Read/write Prisma client split needed** (`PrismaReadService` + `PrismaWriteService` injected) — read replicas / scale-out
- **Named queries become methods** (`findManagedUsersByOAuthClientId`, `getActiveUsersInOrganization` — query name = business vocabulary)

Pattern (Cal.com-style, **NOT Fowler PoEAA**):

```typescript
@Injectable()
export class UsersRepository { // or UsersQueries.ts — naming flexible
 constructor(
 private readonly dbRead: PrismaReadService,
 private readonly dbWrite: PrismaWriteService,
 ) {}

 async findById(id: string) {
 return this.dbRead.user.findUnique({ where: { id } }); // returns Prisma type, NO domain mapping
 }

 async findManagedUsersByOAuthClientId(clientId: string) { /*... */ }
}
```

Documented as **thin DAO / query-collocation class**, NOT Fowler Repository. NO interface required. NO domain mapper. Returns Prisma types directly. Cross-cutting concerns still via extensions, NOT in this class.

### 4. Anti-patterns explicitly forbidden

- **Full Fowler PoEAA Repository** (interface + adapter + persistence entity + mapper + domain entity) v1 — trip wire only
- **DAO renaming without value** (`UsersRepository.findById` returning Prisma types as the ONLY indirection without query collocation justifying it) — prefer direct PrismaService
- **Hiding `include`/`select`** behind fixed-shape methods — breaks Prisma type-safety value prop (`Prisma.UserGetPayload<...>` inference lost)
- **Cross-cutting concerns in repository methods** (RLS / audit / soft-delete / tenant scope must go via Prisma extensions)
- **Service Layer bypass** (controllers must NOT inject PrismaService directly; AgDR-0067 ESLint enforced)
- **Repository for ORM swap insurance** without domain entities + mappers (insurance doesn't actually hold)
- **Per-method abstract interfaces** (`IUsersRepository`) without 2+ implementations — TypeScript structural typing + ceremony cost
- **Prisma middleware (legacy)** — superseded by Client Extensions per Prisma official docs

### 5. Trip wires to full Fowler PoEAA Repository

Per-bounded-context decision (NOT global), revisit when:
- Team grows past **~20 devs** AND query duplication becomes a real maintenance cost
- Bounded context has **rich domain entities** genuinely distinct from Prisma rows (billing aggregates with invariants spanning multiple rows, subscription state machines, complex inventory)
- **Credible plan to swap ORM** appears (e.g., evaluating Drizzle for performance critical path)
- **Integration-test pain exceeds mock pain** (testcontainers becomes too slow for inner-loop dev cycles)

When trip wire fires: write per-bounded-context AgDR adopting full Fowler PoEAA in that context only. Other contexts stay on no-repository default.

### 6. Relation to AgDR-0084

AgDR-0084 (Prisma as the ORM) references this AgDR for the no-repository default: the ORM swap insurance argument does not hold for thin wrappers (returns Prisma types = caller still coupled); only full Fowler PoEAA delivers it (with domain entities + mappers); full Fowler is trip-wire per-bounded-context, not paved-road default.

## Consequences

### Multi-tenant RLS via Prisma extension + nestjs-cls

```typescript
// apps/api/src/prisma/tenant-scope.extension.ts
import { ClsService } from 'nestjs-cls';
import { Prisma } from '@prisma/client';

export const tenantScopeExtension = (cls: ClsService) =>
 Prisma.defineExtension((client) =>
 client.$extends({
 query: {
 $allModels: {
 async $allOperations({ args, query }) {
 const tenantId = cls.get('tenantId');
 if (tenantId && args.where) {
 args.where = {...args.where, tenantId };
 }
 return query(args);
 },
 },
 },
 }),
 );
```

### Soft delete via community extension

```typescript
// apps/api/src/prisma/prisma.module.ts
import { createSoftDeleteExtension } from 'prisma-extension-soft-delete';

const prisma = new PrismaClient.$extends(
 createSoftDeleteExtension({ models: { User: true, Booking: true } }),
);
```

### Token budget

McKinley innovation tokens spent: **0**. NestJS DI + Prisma + Prisma Client Extensions + Service Layer Fowler all already committed.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Internal paved-road data-access policy with no canonical vendor or industry-standard baseline. Prisma maintainers explicitly position the repository pattern as a "permission, not a recommendation" (Discussions #10584, #25166), and the Fowler PoEAA Repository definition (martinfowler.com/eaaCatalog/repository.html) is a generic OOP pattern, not a Prisma-specific configuration to align with. This AgDR codifies a per-context decision shape (no-repo default + Cal.com-style escape-hatch triggers + trip-wires to full Fowler) which is itself the local baseline; no upstream Prisma/NestJS doc prescribes a single canonical layering choice. Referenced sources (Cal.com production code, Prisma official NestJS guide, Prisma Client Extensions docs) inform the decision but do not constitute an alignable baseline configuration.

## Artifacts

- Prisma extensions: `apps/api/src/prisma/*.extension.ts`
- Per-feature `*.repository.ts` (escape hatch, optional, justified): `apps/api/src/modules/<feature>/<feature>.repository.ts`
- ESLint rule (per AgDR-0067): forbid `PrismaService` import in `*.controller.ts`
- Runbook: `docs/runbooks/data-access.md` (when to introduce repository, extension authoring, integration testing with testcontainers)

External sources:

- [Martin Fowler — Repository (PoEAA)](https://martinfowler.com/eaaCatalog/repository.html)
- [Martin Fowler — Service Layer (PoEAA)](https://martinfowler.com/eaaCatalog/serviceLayer.html)
- [Prisma — Custom models (class wrap vs extensions tradeoff)](https://www.prisma.io/docs/orm/prisma-client/queries/custom-models)
- [Prisma — Client Extensions (canonical mechanism for cross-cutting)](https://www.prisma.io/docs/orm/prisma-client/client-extensions)
- [Prisma — Type safety (`Prisma.UserGetPayload<...>` inference)](https://www.prisma.io/docs/orm/prisma-client/type-safety)
- [Prisma — Unit testing (mocking strategies)](https://www.prisma.io/docs/orm/prisma-client/testing/unit-testing)
- [Prisma — NestJS official guide (direct PrismaService injection)](https://www.prisma.io/docs/guides/frameworks/nestjs)
- [Prisma maintainer Austin Crim — Discussion #10584](https://github.com/prisma/prisma/discussions/10584)
- [Prisma — Discussion #25166 (repository pattern not needed)](https://github.com/prisma/prisma/discussions/25166)
- [Cal.com `users.repository.ts` (verified thin query-helper, N=1 production B2B SaaS)](https://github.com/calcom/cal.com/blob/main/apps/api/v2/src/modules/users/users.repository.ts)
- [olivierwilkinson/prisma-extension-soft-delete (community canonical)](https://github.com/olivierwilkinson/prisma-extension-soft-delete)
- [DEV.to — NestJS + Prisma + nestjs-cls + Client Extensions multi-tenancy RLS](https://dev.to/moofoo/nestjspostgresprisma-multi-tenancy-using-nestjs-prisma-nestjs-cls-and-prisma-client-extensions-ok7)
- [Drizzle Discussion #3146 — Prisma → Drizzle migration story (single anecdote, repository helped ~25% LOC)](https://github.com/drizzle-team/drizzle-orm/discussions/3146)
- [Sairyss/domain-driven-hexagon (full Fowler Repository, TypeORM-based — DDD-reference signal NOT in Prisma context)](https://github.com/Sairyss/domain-driven-hexagon)
- [brocoders/nestjs-boilerplate (Hexagonal port+adapter+entity+mapper, TypeORM/Mongoose — NOT Prisma)](https://github.com/brocoders/nestjs-boilerplate/blob/main/docs/architecture.md)
- [Khalil Stemmler — Repository, DTO, Mapper (DDD context, Express not NestJS)](https://khalilstemmler.com/articles/typescript-domain-driven-design/repository-dto-mapper/)
