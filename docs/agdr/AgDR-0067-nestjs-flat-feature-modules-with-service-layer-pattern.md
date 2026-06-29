---
id: AgDR-0067
timestamp: 2026-05-07T22:30:00Z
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
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/.dependency-cruiser.cjs
    sha256: 378d084c5d58d1036cc1b9c47e78c56580b376be150bd2a137b46c6c9768bc68
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-nestjs-flat-feature-modules-with-service-layer-pattern.sh
---

# Backend layering — NestJS flat feature modules + Service Layer (Fowler PoEAA), no Clean/Hexagonal/Onion vocabulary

> In the context of a NestJS backend needing a layering pattern, where flat feature modules plus Service Layer pattern is NestJS layering, I decided NestJS flat feature modules + Service Layer as the backend layering pattern, to achieve framework-aligned organization with PoEAA discipline, accepting some duplication across small modules.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Flat NestJS modules + Service Layer (Fowler) + ESLint boundaries** | Verified Cal.com production B2B SaaS pattern (30 feature modules); NestJS CLI scaffold default; NestJS official samples (36 apps); zero new vocab; AI agent productivity (matches training data); ESLint enforces what vocab can't | Anemic by Fowler critique (acceptable trade-off for CRUD B2B SaaS without tactical DDD invariants) |
| Clean Architecture vocabulary (`domain/application/infrastructure/interfaces/`) | Concept lineage (Dependency Rule) | Zero verified production B2B SaaS adopter signal; vocab adds zero runtime enforcement vs ESLint; AI agent productivity penalty; self-contradicts AgDR-0067 §3 strategic-only DDD |
| Hexagonal vocabulary (ports/adapters folders) | brocoders 4.3k stars boilerplate adoption; clearer adapter swap story | No verified production B2B SaaS at Cal.com tier; trip wire for adapter-swap scenarios |
| Onion Architecture | Same dependency rule | Mark Seemann verified isomorphic to Clean/Hexagonal — pick none not multiple |
| Vertical Slice (Bogard) + `@nestjs/cqrs` | Per-feature isolation; CQRS asymmetry handling | `@nestjs/cqrs` <10% NestJS adoption proxy; Bogard MediatR-pattern less natural in NestJS; over-engineered v1 |
| Tactical DDD (Aggregates/VOs/Repositories/Domain Events) | Rich domain model, invariants enforced | AgDR-0067 §3 rejects; ceremony for CRUD B2B SaaS; deferred trip wire for invariant-heavy domains (billing reconciliation, inventory) |
| Deep `domain/application/infrastructure/interfaces/` folders | Maximum separation of concerns | Zero Cal.com adopter; learning curve for 5-15 dev team; ceremony |
| Anemic Active Record + service-less controllers | Simplest | Reinvents service layer poorly; no transactional boundary; mixes HTTP with business logic |

## Decision

Adopt the following backend layering (paved road v1) **because** the verified production B2B SaaS adopter (Cal.com 30-module NestJS API v2) ships flat feature modules with NO Clean/Hexagonal/Onion vocabulary AND NestJS framework's own conventions (CLI + 36 sample apps + module docs) match this AND ESLint module boundaries enforces cross-feature discipline more reliably than vocabulary AND AI agents pattern-match flat NestJS conventions in training data:

### 1. Folder structure per feature module

```
apps/api/src/modules/<bounded-context>/<feature>/
 <feature>.module.ts
 <feature>.controller.ts
 <feature>.service.ts
 dto/
 create-<feature>.dto.ts
 update-<feature>.dto.ts
 entities/
 <feature>.entity.ts (Prisma model re-export if needed; see AgDR-0068)
 *.spec.ts (Vitest unit tests per AgDR-0112)
```

Bounded contexts (per AgDR-0067 §3) name the **directory above feature modules**: `modules/billing/invoices/`, `modules/identity/users/`, `modules/scheduling/events/`. Bounded context = grouping, NOT a separate architectural layer.

### 2. Layer responsibilities (Service Layer pattern, Fowler PoEAA)

| Layer | Responsibility | Forbidden |
|-------|----------------|-----------|
| Controller | HTTP translation: parse request, validate via DTOs (Zod per AgDR-0065), call service, format response | Business logic, direct Prisma access, transactional boundaries |
| Service | Business logic, transactional boundaries (`prisma.$transaction`), domain rules, audit log emission (AgDR-0136), CASL ability checks (AgDR-0135) | HTTP concerns, response formatting |
| Prisma client | Data access | Business logic, transactional decisions (services own transactions) |

