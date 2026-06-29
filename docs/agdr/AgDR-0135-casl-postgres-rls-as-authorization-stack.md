---
id: AgDR-0135
timestamp: 2026-05-06T20:00:00Z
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
    config: templates/backend/apps/api/src/auth/auth.module.ts
    sha256: 8c6c0b96f65c9c2c19857f3d3b4dfe4632804d9ca02de3c05d26482004eec051
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-casl-postgres-rls-as-authorization-stack.sh
---

# @casl/ability + Postgres RLS as the authorization stack with 3-layer multi-tenant isolation and ReBAC exit ramp

> In the context of a multi-tenant NestJS + Postgres paved-road needing authorization, where @casl/ability handles app-layer permissions and Postgres RLS handles row-level data isolation, I decided CASL + Postgres RLS as the 3-layer authorization stack, to achieve defense-in-depth tenant isolation, accepting two-layer authorization maintenance complexity.

## Context

- **Authorization scope** (this AgDR) vs **authentication scope** ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)):
 - **Authentication** (Passport): "who is this request?" → JWT validation, OAuth, MFA, session management
 - **Authorization** (this AgDR): "is this user allowed to do this action on this resource?" → CASL ability checks, multi-tenant scoping, audit
- **Multi-tenant B2B SaaS reality**:
 - Every business resource is scoped to a `tenant_id` (organization)
 - Tenant data isolation is **non-negotiable** — cross-tenant data leakage = company-ending event for B2B
 - Tenant admins typically request custom roles by month 12 of usage
 - Multi-tenant scoping bugs are the most common B2B SaaS post-incident class (OWASP Multi-Tenant Cheat Sheet, AWS Prescriptive Guidance for SaaS)
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **`@casl/ability` v6** = NestJS-segment boring incumbent (~770k-1.16M weekly downloads vs Casbin ~140k vs accesscontrol ~10k); NestJS official docs use it as the canonical authorization example
 - **Postgres RLS** = within-PG-ecosystem boring (decades of production use, native, cannot be bypassed by application code)
 - **`nestjs-cls`** (AsyncLocalStorage wrapper) = within-NestJS-ecosystem boring for per-request context
 - **Prisma Client Extension** ($extends pattern) = within-Prisma-ecosystem boring, replaces deprecated `$use` middleware
- **Glyph 2024 boundary tokens correctly applied**: every component stays within ecosystems already committed to. No new database (rejected: SpiceDB at v1 = separate stateful container), no new SaaS (rejected: Auth0 FGA, Authzed Cloud, Oso Cloud — all cloud lock-in), no new runtime, no new vendor.
- **OLS production reference**: backend uses `@casl/ability ^6.8.1` for fine-grained per-resource authorization. Direct continuity. OLS does not currently have full Postgres RLS deployed (single-tenant project at heart) — paved road introduces RLS as canonical multi-tenant pattern.
- **Adversarial review identified critical traps** (preserved in Decision):
 - **Prisma issue #5128**: `SET LOCAL` outside `$transaction` is silently global on pooled connections → **leaks tenant data across requests**. Single highest-risk failure mode in the entire paved road.
 - **CASL bus factor**: single maintainer (Stalniy), release cadence slowed in 2025-2026 vs 2022-2023; **CVE-2026-1774** (prototype pollution) patched in 6.7.5 proves attack surface
 - **`cannot` rule ordering bug**: in CASL, `cannot` only overrides if declared AFTER matching `can` — single misordered rule silently grants access; cannot come from runtime DB ordering
 - **NestJS Guards don't fire on workers**: BullMQ workers ([AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md)), scheduled tasks, raw service calls bypass guards entirely
 - **CASL hits a wall on hierarchical sharing**: Drive-style folders, GitHub-style org/team/repo nesting, external guest access become unmaintainable nested conditions
- **2026 ecosystem signals** (cross-checked):
 - **`@casl/ability` v6** stable, active maintenance (despite slowdown), TypeScript-first
 - **`@casl/prisma` v1**: works with `prisma-client-js` (legacy generator); Prisma 7 first-class support evolving
 - **`@casl/react` v3**: `<Can>` component + `useAbility` hook
 - **`nestjs-cls` v4**: AsyncLocalStorage wrapper, official NestJS pattern for per-request context
 - **SpiceDB v1.x**: Apache-2.0, self-hostable Docker image, Postgres backend, ZedToken consistency tokens
