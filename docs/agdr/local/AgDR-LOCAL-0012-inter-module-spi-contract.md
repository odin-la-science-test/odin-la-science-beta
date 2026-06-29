---
id: AgDR-LOCAL-0012
timestamp: 2026-05-29T00:00:02Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: docs/reference/modules.md
governs:
  - apps/web/src/features/*/api.ts
  - apps/web/src/features/*/hooks.ts
---

# Inter-module SPI contract — named `XxxQuerySPI` ports (Cockburn hexagonal) + typed domain events (DDD) + `docs/reference/modules.md` as Published Language

> In the context of OLS 40+ modules, facing inter-module coupling, I decided named `XxxQuerySPI` ports (Cockburn hexagonal) + typed `ModuleEvents` domain events (DDD) + `docs/reference/modules.md` as Published Language, accepting documentation discipline as the contract guarantor.

## Context

- OLS ships 40+ modules across backend ([`apps/api/src/modules/`](../../../apps/api/src/modules)) and frontend ([`apps/web/src/features/`](../../../apps/web/src/features)). At this scale, **how modules reference each other** is load-bearing for architectural evolvability ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)). A naive "Module A imports Module B's service" couples every module pair; mature LIMS at scale need an explicit inter-module contract.
- Three industry-canonical patterns address this:
  - **Cockburn Hexagonal Architecture (Ports & Adapters)** ([Wikipedia](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software))) — *"Adapters function as intermediaries between components and the external environment, translating exchanges between the outside world and the internal application requirements"*. Each module exposes **ports** other modules consume; implementations are **adapters** behind the port. Ports come in two flavours: read-oriented (queries) and write-oriented (commands).
  - **Eric Evans DDD Context Mapping** ([Wikipedia](https://en.wikipedia.org/wiki/Domain-driven_design)) — *"Published Language: Uses documented shared standards for communication across domains"* + *"Open Host Service: Provides access to subsystems as services"* + *"Domain events represent significant occurrences within specific business domains. They're scoped to a single bounded context and carry lighter payloads"*. Inter-bounded-context communication uses documented contracts + events, not raw type imports.
  - **Java SPI (Service Provider Interface) pattern** ([Oracle docs](https://docs.oracle.com/javase/tutorial/sound/SPI-intro.html)) — *"Application developers should use standard API packages and never directly reference SPI classes — the system handles service discovery transparently"*. SPI is the convention name (suffix `SPI`) for inter-module contract types.
- Current OLS implementation already follows the pattern:
  - **Named SPIs** ([`docs/reference/modules.md`](../../../docs/reference/modules.md) inter-module schema): `UserQuerySPI`, `OrganizationQuerySPI`, `InventoryQuerySPI`, `StorageQuerySPI`, `SupplierQuerySPI`, `FileStorageSPI`, `UserDataSPI` (GDPR) and 10+ more. Each module exposes its SPI as a NestJS service consumable by other modules. The `Xxx` prefix is the provider module name; the `SPI` suffix marks the contract boundary.
  - **Typed event bus** ([`apps/web/src/lib/event-bus.ts`](../../../apps/web/src/lib/event-bus.ts)): single `eventBus` singleton + `ModuleEvents` interface that modules extend via TypeScript declaration merging. Backend mirror uses NestJS lifecycle hooks + a domain-event bus pattern. Examples documented in `docs/reference/modules.md`: `ShareCreatedEvent`, `TicketRepliedEvent`, `NewLoginEvent`, `MemberAddedEvent`, `StockLowEvent`, `ItemExpiredEvent`, `EntrySignedEvent`, `CrudActionEvent`.
  - **Published Language** ([`docs/reference/modules.md`](../../../docs/reference/modules.md)): each module's section lists `Consumes`, `Emitted events`, and `Exposed SPI` — the canonical inter-module contract documentation. Reads as: *"emplacements consumes nothing; emits no events; exposes StorageQuerySPI with findById / getLocationsForUser / searchLocations"*. This is Evans DDD "Published Language" verbatim.
- The paved road has no AgDR on inter-module contract patterns. AgDR-0067 (NestJS flat feature modules) defines the module *shape*, not the inter-module contract. AgDR-0046 (frontend scenes pattern) is folder structure. Confirmed gap via `grep -i "SPI|hexagonal|ports.adapters|domain.event|context.mapping" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Named `XxxQuerySPI` ports (Cockburn hexagonal) + typed `ModuleEvents` domain events (DDD) + `docs/reference/modules.md` Published Language (chosen — current implementation, formalised)** | Aligned with Cockburn Hexagonal Architecture (ports & adapters) + Evans DDD context mapping (Published Language + Open Host Service + Domain events) + Java SPI naming convention; SPIs are TS interfaces consumed via NestJS DI — type-safe + testable + module-decoupled; events are `ModuleEvents` declaration-merged on the typed bus — type-safe cross-module pub/sub; `docs/reference/modules.md` provides the canonical contract documentation reviewers consult before coupling; per-module section enumerates Consumes + Emitted events + Exposed SPI — explicit contract surface; composes with [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry pattern (modules contribute SPIs into the singleton); aggregates 16+ documented SPIs already in use | Documentation discipline required — when a module adds an SPI method, the docs/reference/modules.md must be updated (fitness function via trip-wire e); SPI naming convention is enforced by review, not by linter (trip-wire f); `ModuleEvents` interface extension via declaration merging is a TypeScript-only mechanism not automatically discoverable at runtime |
| B — Direct service-to-service calls (no SPI naming, no Published Language documentation) | Maximum freedom; no naming overhead | Couples every module pair; new modules pay 30+ named imports; cross-module refactor explodes; defeats [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry pattern's core/module separation |
| C — HTTP-only REST inter-module (each module exposes REST, consumers call HTTP locally) | Maximum decoupling; trivially distributable later | Massive over-engineering for in-process monolith; network/serialization overhead on every cross-module call; latency; testing complexity; no realistic distribution plan |
| D — Reactive streams / RxJS Observables for everything | Composable async; backpressure; modern reactive paradigm | Heavyweight for the 40-module scale; learning curve; unfamiliar to most NestJS+React devs; loss of the "domain event = past-tense fact" simplicity Evans prescribes |
| E — Full CQRS via `@nestjs/cqrs` (separate Command bus, Query bus, Event bus, with handlers per use case) | Full CQRS rigor; explicit separation | Massive ceremony for the 40-module scope; introduces 3 buses + handler indirection; over-engineering for OLS team size + use case complexity |
| F — Microservices boundary per module | True isolation; distributable | Premature for OLS (4 associates, ~5 LIMS customers beta); networked complexity; deployment overhead; defeats the unified-platform pitch |

## Decision

Chosen: **Option A — named `XxxQuerySPI` ports + typed `ModuleEvents` domain events + `docs/reference/modules.md` Published Language**, because:

1. **Cockburn Hexagonal alignment**: *"loosely coupled application components that can be easily connected to their software environment by means of ports and adapters"* ([Wikipedia](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software))). OLS's `XxxQuerySPI` interfaces ARE the ports; the NestJS service implementations ARE the adapters. Provider-module name as the `Xxx` prefix (e.g. `InventoryQuerySPI` is owned by the inventory module).

2. **Evans DDD Context Mapping alignment**:
   - **Open Host Service**: each provider module exposes its SPI as the documented service to other modules (*"useful when integrating with many other systems"*). OLS scale is 40+ modules → many integrations → Open Host Service per provider.
   - **Published Language**: `docs/reference/modules.md` is the OLS Published Language (*"documented shared standards for communication across domains"*). Inter-module contracts MUST be documented there BEFORE coding (per the existing convention in [`modules.md`](../../../docs/reference/modules.md): *"This schema is the reference BEFORE coding — any inter-module communication must be planned here"*).
   - **Domain Events**: typed events on `ModuleEvents` (frontend) + backend domain events match Evans's prescription (*"significant occurrences within specific business domains"*, *"scoped to a single bounded context"*, *"carry lighter payloads"*).

3. **Java SPI naming convention**: the `Xxx` provider prefix + `SPI` suffix mirrors `javax.sound.sampled.spi.AudioFileReader` (Java standard library convention). Industry-recognized vocabulary — new contributors recognize the boundary instantly without learning OLS-specific jargon.

4. **Type safety preserved**: SPIs are TypeScript interfaces consumed via NestJS DI tokens (compile-time check); events are typed via `ModuleEvents` interface declaration merging (compile-time check). Neither pattern relies on string-based runtime registration (Option E's `@nestjs/cqrs` ceremony skipped).

5. **Avoids the microservices fallacy** (Option F rejected): premature distribution at 40-module / 5-customer scale would slow development without delivering isolation value. In-process SPIs preserve the deployment simplicity.

6. **Avoids the REST-everywhere fallacy** (Option C rejected): all 40 modules ship in the same NestJS process; HTTP layers add latency + complexity without delivering decoupling that direct typed DI doesn't already provide.

7. **Documentation discipline trade-off (Option A weakness, accepted)**: SPI conformance is enforced by code review + the `docs/reference/modules.md` convention, not by a linter. Trip-wires (e) and (f) bridge to fitness functions when discipline erosion becomes measurable.

8. **Override mechanism**: paved-road has no AgDR on inter-module contract patterns. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). Generic B2B SaaS in spr's audience doesn't presuppose 40-module inter-module communication at this scale.

9. **Boring choice (0 McKinley innovation tokens)**: Hexagonal Architecture is 20+ years old (Cockburn 2005); DDD context mapping is 20+ years old (Evans 2003); Java SPI is 25+ years old (Java 1.3, 2000). All textbook patterns — OLS borrows wholesale.

10. **`standard-adoption` synthesis kind**: this AgDR adopts Cockburn Hexagonal + Evans DDD + Java SPI naming verbatim. Not `meta-policy` because all three are named published patterns/conventions.

## Consequences

### Canonical contract documentation

[`docs/reference/modules.md`](../../../docs/reference/modules.md) is the source of truth (verification_config). Per-module sections list:
- **Consumes**: which SPIs from other modules this module reads.
- **Emitted events**: which domain events this module publishes (with payload shape).
- **Exposed SPI**: the module's port (interface + method signatures).

Rule fondamentale: **any inter-module communication MUST appear in `modules.md` BEFORE the code lands**. A PR adding inter-module references without updating `modules.md` is rejected by review (trip-wire e formalises via fitness function).

### SPI naming convention

| Format | Example | Description |
|---|---|---|
| `<Provider>QuerySPI` | `UserQuerySPI`, `OrganizationQuerySPI`, `InventoryQuerySPI`, `StorageQuerySPI`, `SupplierQuerySPI` | Read-side port. Methods are pure-read (no side effects). Owned by the named provider module. |
| `<Provider><Capability>SPI` | `FileStorageSPI` (combined query + command), `UserDataSPI` (GDPR export/delete) | Combined port when query + command are coupled or capability-specific |
| (no `CommandSPI` convention today) | — | Commands are typically initiated by HTTP controllers, not by other modules. If an explicit cross-module command channel emerges, add `<Provider>CommandSPI` (trip-wire b) |

### Typed event bus contract

Frontend ([`apps/web/src/lib/event-bus.ts`](../../../apps/web/src/lib/event-bus.ts)): events live on `ModuleEvents` interface extended via TS declaration merging. Backend mirror: NestJS lifecycle + custom domain-event bus (pattern documented in `modules.md`).

Event naming convention: `<Module>:<PastTenseEvent>` (e.g. `contacts:created`, `notes:updated`, `stock:low`) — Evans's "past-tense fact" prescription for domain events.

Payload: minimal (entity id + minimal context); consumers re-fetch via the provider's `QuerySPI` if they need the full entity. Aligns with Evans's "lighter payloads carrying only essential processing information".

### Cross-module reference integrity

When a module references an entity owned by another module, the reference is materialised in the schema as a **bare `BigInt?` column with no Prisma `@relation`** (e.g. [`InventoryItem.storageLocationId`](../../../apps/api/prisma/schema.prisma), [`CryoSample.storageLocationId`](../../../apps/api/prisma/schema.prisma), [`ArchiveEntry.entityId`](../../../apps/api/prisma/schema.prisma)). This is the **intentional** schema-level materialisation of the **reference-by-identity** rule the SPI architecture already embodies: modules reference each other **by id only**, never by relational navigation or a cross-module FK ([Microsoft .NET DDD](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/net-core-microservice-domain-model): *"reference other aggregate roots by identity"*). A cross-module `@relation` FK would re-couple the module pair and defeat the ports / Published-Language decoupling (Option B) — it is the per-target-module FK explosion [LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) Option B already rejected, and the same opaque-ref + soft-delete trade-off [LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) makes for `(sourceModule, entityId)` refs.

**Consequence — these refs have no DB-level referential integrity.** Prisma applies referential actions, FK constraints, and `prisma`-mode emulation **only to `@relation` fields** ([Prisma relation mode](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations/relation-mode)); a bare scalar column gets none in either `relationMode`. Hard-deleting a referenced target therefore orphans every referencing row with no error. **Integrity is app-level by design** — the same contract [LOCAL-0008 §6](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) already accepts for the 5 metadata tables, here **generalised to the whole cross-module surface**:

- **(a) Soft-delete is the default safety net** — referenced targets carry `deletedAt`, so a "deleted" target tombstones rather than vanishes and the ref stays resolvable.
- **(b) Graceful resolution** — the SPI / [`ModuleLink`](../../../apps/web/src/components/modules/shared/module-link.tsx) resolver returns "[deleted]" when a target id no longer resolves, never throwing.
- **(c) Cleanup on hard-delete** — any module that **hard-deletes** a referenced entity MUST run a cleanup that scans cross-module refs via the [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry and soft-deletes/nulls the danglers, shipped as a BullMQ job ([AgDR-0094](../AgDR-0094-bullmq-as-background-jobs.md)) — the same mechanism as the LOCAL-0008 metadata-vacuum.

Layer (c) is a **trip-wire, not eager work** (trip-wire j): build-phase, zero users, soft-delete is the default so there is no live orphan source today, and the analogous LOCAL-0008 metadata-vacuum is itself still deferred/unbuilt. The bare `BigInt?` materialisation ([AgDR-0084](../AgDR-0084-prisma-as-the-orm.md) — Prisma gives the scalar no FK) is the accepted state; this formalises an accept-by-silence into an accept-with-contract.

### Composition with other LOCALs

- **[LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)**: SPIs are registry consumers — `ModuleDefinition.notificationProvider` is itself a per-module SPI shape. Inter-module communication composes with the registry pattern.
- **[LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)**: `OrganizationQuerySPI` (getOrganizationIdsForUser, isUserMemberOf, getUserRoleInOrg, isSupervisorOf) is consumed by `validation` (auto-routing to supervisor — [LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md)) and `notebook` ([LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) supervisor countersign).
- **[LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md)**: cross-module metadata (`Annotation`, `UserFavorite`, etc.) emits events like `annotations:created` that other modules consume.
- **[LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md)**: `QualityValidation` submission triggers `ValidationSubmittedEvent` → notification module + supervisor inbox.
- **[LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md)**: `EntrySignedEvent` and `EntryInReviewEvent` documented as `notebook:signed`/`notebook:in_review`.

### Trip-wires (must re-evaluate before / when these change)

- **(a) SPI count explosion**: at ~40 SPIs (one per provider module), the registry stays manageable. If the count crosses ~80 (per-capability SPI splits, sub-domain ports, etc.), revisit whether to introduce SPI-namespaces or aggregate ports.
- **(b) Cross-module command channels**: today no `<Provider>CommandSPI` exists — commands are typically via HTTP controllers. If a cross-module command channel emerges (e.g. `equipment.reserve()` called from `reservation` module), formalise the `<Provider>CommandSPI` naming + document in `modules.md`. Resist if commands stay HTTP-bound.
- **(c) Event payload bloat**: events should be minimal (entity id + context). If event payloads grow heavy (multi-field entity snapshots), revisit the per-event design — consumers should re-query via SPI for full data. Heavy payloads = anti-pattern.
- **(d) Synchronous vs async event delivery**: today the frontend event bus is synchronous (handlers called immediately on emit). For event flows that span network boundaries (e.g. notifications via WebSocket — [P1-7](BACKLOG-LOCAL.local.md)), the contract should be explicit: which events cross the network, which stay in-process. Document per event in `modules.md`.
- **(e) `modules.md` documentation discipline fitness function**: write a fitness function script that parses `modules.md` SPIs + actual code SPI references; fails CI if a code reference points to an SPI not documented in `modules.md`. Activates when discipline erosion becomes measurable (PR review can't keep up).
- **(f) SPI naming convention lint**: write an ESLint rule (or fitness function) enforcing the `XxxQuerySPI` / `XxxCommandSPI` / `XxxSPI` suffix convention on inter-module contract types. Resist if a manual review catches drift.
- **(g) Migration to CQRS** (Option E activation): if module-internal complexity grows such that a module needs separate Command + Query buses (e.g. event sourcing for the notebook module), introduce `@nestjs/cqrs` *for that module only*. Do not platform-wide.
- **(h) Anti-Corruption Layer for external integrations**: when OLS integrates external services (Stripe webhooks, ORCID OAuth, NCBI BLAST, etc.), use Evans's Anti-Corruption Layer pattern — wrap the external service in an OLS adapter that translates to OLS domain language. Document each ACL boundary in `modules.md`.
- **(i) Conformist or Customer/Supplier ambiguity**: if two modules diverge on whose contract drives (e.g. notebook wants signedBy as string, organization wants UserID), document the chosen pattern (Conformist = notebook conforms to organization; Customer/Supplier = organization adapts to notebook's need) per Evans's context mapping vocabulary.

## Baseline & Deviations

**Baseline:** [Wikipedia — Hexagonal architecture (Alistair Cockburn, ports & adapters)](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software)) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://en.wikipedia.org/wiki/Hexagonal_architecture_(software)
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Port granularity | Cockburn: *"potentially one port per use case when needed"* | OLS: one Query SPI per provider module (coarser than per-use-case) | At 40 modules × 5+ use cases per module = 200+ ports — too granular for the team scale. Coarser SPIs amortise contract documentation overhead. Trip-wire (a) re-evaluates if SPI explosion occurs |
| Adapter layer | Cockburn: explicit adapters translate between port and implementation | OLS: NestJS services directly implement the SPI interface (no explicit adapter object) | Adapter ceremony saved — NestJS DI is the adapter mechanism. Same pattern works because the SPI interface IS the port, and the service IS the adapter — fused at the type level |
| Domain events | Evans: events carry minimal payload, scoped to bounded context | OLS: events are minimal (entity id + context) — but bounded-context boundary is module = service boundary | Direct adoption with module-as-bounded-context simplification (OLS doesn't formally model sub-context decomposition) |
| Published Language format | DDD doesn't prescribe a format (JSON Schema, ProtoBuf, OpenAPI, prose, ...) | OLS uses markdown prose in [`docs/reference/modules.md`](../../../docs/reference/modules.md) | Markdown is human-readable + diffable in PR review; OpenAPI is generated separately via Orval ([AgDR-0080](../AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) for the HTTP contract; SPI contract is module-internal so markdown is sufficient |
| Command/Query separation | CQRS (Greg Young): strict separation Command vs Query buses | OLS: Query SPIs documented; commands typically via HTTP controllers (no formal Command SPI) | OLS team scale + use case complexity don't justify CQRS ceremony. Trip-wire (b) adds CommandSPI naming if cross-module commands emerge |
| Service discovery | Java SPI: `META-INF/services/` files + runtime ServiceLoader | OLS: NestJS DI tokens (compile-time module imports) | NestJS DI is the canonical TS/NestJS service-discovery mechanism; the Java `META-INF/services/` plugin-loading flavour is unnecessary for in-process monolith |

## Artifacts

- This AgDR
- [Wikipedia — Hexagonal architecture (Alistair Cockburn)](https://en.wikipedia.org/wiki/Hexagonal_architecture_(software)) — community-repo SourceTier — primary baseline for ports & adapters
- [Wikipedia — Domain-driven design (Eric Evans)](https://en.wikipedia.org/wiki/Domain-driven_design) — community-repo SourceTier — Context Mapping, Published Language, Open Host Service, Domain Events
- [Oracle Java SE Tutorial — Java Sound SPI](https://docs.oracle.com/javase/tutorial/sound/SPI-intro.html) — vendor-docs SourceTier — Java SPI naming convention + service-discovery mechanism
- [Cockburn — Hexagonal Architecture original article](https://alistair.cockburn.us/hexagonal-architecture/) — personal-blog SourceTier — Cockburn's original write-up
- [Greg Young — CQRS Documents](https://cqrs.files.wordpress.com/2010/11/cqrs_documents.pdf) — independent-press SourceTier — Command Query Responsibility Segregation (Option E baseline)
- Code surface this AgDR governs:
  - [`docs/reference/modules.md`](../../../docs/reference/modules.md) — canonical config (verification_config); inter-module Published Language
  - [`apps/web/src/lib/event-bus.ts`](../../../apps/web/src/lib/event-bus.ts) + [`event-bus.test.ts`](../../../apps/web/src/lib/event-bus.test.ts) — typed frontend event bus
  - [`apps/web/src/hooks/use-module-event.ts`](../../../apps/web/src/hooks/use-module-event.ts) — React hook integrating with event bus
  - Backend NestJS service files implementing each `XxxQuerySPI`
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0067](../AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) — NestJS module structure (orthogonal: this AgDR documents the inter-module contract layered on top)
  - [AgDR-0080](../AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md) — OpenAPI as the external HTTP contract (this AgDR is internal SPI contract)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — registry pattern (SPI consumption composes with it)
  - [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) — `OrganizationQuerySPI` exposed surface
  - [AgDR-LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) — emits cross-module events (annotations / favorites / etc.)
  - [AgDR-LOCAL-0010](AgDR-LOCAL-0010-lims-quality-stack-validation-oos-sop.md) — `ValidationSubmittedEvent`, `OosRaisedEvent`
  - [AgDR-LOCAL-0011](AgDR-LOCAL-0011-eln-notebook-lifecycle.md) — `EntrySignedEvent`, `EntryInReviewEvent`
  - Future P1-7 — `NotificationProvider` SPI shape