### 3. Module organization

- **One `<feature>.module.ts` per feature** declaring providers (services), controllers, imports (other modules whose providers it consumes), exports (providers consumed by other modules)
- **Top-level grouping by bounded context**: `modules/billing/`, `modules/identity/`, `modules/scheduling/` (per AgDR-0067 §3)
- **`forwardRef` allowed** per NestJS docs but cross-feature service imports require explicit `exports:` declaration in the providing module
- **`@Global` allowed for genuinely cross-cutting infra modules** only (PrismaModule, ConfigModule, AuditModule) — NEVER for feature modules per NestJS docs warning

### 4. ESLint module boundaries

Adopt `eslint-plugin-boundaries` (or NestJS-specific equivalent) with rules:
- Forbid `import` from `apps/api/src/modules/<X>/...` inside `apps/api/src/modules/<Y>/...` UNLESS the import path goes through module's public `index.ts` barrel (boundary-controlled re-export only)
- Forbid `import { PrismaService } from '@/prisma/...'` inside `*.controller.ts` (controllers must not touch Prisma directly)
- Forbid `*.service.ts` files in `apps/api/src/` outside `modules/<feature>/` (no orphan services)

### 5. Naming conventions (ubiquitous-language-lite, no Strategic DDD AgDR)

- **Forbidden suffixes**: `Manager`, `Helper`, `Util`, `Handler`, `Processor` in service/class names — they signal absent ubiquitous language and tend to accrete unrelated logic. ESLint rule via `unicorn/prevent-abbreviations` + custom `no-restricted-syntax` for these suffixes.
- **Required**: services/DTOs/entities use **business domain nouns** (`InvoicesService`, `BookingDto`, `MembershipEntity`) — not technical jargon.
- **Bounded contexts as directory grouping** (no Strategic DDD AgDR; per Cal.com production pattern verified — they use product-domain module names without explicit DDD vocabulary). Top-level group = business area (`modules/billing/`, `modules/identity/`, `modules/scheduling/`); feature module = unit of business capability (`modules/billing/invoices/`).
- **NO formal Strategic DDD ceremony**: no Bounded Context Canvas required, no Context Map artifact mandated, no per-context glossary file enforced. Strategic DDD trip wire (full Evans/Vernon strategic adoption) only when team grows past ~3 engineering teams or terms genuinely collide across product areas (e.g., "Order" means different things in Billing vs Fulfilment).

### 6. Anti-patterns explicitly forbidden

- Clean/Hexagonal/Onion folder vocabulary at paved-road v1 level
- Deep `domain/application/infrastructure/interfaces/` folders v1
- Tactical DDD ceremony (Aggregates/VOs/Domain Events as first-class) — see trip wires
- `@Global` overuse (NestJS docs warning)
- Barrel `index.ts` re-exporting modules/providers (NestJS circular dependency docs warning)
- Direct `PrismaService` import in controllers (Service Layer violation; ESLint enforce)
- Business logic in controllers (cyclomatic-complexity threshold via AgDR-0027 sonarjs catches indirectly)
- Cross-feature service imports without explicit module `exports:` declaration
- CQRS as default (`@nestjs/cqrs` <10% adoption; trip wire only)
- Vertical Slice + MediatR pattern (NestJS-unnatural; trip wire when complexity justifies)

### 7. Trip wires documented

(Renumbered: was §6 before §5 naming conventions section was added.)

- **CQRS (`@nestjs/cqrs`)** per-bounded-context when read/write asymmetry justifies (reporting/analytics denormalized read models)
- **Hexagonal-strict ports/adapters** when major secondary adapter swap planned (e.g., Prisma → other ORM; currently AgDR-0084 commits to Prisma)
- **Vertical Slice + pipeline behaviors** when feature modules grow >10 endpoints with cross-cutting repetition that NestJS interceptors/guards/pipes can't abstract
- **Tactical DDD (Aggregates/VOs/Domain Events)** when invariants span multiple Prisma rows in transaction-heavy domain (billing reconciliation, inventory, complex workflow state machines)
- **Deep `domain/application/infrastructure/interfaces/` folders** when team grows >15 devs AND a specific bounded context exhibits Clean Architecture pain points (testability via swappable adapters, etc.)