- **Compliance + audit alignment**:
 - **OWASP Authorization Cheat Sheet** (2024 update): deny-by-default, layered isolation, audit denied requests
 - **OWASP Multi-Tenant Security Cheat Sheet** (2026): defense-in-depth tenant isolation explicitly required
 - **GDPR**: principle of data minimization → tenant scoping ensures users only see their tenant's data
 - **SOC2 Type II**: CC6.1 logical access (RBAC enforcement) + CC7.2 (denied requests audited) — `permission.denied` is a mandatory audit event in [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)

## Options Considered

### Authorization library

| Option | Pros | Cons |
|--------|------|------|
| **`@casl/ability` v6 + `@casl/react`** | NestJS-segment boring incumbent (~770k-1.16M weekly dl, 5-10× lead over alternatives); NestJS official docs use it as canonical example; isomorphic (same lib backend + frontend); RBAC + ABAC conditions native; OLS continuity; MIT license | Single-maintainer bus factor (mitigated by IAuthorization wrapper + minor pinning); CVE-2026-1774 (mitigated by Renovate); `cannot` ordering trap; TS inference half-measure (mitigated by typed singleton + ESLint); RBAC+ABAC hits wall on hierarchical sharing (mitigated by SpiceDB exit ramp) |
| Casbin | Polyglot backend support; externalized policy files (.conf) | Enterprise-flavoured, heavier; designed for polyglot — wasted in mono-repo TS shop; ~140k weekly dl (5-10× less than CASL) |
| nest-access-control / accesscontrol | Older NestJS pattern | Effectively maintenance mode; no per-resource attribute conditions; no isomorphic client; abandoned ecosystem |
| Oso (Polar) | Modern DSL for authorization rules | Polar engine deprioritized 2025; Oso Cloud is hosted/closed-source = lock-in trap |
| **SpiceDB / OpenFGA / Authzed (ReBAC)** | Zanzibar-class relationship-based authorization; native graph traversal for sharing/nesting | **4th McKinley token at v1** (separate stateful service, schema, ops surface); over-engineered for B2B SaaS years 0-2 with simple tenant + role model; **document as exit ramp**, not v1 |
| Custom RBAC | Full control | Looks boring, isn't — re-invents rule serialization, object-level conditions, frontend sync; multi-week effort + maintenance burden |

### Authorization model

| Option | Pros | Cons |
|--------|------|------|
| **RBAC + ABAC conditions (CASL native)** | Covers 95% of B2B SaaS use cases (roles + per-resource attribute checks); declarative; CASL native; OWASP-recommended | Hits wall on hierarchical sharing (mitigated by SpiceDB exit ramp documented) |
| Pure RBAC (roles only) | Simplest model | Cannot express "X can edit doc Y if doc.tenant_id = user.tenant_id"; explodes role count; insufficient for B2B SaaS |
| Pure ABAC (attribute-based, no roles) | Maximum flexibility | Combinatorial explosion of attribute combinations; testing nightmare; loses the "role" abstraction users understand |
| ReBAC (Zanzibar/SpiceDB) | Native graph traversal for nested sharing | Over-engineered for B2B SaaS years 0-2 with simple tenant+role model; pays off only when product ships hierarchical sharing — exit ramp not v1 |

### Permission storage