## Consequences

### Example feature module (`apps/api/src/modules/scheduling/events/events.module.ts`)

```typescript
import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { PrismaModule } from '../../../prisma/prisma.module';

@Module({
 imports: [PrismaModule],
 controllers: [EventsController],
 providers: [EventsService],
 exports: [EventsService], // explicit export for cross-feature consumption
})
export class EventsModule {}
```

### Example controller (HTTP translation only)

```typescript
@Controller('events')
export class EventsController {
 constructor(private readonly events: EventsService) {}

 @Post()
 @UseGuards(AuthGuard, AbilityGuard) // CASL per AgDR-0135
 async create(@Body() dto: CreateEventDto, @CurrentUser() user: User): Promise<EventDto> {
 const event = await this.events.create(user.id, dto);
 return EventDto.fromEntity(event);
 }
}
```

### Example service (business logic + transactional boundary)

```typescript
@Injectable()
export class EventsService {
 constructor(
 private readonly prisma: PrismaService,
 private readonly audit: AuditLogService, // AgDR-0136
 ) {}

 async create(userId: string, dto: CreateEventDto): Promise<Event> {
 return this.prisma.$transaction(async (tx) => {
 const event = await tx.event.create({ data: {...dto, ownerId: userId } });
 await this.audit.record({ kind: 'event.created', actorUserId: userId, payload: event }, tx);
 return event;
 });
 }
}
```

### ESLint config (excerpt)

```javascript
// eslint.config.ts (extension to AgDR-0025)
import boundaries from 'eslint-plugin-boundaries';

export default [
 //... other configs
 {
 plugins: { boundaries },
 settings: {
 'boundaries/elements': [
 { type: 'module', pattern: 'apps/api/src/modules/*/*' },
 { type: 'controller', pattern: '*.controller.ts' },
 { type: 'prisma', pattern: 'apps/api/src/prisma/**' },
 ],
 },
 rules: {
 'boundaries/element-types': ['error', {
 default: 'allow',
 rules: [
 { from: 'controller', disallow: ['prisma'], message: 'Controllers must not import PrismaService directly (Service Layer pattern AgDR-0067)' },
 ],
 }],
 },
 },
];
```

### Token budget

McKinley innovation tokens spent: **0**. NestJS flat modules + Service Layer Fowler PoEAA + ESLint already committed; zero new infrastructure, zero new vocabulary, zero new boundary token.

### DTO mapping pattern

The Service Layer pattern requires explicit separation between **three distinct type shapes** that MUST NOT be confused:

1. **Prisma model** — DB persistence shape, type generated by `prisma generate` (`Prisma.User`); contains all DB columns including sensitive fields (`passwordHash`, `mfaSecret`, `deletedAt`); never exposed beyond service-layer boundary
2. **Wire DTO** — JSON-over-HTTP API contract shape, defined as Zod schema (per [AgDR-0065](AgDR-0065-zod-as-validation-library.md)) and class for nestjs-zod OpenAPI generation (per [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)); explicitly excludes sensitive fields; renames DB columns to camelCase per [AgDR-0076](AgDR-0076-rest-api-conventions-zalando-guidelines-rfc-9110-9111-9112.md) Zalando; coerces BigInt → Number at API boundary
3. **Frontend type** — TypeScript type generated from OpenAPI spec via `openapi-typescript` (per AgDR-0075); the frontend NEVER imports Prisma types directly — that would couple frontend to DB schema

**Mapping convention MANDATORY: explicit per-field `toDto` mapper, NEVER spread/cast.**

```ts
// ✓ CORRECT — explicit mapping
function toUserDto(user: Prisma.User): UserDto {
 return {
 id: Number(user.id), // BigInt → Number
 email: user.email,
 name: user.name,
 createdAt: user.createdAt.toISOString(), // Date → string
 // passwordHash, mfaSecret, deletedAt deliberately excluded
 };
}

// ❌ WRONG — spread leaks sensitive fields + couples API to DB schema
return {...user };

// ❌ WRONG — cast bypasses type-checking + leaks fields
return user as UserDto;
```

**Where mapping lives**: in the **service layer** OR in a dedicated `<feature>/mappers/<entity>.mapper.ts` file when the mapping is complex enough to test independently. Controllers receive Prisma model from service, call `toDto` before returning. Repositories (when adopted per AgDR-0068 trip wire) return Prisma models — never DTOs.