| Option | Pros | Cons |
|--------|------|------|
| **Hybrid: actions+subjects in TS const, role+permission mapping in Postgres** | Vocabulary type-checked + deploy-gated (tenant admins can't invent new actions); custom roles deployable without code change; OWASP-recommended | More complex than pure code; requires `ability_version` cache invalidation |
| Hardcoded TS permissions only | Type-safe + simple | Re-deploy required for any permission change; no tenant-admin custom roles |
| DB-driven only (actions + permissions in DB) | Maximum flexibility | Cache invalidation hell; race conditions on grant/revoke; loses TS type safety; tenant admins inventing actions = code can't enforce them |

### NestJS integration pattern

| Option | Pros | Cons |
|--------|------|------|
| **PoliciesGuard + `@CheckPolicies` decorator + CaslAbilityFactory** | NestJS canonical pattern (official docs); declarative + composable with other guards; deny-by-default; works with `Reflector` for metadata | Doesn't fire on workers (mitigated by explicit factory call) |
| Policy-class indirection | Maximum abstraction | Extra layer with no payoff at B2B SaaS scale; over-engineered |
| Custom Express middleware | Full control | Doesn't see Nest's DI graph cleanly; loses NestJS interceptor/exception filter integration |

### Frontend ↔ backend sync

| Option | Pros | Cons |
|--------|------|------|
| **`packRules`/`unpackRules` over `/me/abilities` endpoint + @casl/react + TanStack Query cache + `ability_version` invalidation** | Single source of truth (backend defines rules, frontend consumes serialized JSON); same `ab.can('update', doc)` API both runtimes; cached efficiently; bumps trigger global queryClient invalidation | Round-trip on login + on role change; requires backend `/me/abilities` endpoint |
| JWT carries full rules | Self-contained tokens | JWT bloat (rules can be large); needs full token refresh on role change; cookie size limits |
| Frontend hardcodes role checks | Simple | Out-of-sync with backend; UI shows button → backend 403s = bad UX; breaks single-source-of-truth |
| WebSocket broadcast role changes | Real-time | Adds WS complexity; overkill for rare role changes |

### Multi-tenant scoping

| Option | Pros | Cons |
|--------|------|------|
| **3-layer defense-in-depth: Postgres RLS + Prisma Extension via nestjs-cls + TenantGuard** | OWASP Multi-Tenant 2026-recommended; RLS as last-line-of-defense (cannot be bypassed by app code); Prisma extension catches Prisma queries; TenantGuard catches controller-boundary checks; defense-in-depth = SOC2 Type II ready | More setup complexity; requires `$transaction` wrapping (Prisma issue #5128); 3 layers to maintain |
| Application-layer Guard only (`resource.tenantId === user.tenantId`) | Simple | One missed code path = tenant data leak; no native enforcement; 2026 = malpractice for B2B |
| Prisma `where` injection only | Simple | Bypassed by `$queryRaw`/`$executeRaw`, aggregate functions, some Prisma operations skip middleware; 2-layer is OWASP-flagged insufficient |
| Postgres RLS only | Strongest single layer | Doesn't catch "wrong-tenant resource ID in URL → app fetches and returns" pattern at app layer; 1-layer reverses to insufficient |
| Separate Postgres instance per tenant | Maximum isolation | Operational nightmare (N tenants × backups × monitoring); over-engineered until 1000+ tenants |

## Decision

Chosen: **`@casl/ability` v6 + `@casl/react` wrapped behind `IAuthorization` interface + RBAC with ABAC conditions + hybrid permission storage + NestJS PoliciesGuard + 3-layer multi-tenant defense (Postgres RLS + Prisma Client Extension + TenantGuard) + `packRules` frontend sync + `ability_version` cache invalidation + explicit ability construction for workers/M2M + audit integration + property tests + ESLint guards + SpiceDB exit ramp**, because:

1. **Choose Boring Technology framework rigorously applied** — `@casl/ability` is the NestJS-segment boring incumbent at ~770k-1.16M weekly downloads (clear winner over Casbin/accesscontrol by 5-10×), NestJS official docs use it as the canonical authorization example, OLS production continuity. Postgres RLS is within-PG-ecosystem boring (decades of production use). `nestjs-cls` + Prisma Client Extension are within-NestJS/Prisma-ecosystem boring.
2. **Glyph 2024 boundary-token reasoning correctly applied** — zero new ecosystem boundary crossed. No new database engine (SpiceDB rejected at v1 = separate stateful service), no new SaaS (Auth0 FGA, Authzed Cloud, Oso Cloud all rejected), no new runtime. All within TypeScript + NestJS + Prisma + Postgres + React + Valkey + OVH Secret Manager ecosystems already committed to.
3. **OWASP Multi-Tenant Security Cheat Sheet 2026 compliance** — defense-in-depth tenant isolation is **explicitly required** for B2B SaaS in 2026. 3-layer pattern (RLS + Prisma extension + TenantGuard) is the standard production approach. Single-layer scoping is now considered malpractice for B2B.
4. **Mandatory implementation properties**:
 - **Postgres RLS mandatory at v1** with `$transaction` wrapping (Prisma issue #5128 fix) — without this, single highest-risk failure mode in entire paved road
 - **CASL behind IAuthorization wrapper** — bus factor + CVE pattern + ReBAC pivot probability year 2-3 → swap engine = mechanical
 - **`ability_version` cache invalidation** — without this, role changes leak through stale JWTs + frontend cache + TanStack Query cache
 - **Workers/M2M explicit factory call** — Guards don't fire on BullMQ; this is the most common authz-bypass class in NestJS apps
 - **SpiceDB exit ramp documented** — when product ships hierarchical sharing, swap is bounded migration not rewrite
5. **OLS production continuity** — `@casl/ability ^6.8.1` already in OLS; paved road inherits validated pattern with explicit RLS + ability_version + workers + ReBAC ramp additions.
6. **Audit integration ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md))** — `permission.denied` audit event emitted from NestJS exception filter (catches both PoliciesGuard and manual `ability.can` checks); logs `{action, subjectType, subjectId, reason: 'policy'}` only (NOT `conditions` payload that would leak authz logic to attackers); sampled at >N/min/user via existing throttler infrastructure.
7. **Production-grade by default** — paved road = template, not MVP. 3-layer tenant scoping + IAuthorization wrapper + ability_version + workers explicit + property tests cost ~3 days additional engineering at v1, vs weeks of incident response + late-stage rewrite when production scale exposes the gaps.
8. **AI tooling alignment** — Claude/v0/ChatGPT default to `@casl/ability` for NestJS authorization questions; AI agents on the paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) hit fewer hallucinations on the dominant ecosystem (Brethorst 2025).
9. **Zero McKinley innovation token spent** — strict within-ecosystem boring choice across all 6 sub-decisions.
10. **Eliminations**: **Casbin** rejected (5-10× less weekly DL than CASL, polyglot-flavoured); **nest-access-control / accesscontrol** rejected (maintenance mode); **Oso Polar** rejected (deprioritized + cloud lock-in); **SpiceDB / OpenFGA at v1** rejected (4th McKinley token, over-engineered for years 0-2 — kept as exit ramp); **Authzed Cloud / Auth0 FGA** rejected (cloud lock-in, clashes with self-hosted posture); **Custom RBAC** rejected (multi-week reinvention of CASL); **App-layer-only tenant scoping** rejected (OWASP-flagged 2026 malpractice for B2B); **Hardcoded TS permissions only** rejected (no tenant-admin custom roles, deploy-gated permission changes); **JWT-carries-full-rules frontend sync** rejected (token bloat, refresh on role change).
11. **Trade-offs accepted**: CASL has known correctness traps (CVE history, `cannot` ordering, TS inference half-measure) — mitigated by Renovate auto-update + minor pinning + property tests + ESLint typed-singleton enforcement; ~3 days additional engineering for 3-layer tenant defense (justified by tenant data leakage being the highest-severity B2B failure mode); ReBAC migration cost when triggered (mitigated by IAuthorization wrapper).

## Consequences

### Library + wrapper

- **Dependencies on every paved-road backend project**:
 - `@casl/ability` v6 (current stable, minor-pinned)
 - `@casl/prisma` (compatible with `prisma-client-js` generator — see [AgDR-0084](AgDR-0084-prisma-as-the-orm.md))
 - `nestjs-cls` v4 (AsyncLocalStorage for per-request context)
- **Frontend dependencies**: `@casl/ability` v6 + `@casl/react` v3
- **`IAuthorization` wrapper interface** in paved-road template at `src/auth/authorization/iauthorization.ts`:
 ```ts
 export interface IAuthorization {
 can(action: Action, subject: Subject, instance?: unknown): boolean;
 cannot(action: Action, subject: Subject, instance?: unknown): boolean;
 // Future: relationship for ReBAC migration
 }
 ```
 Concrete implementation `CaslAuthorization` wraps `MongoAbility<[Action, Subject]>`. ReBAC migration = swap concrete class behind same interface.

### Permission model + storage

- **Actions** (TS const literal union):
 ```ts
 export const Actions = ['create', 'read', 'update', 'delete', 'manage'] as const;
 export type Action = typeof Actions[number];
 ```
- **Subjects** (TS const literal union — extended per project):
 ```ts
 export const Subjects = ['User', 'Tenant', 'Document', 'Invoice', /*... */] as const;
 export type Subject = typeof Subjects[number];
 ```
- **Database tables** (Prisma schema):
 ```prisma
 model Role {
 id String @id @default(uuid)
 tenantId String // null = system role; else tenant-scoped custom role
 name String // 'admin', 'editor', 'viewer', or custom
 description String?
 permissions RolePermission[]
 users UserRole[]
 }
 model RolePermission {
 id String @id @default(uuid)
 roleId String
 action String // matches Action const
 subject String // matches Subject const
 conditions Json? // CASL ABAC conditions (e.g., { tenantId: '$user.tenantId' })
 role Role @relation(fields: [roleId], references: [id], onDelete: Cascade)
 }
 model UserRole {
 userId String
 roleId String
 user User @relation(fields: [userId], references: [id])
 role Role @relation(fields: [roleId], references: [id])
 @@id([userId, roleId])
 }
 ```