**Anti-patterns explicitly forbidden:**
- `return {...prismaEntity }` from controller (leaks `passwordHash` / `deletedAt` / `mfaSecret` etc.)
- `as DtoType` casts (bypass type system; nothing prevents drift)
- Importing Prisma types in frontend (`apps/web/`)
- `class-transformer` `@Expose` decorator alternative (works but adds class-transformer to the dep graph; Zod + nestjs-zod already chosen per AgDR-0065+0075 — no second mapping mechanism)

**Cross-references**: AgDR-0065 (Zod), AgDR-0075 (nestjs-zod OpenAPI generation), AgDR-0068 (no-repository default), AgDR-0131 (ASVS V8 data protection — no leak), AgDR-0076 (Zalando camelCase JSON convention).

### DDD tactical patterns

The Service Layer pattern (Fowler PoEAA) intentionally avoids strict DDD vocabulary by default, but **DDD tactical patterns** become valuable when domain logic complexity warrants explicit modeling. Adopt the **Eric Evans (2003) + Vaughn Vernon (2013) tactical pattern catalogue** as canonical vocabulary when needed:

| Pattern | Use when |
|---|---|
| **Entity** | Object with identity beyond attributes (User, Order, Invoice — has stable `id`) |
| **Value Object** | Object defined entirely by attributes, immutable (Money, Address, EmailAddress, DateRange) |
| **Aggregate** | Cluster of entities + value objects with a single root that enforces invariants (Order aggregate root with OrderLines) |
| **Aggregate Root** | The single entry point for an aggregate; all changes flow through it |
| **Domain Event** | Something that happened in the domain that other parts care about (`OrderPaid`, `UserVerified`) |
| **Domain Service** | Stateless operation that doesn't naturally live on an entity (PaymentService, FraudCheckService) |
| **Repository** | Collection-like interface to retrieve aggregates by identity — REJECTED by default per AgDR-0068; use Prisma directly |
| **Application Service** | Use-case orchestration crossing aggregates — equivalent to NestJS service layer |
| **Bounded Context** | Explicit boundary inside which a model is consistent; modules per AgDR-0067 ARE bounded contexts |

**When to apply tactical DDD vocabulary:**

- Domain logic has invariants enforced across multiple fields → **Aggregate** with root method (`order.addLine(...)` not `orderLine.create({orderId,...})`)
- Object equality is value-based not identity-based (two `Money(100, EUR)` are equal) → **Value Object** with TypeScript `readonly` + `Object.freeze` (or library: `zod` schema for runtime validation)
- A side-effect cascade should be triggered by a domain change → **Domain Event** emitted by aggregate root, consumed by application service or BullMQ (per AgDR-0094)
- An operation doesn't fit an entity → **Domain Service** as a NestJS `@Injectable` stateless service

**When NOT to apply DDD tactical:**

- Simple CRUD without domain logic → no tactical patterns needed; Prisma + service layer is sufficient
- Pre-mature aggregate design before domain understanding stable → wait until invariants become explicit
- Importing DDD purely for vocabulary signaling (per Glyph 2024 boundary token reasoning)

**Anti-patterns explicitly forbidden:**
- Anemic domain model (entity with all-public properties + no behavior — Fowler-flagged anti-pattern)
- Repository pattern as default (per AgDR-0068 — Prisma is the repository)
- Aggregate root with too many dependencies (sign of over-aggregating; split bounded context)
- Domain Event with synchronous handler in same transaction (use BullMQ async per AgDR-0094)

**Industry references:** Eric Evans *Domain-Driven Design* (2003); Vaughn Vernon *Implementing Domain-Driven Design* (2013) + *DDD Distilled* (2016); the "DDD Reference" pamphlet (Evans, free).

Cross-references: AgDR-0065 (Zod for value objects runtime validation), AgDR-0094 (BullMQ for async domain event handlers), AgDR-0149 (Postgres `domain_events` table for analytics-track), AgDR-0068 (Repository pattern rejected by default), AgDR-0154 (Clean code principles).

### Module boundary fitness function — `dependency-cruiser`

The flat feature modules pattern (per this AgDR) requires that modules don't develop circular dependencies, that scenes (per [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md)) don't import each other, and that the layer separation (controller → service → mappers/value-objects) is upheld. `eslint-plugin-boundaries` (mentioned in the original Decision §3) provides some coverage but is limited to ESLint's per-file context — it does NOT detect transitive cycles or full architectural rule sets.