- **`ability_version` field on User model**:
 ```prisma
 model User {
 //...
 abilityVersion Int @default(1)
 }
 ```
 Bumped on every grant/revoke (UserRole change, Role change, RolePermission change) via Prisma extension hook.

### NestJS integration (PoliciesGuard pattern)

> **Canonical class name: `CaslAbilityFactory`** (NestJS docs convention; do not rename to `AppAbilityFactory` or similar — downstream integrations like `@CheckPolicies` decorator + `PoliciesGuard` reflect on this exact identifier in NestJS CASL recipe documentation).

- **`CaslAbilityFactory`** service builds `MongoAbility` per-request from user's roles+permissions:
 - Reads `roleIds` from JWT claim
 - Fetches `RolePermission` rows from Postgres (cached short-lived in Valkey at `user:{id}:abilities` keyed by `ability_version`)
 - Constructs CASL rules via `AbilityBuilder`
 - Returns typed `MongoAbility<[Action, Subject]>` instance
- **`PoliciesGuard`** + `@CheckPolicies` decorator pattern (NestJS canonical):
 ```ts
 @UseGuards(JwtAuthGuard, TenantGuard, PoliciesGuard)
 @CheckPolicies((ab: AppAbility) => ab.can('update', 'Document'))
 async updateDocument { /*... */ }
 ```
- **Object-level checks** (after fetching the resource):
 ```ts
 const doc = await this.docs.findOne(id);
 if (this.authz.cannot('update', subject('Document', doc))) {
 throw new ForbiddenException;
 }
 ```
- **`@RequiresPermission(action, subject)` decorator** publishes `x-required-permission` extension to OpenAPI ([AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)) via NestJS Swagger module hook.
- **Deny-by-default**: `PoliciesGuard` returns `false` on missing metadata (NEVER default-allow); public endpoints opt-in via `@Public` decorator that skips both `JwtAuthGuard` and `PoliciesGuard`.

### Guard order (CRITICAL)

```ts
@UseGuards(
 ThrottlerGuard, // 1. AgDR-0095 — rate limit BEFORE auth (otherwise auth = DoS surface)
 JwtAuthGuard, // 2. AgDR-0066 — authenticate (sets req.user)
 TenantGuard, // 3. this AgDR — verify resource.tenantId matches user.tenantId
 PoliciesGuard, // 4. this AgDR — CASL authorization check
)
```

### Workers + M2M (CRITICAL — Guards don't fire)

- **BullMQ workers** ([AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md)), **scheduled tasks**, **service-to-service calls** must call `AbilityFactory.createForUser(userId)` explicitly:
 ```ts
 @Processor('email-queue')
 export class EmailWorker {
 constructor(private authz: AbilityFactory) {}
 async process(job: Job<{ userId: string; documentId: string }>) {
 const ability = await this.authz.createForUser(job.data.userId);
 if (ability.cannot('read', subject('Document', { id: job.data.documentId }))) {
 throw new Error('User lost access since job was queued');
 }
 // proceed
 }
 }
 ```
- **`SystemAbility` singleton** for trusted internal calls (e.g., user provisioning, system maintenance):
 ```ts
 export const SYSTEM_AUTHORIZATION = Symbol('SYSTEM_AUTHORIZATION');
 // Provided as singleton, gated injection token, used ONLY in trusted code paths
 ```
- **Default-deny on missing user**: never `return ability ?? new Ability([])` — throw if user context absent in code path that requires authz.

### Frontend integration

- **Backend `GET /me/abilities`** endpoint returns `{ rules: PackedRule[], version: number }`:
 - Authenticated, authorization-checked (user can only fetch their own)
 - Cached server-side in Valkey at `user:{id}:packed-abilities:{version}`
- **Frontend bootstrap**:
 ```tsx
 const { data } = useQuery({ queryKey: ['me', 'abilities'], queryFn: fetchAbilities });
 const ability = useMemo(() => new Ability(unpackRules(data?.rules ?? [])), [data]);
 return <AbilityContext.Provider value={ability}>{children}</AbilityContext.Provider>;
 ```
- **Component-level**: `<Can I="update" a={subject('Document', doc)}>` from `@casl/react`
- **Cache invalidation**: backend bumps `ability_version` → frontend polls `/me` (cheap endpoint with `version` field) every 30s OR receives via SSE notification → on bump, `queryClient.invalidateQueries` global (rare event, accept full invalidation)
- **UX rule**: backend = source of truth, frontend = hint. Never silently 403 on click — show button **disabled with tooltip** if unsure (`if (!ability) showLoading`).