The canonical Tier-2 fitness function (per [AgDR-0156](AgDR-0156-architectural-fitness-functions-neal-ford.md) Architectural Fitness Functions umbrella) for TypeScript module boundaries is **`dependency-cruiser`** (sverweij/dependency-cruiser, MIT, ~2M weekly npm downloads, the canonical TypeScript dependency analysis tool since ~2017):

```bash
pnpm add -D dependency-cruiser
```

```js
//.dependency-cruiser.cjs (root)
module.exports = {
 forbidden: [
 {
 name: 'no-circular',
 severity: 'error',
 from: {},
 to: { circular: true },
 },
 {
 name: 'no-orphans',
 severity: 'warn',
 from: { orphan: true, pathNot: ['(^|/)\\.[^/]+\\.(js|cjs|mjs|ts|tsx)$', '\\.d\\.ts$', '(^|/)tsconfig\\.json$', '(^|/)\\..+'] },
 to: {},
 },
 {
 name: 'scenes-no-cross-import',
 severity: 'error',
 from: { path: '^apps/web/src/scenes/([^/]+)/' },
 to: { path: '^apps/web/src/scenes/(?!\\1/)([^/]+)/' },
 comment: 'Scenes are isolated per AgDR-0046; import shared utilities via apps/web/src/components/ or apps/web/src/lib/',
 },
 {
 name: 'no-deep-import-into-scenes',
 severity: 'error',
 from: { pathNot: '^apps/web/src/scenes/' },
 to: { path: '^apps/web/src/scenes/[^/]+/internal/' },
 comment: 'Scene internals (internal/) are private to the scene',
 },
 {
 name: 'controllers-do-not-call-other-modules-services-directly',
 severity: 'warn',
 from: { path: '^apps/api/src/modules/([^/]+)/.*\\.controller\\.ts$' },
 to: { path: '^apps/api/src/modules/(?!\\1/)([^/]+)/.*\\.service\\.ts$' },
 comment: 'Controllers should depend on their own module service; cross-module service calls indicate missing application service or shared lib',
 },
 ],
 options: {
 tsConfig: { fileName: 'tsconfig.json' },
 doNotFollow: { path: 'node_modules' },
 enhancedResolveOptions: {
 exportsFields: ['exports'],
 conditionNames: ['import', 'require', 'node', 'default'],
 },
 },
};
```

CI integration:

```yaml
#.forgejo/workflows/ci.yml
- name: Module boundaries (dependency-cruiser)
 run: pnpm dlx dependency-cruiser --validate -- apps
```

Local-runnable: `pnpm fitness:boundaries` mapped to `dependency-cruiser --validate -- apps` per AgDR-0156 §4.

**Why dependency-cruiser over `eslint-plugin-boundaries`**:

- `eslint-plugin-boundaries` operates per-file via ESLint AST — fast but limited to direct imports
- `dependency-cruiser` builds the full module dependency graph + resolves TypeScript paths + detects transitive cycles + supports glob+regex patterns matching architectural intent — catches what ESLint misses
- They are complementary: keep `eslint-plugin-boundaries` (per Decision §3 of this AgDR) for inline IDE feedback, add `dependency-cruiser` for CI-level holistic checks

**Anti-patterns explicitly forbidden:**
- Circular module dependencies (`no-circular` rule errors)
- Cross-scene imports (`scenes-no-cross-import` rule errors per AgDR-0046)
- Deep imports into scene internals (`no-deep-import-into-scenes`)
- Controller in module A calling service in module B directly (use shared application service, or events per Domain Event pattern above)

`tier: 2` fitness function per AgDR-0156 mapping table.

Cross-references: AgDR-0008 (TypeScript strict — type resolution), AgDR-0067 self (this layering), AgDR-0046 (scenes pattern boundary), AgDR-0156 (Architectural Fitness Functions umbrella).

## Baseline & Deviations