### Multi-tenant defense-in-depth (3 layers)

> **Consumer applicability — single-tenant / owner-scoped deployments.** This tenant-RLS layer addresses **multi-tenant** isolation (a `tenant_id` boundary between organizations). A **single-tenant** deployment — one organization running the instance, where business records are owned by individual users (`owner_id`) rather than partitioned by a tenant, and cross-user visibility is intentional and rich (sharing, memberships, org / supervisor access) — has no tenant boundary to enforce. A flat `owner_id = current_user` RLS policy would *break* that legitimate sharing, and a sharing-aware per-table policy would duplicate the application authorization model (CASL + scoped `where` clauses) in SQL. For such consumers the **CASL layer + owner-scoped queries are the isolation mechanism**, and tenant-RLS is **N/A** until the product introduces a hard multi-org isolation boundary (the re-evaluation trigger below). The CASL / `@CheckPolicies` half of this AgDR still applies in full.

#### Layer 1 — Postgres RLS (mandatory for multi-tenant)

- **Enable on every tenant-scoped table**:
 ```sql
 ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
 CREATE POLICY tenant_isolation ON documents
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
 ```
- **Separate `BYPASSRLS` connection** for migrations + `audit_admin` operations only (per-role, never bound to app)
- **Audit logs** ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)) MUST also have RLS — `audit_reader` role queries are tenant-scoped automatically

#### Layer 2 — Prisma Client Extension via nestjs-cls (CRITICAL: $transaction wrapping)

```ts
// CRITICAL: wrap in $transaction OR SET LOCAL leaks across pooled connections (Prisma issue #5128)
prisma.$extends({
 query: {
 async $allOperations({ query, args, model, operation }) {
 const tenantId = cls.get('tenantId');
 if (!tenantId && !isPublicOperation(model, operation)) {
 throw new Error('Tenant context missing');
 }
 return prisma.$transaction(async (tx) => {
 await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantId}'`);
 return query(args);
 });
 },
 },
});
```
- **NestJS middleware** sets `cls.set('tenantId', req.user.tenantId)` at request start
- **Workers** must explicitly `cls.run( => { cls.set('tenantId',...);... })` — wrapper utility provided

#### Layer 3 — TenantGuard at controller boundary

```ts
@Injectable()
export class TenantGuard implements CanActivate {
 canActivate(context: ExecutionContext): boolean {
 const req = context.switchToHttp().getRequest();
 const user = req.user;
 const resourceTenantId = req.params.tenantId ?? req.body?.tenantId;
 if (resourceTenantId && resourceTenantId !== user.tenantId) {
 throw new ForbiddenException('Cross-tenant access denied');
 }
 return true;
 }
}
```

#### ESLint enforcement

- **Ban raw queries outside `RawQueryService`**: `eslint-plugin-import/no-restricted-paths` blocks `prisma.$queryRaw`/`$executeRaw` in non-`RawQueryService` files; `RawQueryService` re-asserts tenant context manually
- **Enforce typed CASL singleton**: ESLint `no-restricted-syntax` against bare `can('x', 'y')` (forces `MongoAbility<[Action, Subject]>` typed instance)
- **Enforce `cannot` ordering**: ESLint custom rule asserting `cannot` rules always come last in a `defineAbility` block (prevents the silent-grant ordering bug); property test in CI verifies same

### Cache invalidation pattern

- **`ability_version` int** on User model
- **Bumped on**: any `UserRole` insert/delete, any `RolePermission` change, any `Role` change affecting user's roles
- **JWT carries `abilityVersion`**: short-lived (15min) access token includes claim
- **Per-request check**: server reads `Valkey GET user:{id}:ability_version`, compares to JWT claim → if mismatch, force re-auth (refuse stale token)
- **Frontend SSE channel** `/notifications/me` broadcasts `{ type: 'ability.changed', version: N }` → frontend invalidates cache + refetches `/me/abilities`

### Audit integration ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md))

- **`permission.denied` event** emitted from NestJS exception filter catching `ForbiddenException`:
 - Catches both `PoliciesGuard` denials AND manual `ability.can` checks
 - Payload: `{ action, subjectType, subjectId, reason: 'policy', tenant_id, actor_id }`
 - **NEVER** include `conditions` payload (leaks authz logic to attackers)
- **Sampling**: per-user >5/min triggers throttling at audit emission level (prevents brute-force log flood); ratelimit signal also fires `auth.rate_limit.tripped` event

### Edge cases formalized

- **Public endpoints** (signup, login, password reset, /me/abilities itself): `@Public` decorator skips `JwtAuthGuard` AND `PoliciesGuard` (PoliciesGuard default-denies on missing metadata otherwise)
- **API keys (M2M)**: separate `ApiKey` table with own `scope[]` field; build synthetic `User`-like principal so CASL is unified across user + API-key callers; never reuse user JWT model
- **Impersonation** (admin viewing as user for support): RFC 8693 `act` claim in JWT; CASL builds ability from effective user; audit logs the actor original (not impersonated)
- **OAuth 3rd-party scopes**: intersect with role rules via AND (`scope ∩ roleRules`), never replace; documented per-scope mapping
- **Service-to-service**: `SystemAbility` singleton via dedicated injection token (`SYSTEM_AUTHORIZATION`), used only in explicitly trusted code paths

### CI / migration safety

- **Property test in CI** asserts `cannot` rules always come last in any `defineAbility` block
- **Renovate auto-merge** on `@casl/ability` minor + patch (CVE watch)
- **CI security scan**: Snyk/Semgrep watch for CASL CVEs
- **Post-migration assertion** asserts RLS policies exist on all tenant-scoped tables (extended from [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) CI check)

### ReBAC exit ramp (SpiceDB)

- **Trigger**: when **>3 paved-road features require nested permission inheritance** (e.g., folders/teams/repos hierarchy, document sharing with external guests, granular per-resource grants beyond simple ownership)
- **Migration target**: **SpiceDB** (Apache-2.0, self-hostable Docker, Postgres backend, ZedToken consistency tokens)
- **NOT** OpenFGA (multi-tenancy via store IDs is weaker, no consistency tokens)
- **NOT** Authzed Cloud (lock-in, clashes with self-hosted posture)
- **Migration mechanics**: replace `CaslAuthorization` concrete class with `SpiceDbAuthorization` behind same `IAuthorization` interface — controllers/guards/services unchanged
- **Document migration plan in dedicated AgDR** when trigger fires (supersede this AgDR's authz library section)

### Re-evaluation triggers

- **CASL maintenance stalls** (no release for 6+ months AND no fork takes over)
- **CVE pattern continues** (3rd CVE in CASL within 12 months)
- **ReBAC trigger met** (>3 features need nested inheritance)
- **Multi-region database split** (RLS pattern needs revision for cross-region replication)

### Migration path if superseded

- Concrete `CaslAuthorization` swappable behind `IAuthorization` interface — bounded mechanical work
- Controllers/services use `IAuthorization` injection token, never CASL types directly (except in CaslAuthorization implementation file)
- Frontend ability swap: replace `@casl/react` `<Can>` with equivalent component wrapping new engine; same `useAuthorization` custom hook stays

## Baseline & Deviations

**Baseline:** [NestJS Authorization (CASL canonical example)](https://docs.nestjs.com/security/authorization) + [@casl/ability documentation](https://casl.js.org) + [OWASP Multi-Tenant Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515100343/https://docs.nestjs.com/security/authorization
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Engine coupling | NestJS + CASL docs assume direct `CaslAbilityFactory` + `MongoAbility` usage in services/controllers | Mandatory `IAuthorization` interface wrapper; concrete `CaslAuthorization` injected behind token | Bus factor (single CASL maintainer) + CVE-2026-1774 prototype-pollution history + probable ReBAC pivot year 2-3 → engine swap must be mechanical, not refactor |
| Multi-tenant scoping | OWASP Multi-Tenant 2026 recommends layered isolation but does not prescribe an exact 3-layer stack | 3-layer defense: Postgres RLS + Prisma Client Extension via `nestjs-cls` + TenantGuard at controller boundary, with `SET LOCAL app.tenant_id` mandatorily wrapped in `$transaction` (Prisma issue #5128 fix) | Single-layer scoping is 2026 malpractice for B2B; Prisma #5128 makes naive `SET LOCAL` leak across pooled connections — single highest-risk failure mode in entire paved road |
| Cache invalidation | CASL docs do not prescribe rule cache invalidation across JWT + frontend + TanStack Query | Mandatory `ability_version` int on User bumped on every grant/revoke, embedded in JWT claim + cached in Valkey, checked per-request; SSE broadcast triggers global TanStack Query invalidation on bump | Role changes leak through stale JWTs + frontend cache + TQ cache without explicit versioning |
| Workers / M2M | NestJS docs treat Guards as the universal entry point | Mandatory `AbilityFactory.createForUser(userId)` explicit construction in BullMQ workers / scheduled tasks / service-to-service calls; `SystemAbility` singleton gated to dedicated injection token | NestJS Guards do not fire on BullMQ workers — most common authz bypass class in NestJS apps |
| Rule ordering | CASL docs document `cannot` rules but do not warn about ordering | ESLint custom rule + CI property test asserting `cannot` rules always come last in `defineAbility` blocks | CASL's silent-grant ordering bug (a `cannot` declared before matching `can` is ignored) cannot come from runtime DB ordering |
| Frontend sync | CASL docs document `packRules` but do not prescribe transport / cache invalidation pattern | `GET /me/abilities` returning `{rules, version}` + TanStack Query cache + version-bump-triggered global invalidate | Backend = source of truth; frontend hints disabled with tooltip while loading; no silent 403-on-click UX |

## Artifacts

- This AgDR
- @casl/ability official site: <https://casl.js.org>
- @casl/ability GitHub (MIT): <https://github.com/stalniy/casl>
- NestJS Authorization official docs (CASL canonical example): <https://docs.nestjs.com/security/authorization>
- @casl/prisma: <https://www.npmjs.com/package/@casl/prisma>
- @casl/react: <https://casl.js.org/v6/en/package/casl-react>
- nestjs-cls (AsyncLocalStorage): <https://papooch.github.io/nestjs-cls/>
- npm trends @casl/ability vs Casbin vs accesscontrol: <https://npmtrends.com/@casl/ability-vs-accesscontrol-vs-casbin>
- CVE-2026-1774 — CASL Ability Prototype Pollution: <https://advisories.gitlab.com/pkg/npm/@casl/ability/CVE-2026-1774/>
- Prisma issue #5128 — session-dependent queries across requests (CRITICAL for RLS): <https://github.com/prisma/prisma/issues/5128>
- OWASP Authorization Cheat Sheet: <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
- OWASP Multi-Tenant Security Cheat Sheet (2026 — defense-in-depth requirement): <https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html>
- AWS Prescriptive Guidance — RLS for SaaS multi-tenancy on PostgreSQL: <https://docs.aws.amazon.com/prescriptive-guidance/latest/saas-multitenant-managed-postgresql/rls.html>
- Permit.io — Postgres RLS Implementation Guide: <https://www.permit.io/blog/postgres-rls-implementation-guide>
- NestJS + Prisma + Postgres RLS multi-tenancy with nestjs-cls + Client Extensions: <https://dev.to/moofoo/nestjspostgresprisma-multi-tenancy-using-nestjs-prisma-nestjs-cls-and-prisma-client-extensions-ok7>
- CASL — Roles with persisted permissions in NestJS: <https://medium.com/yavar/casl-roles-with-persisted-permissions-in-nestjs-152129f4a6fb>
- CASL packRules / packing rules for UI ↔ API sharing: <https://medium.com/dailyjs/casl-and-cancan-permissions-sharing-between-ui-and-api-5f1fa8b4bec>
- SpiceDB official site (ReBAC exit ramp target): <https://authzed.com/spicedb>
- Authzed — Casbin vs SpiceDB comparison: <https://authzed.com/blog/casbin>
- AuthZed — Introduction to Google Zanzibar (ReBAC primer): <https://authzed.com/learn/google-zanzibar>
- SpiceDB vs OpenFGA — consistency tradeoffs: <https://sph.sh/en/posts/spicedb-vs-auth0-fga/>
- Authorization in 2025 — practical comparison: <https://medium.com/@giorgioprof/authorization-in-2025-a-practical-comparison-of-modern-solutions-a55fe9bf8069>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens (boundary tokens): <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related decisions: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19 — frontend), [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) (Postgres — RLS native), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS — Guards + interceptors), [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma — Client Extension via $extends), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (OpenAPI — @RequiresPermission decorator publishes x-required-permission), [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) (Passport — JWT carries roleIds + abilityVersion), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey — abilityVersion + packed-abilities cache), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (BullMQ — workers need explicit ability construction), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) (throttler — guard order BEFORE auth/authz), [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query — frontend ability cache), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice + boundary-token framework), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (audit — permission.denied mandatory event)
- OLS reference: OLS lines 77, 117 — OLS uses `@casl/ability ^6.8.1` for fine-grained per-resource authorization in production. Direct continuity. OLS does not have full Postgres RLS deployed (single-tenant project) — paved road introduces RLS as canonical multi-tenant pattern.