**Baseline:** [NestJS — Modules](https://docs.nestjs.com/modules) + [NestJS — First steps](https://docs.nestjs.com/first-steps) + [NestJS — CRUD generator (`nest g resource`)](https://docs.nestjs.com/recipes/crud-generator) + [Fowler — Service Layer (PoEAA 2002)](https://martinfowler.com/eaaCatalog/serviceLayer.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260405232256/https://docs.nestjs.com/modules
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Module layering vocabulary | NestJS docs are vocabulary-neutral; community boilerplates often introduce Clean / Hexagonal / Onion folder layers | Flat per-feature folders (`<feature>.module.ts`, `.controller.ts`, `.service.ts`, `dto/`, `entities/`) with bounded contexts as top-level grouping; no `domain/application/infrastructure/interfaces/` | Verified Cal.com production B2B SaaS 30-module pattern + 36 NestJS sample apps; vocab adds zero runtime enforcement vs ESLint; AI agent productivity (matches training data) |
| Cross-feature import discipline | NestJS DI enforces controller↔service via constructor injection; cross-feature imports are unconstrained | `eslint-plugin-boundaries` + `dependency-cruiser` rules forbidding direct PrismaService import in controllers, cross-feature service imports without explicit module `exports:` declaration, and circular module dependencies | NestJS alone does not enforce architectural boundaries at lint time; fitness function per AgDR-0156 |
| DTO mapping | NestJS docs commonly show spread/return of entities directly in toy examples | Mandatory explicit per-field `toDto` mapper; spread / `as` cast forbidden; mapping lives in service layer or dedicated `mappers/` file | Prevents sensitive-field leakage (`passwordHash`, `mfaSecret`, `deletedAt`); decouples API contract from DB schema; satisfies ASVS V8 + AgDR-0131 |
| Domain richness | Service Layer (Fowler PoEAA) is the baseline pattern; Fowler critiques it as "anemic" | Anemic Service Layer adopted by default; tactical DDD (Aggregates, VOs, Domain Events) reserved for invariant-heavy domains via trip wire | Acceptable trade-off for CRUD-heavy B2B SaaS without tactical-DDD invariants v1; trip wire path documented |
| Class naming | NestJS docs do not constrain suffixes | Forbidden suffixes `Manager`, `Helper`, `Util`, `Handler`, `Processor`; business-domain nouns required | These suffixes signal absent ubiquitous language and tend to accrete unrelated logic |

## Artifacts

- Feature modules: `apps/api/src/modules/<bounded-context>/<feature>/`
- ESLint boundaries config: `eslint.config.ts` extension
- Runbook: `docs/runbooks/backend-layering.md` (feature module creation checklist, layer responsibility matrix, anti-pattern triage, trip wire decision criteria)

External sources:

- [NestJS — First steps (controllers/services/modules)](https://docs.nestjs.com/first-steps)
- [NestJS — Modules](https://docs.nestjs.com/modules)
- [NestJS — CRUD generator (`nest g resource` scaffold)](https://docs.nestjs.com/recipes/crud-generator)
- [NestJS — Circular dependency / barrel files warning](https://docs.nestjs.com/fundamentals/circular-dependency)
- [NestJS — Custom providers (DI tokens)](https://docs.nestjs.com/fundamentals/custom-providers)
- [NestJS sample apps (36 apps, all flat)](https://github.com/nestjs/nest/tree/master/sample)
- [Cal.com NestJS API v2 modules tree (verified Cal.com production layering)](https://github.com/calcom/cal.com/tree/main/apps/api/v2/src/modules)
- [Cal.com users module (verified flat structure)](https://github.com/calcom/cal.com/tree/main/apps/api/v2/src/modules/users)
- [Fowler — Service Layer pattern (PoEAA 2002)](https://martinfowler.com/eaaCatalog/serviceLayer.html)
- [Fowler — Anemic Domain Model (anti-pattern critique)](https://martinfowler.com/bliki/AnemicDomainModel.html)
- [Mark Seemann — Layers, Onions, Ports, Adapters: it's all the same](https://blog.ploeh.dk/2013/12/03/layers-onions-ports-adapters-its-all-the-same/)
- [Robert C. Martin — The Clean Architecture (2012 blog)](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [Hexagonal Architecture (Cockburn) — Wikipedia overview](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software)) <!-- # agdr-skip-url-check -->
- [Jeffrey Palermo — Onion Architecture](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/)
- [Jimmy Bogard — Vertical Slice Architecture](https://www.jimmybogard.com/vertical-slice-architecture/)
- [@nestjs/cqrs (NestJS-org official, ~98-127k weekly DL)](https://github.com/nestjs/cqrs)
- [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries)
- [brocoders/nestjs-boilerplate (4.3k stars Hexagonal — trip wire reference)](https://github.com/brocoders/nestjs-boilerplate)
