---
id: AgDR-0049
timestamp: 2026-05-06T10:00:00Z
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
    config: templates/frontend/apps/web/src/lib/queryClient.ts
    sha256: bdc13d019cd0166252d2bb995691f2e1c40ce10f9b9baf44ace1498061c67d8b
---

# TanStack Query (v5+) as the React server-state management library

> In the context of a React 19 paved-road needing server-state management, where TanStack Query v5+ is server-state library, I decided TanStack Query as server-state library, to achieve declarative server-state with built-in caching and refetching, accepting Query's learning curve vs simpler fetch-based approaches.

## Context

- **Frontend stack already fixed**: React 19 + TypeScript strict + Vite + Tailwind v4 + React Router 7 SPA + shadcn/ui ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)) + react-hook-form ([AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md)) + Zod ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)).
- **Backend stack already fixed**: NestJS + Express + Prisma + PostgreSQL + REST API with OpenAPI generated from Zod schemas via `nestjs-zod` ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)).
- **Use cases for server-state management on the paved road**:
 - Cache GET responses (avoid duplicate fetches across components)
 - Automatic refetch on window focus / network reconnect (SaaS UX expectation)
 - Optimistic UI for mutations (POST/PUT/DELETE feel instant, rollback on error)
 - Infinite scroll lists (paginated data with `useInfiniteQuery`)
 - Dependent queries (query B depends on result of query A — `enabled: !!queryAResult`)
 - Prefetching (load data before user navigates — `queryClient.prefetchQuery`)
 - Request deduplication (multiple components asking for same data → single network call)
 - Mutations with cache invalidation (POST/PUT triggers refetch of related queries)
- **Why a server-state library is non-negotiable**:
 - Manual `useState` + `useEffect` reinvents cache, dedup, refetch, retry, optimistic — known anti-pattern (State of React 2025 lists "caching issues" 24% and "boilerplate" 15% as top data-loading pain points specifically caused by hand-rolled solutions per [Strapi recap](https://strapi.io/blog/state-of-react-2025-key-takeaways))
 - Server state ≠ client state: they have different lifecycle (server state is remote, asynchronous, owned by another process; client state is local, synchronous, owned by app)
 - Modern SPA UX (refetch on focus, optimistic mutations) requires sophisticated cache management
- **2026 empirical adoption data** (npm + State of React + GitHub):
 - **`@tanstack/react-query`** v5: ~12M weekly npm downloads, ~49.3k GitHub stars, ~717k dependent repos, **68% usage in State of React 2025** (3,760 respondents Nov 2025-Jan 2026), 42% positive sentiment, 1% negative — top of data-loading category
 - **`swr`** (Vercel): ~4.9M weekly npm downloads, ~32.4k GitHub stars, plateauing adoption
 - **`@apollo/client`** v4: ~3,000 dependent npm projects (GraphQL niche only)
 - **`@reduxjs/toolkit`** RTK Query: ~5.4M-18.8M weekly downloads (most is core Redux, not RTK Query)
 - **State of React 2025 survey**: TanStack Query named the year's main gainer in data-loading category ([The Register Feb 2026 coverage](https://www.theregister.com/2026/02/17/react_survey_shows_tanstack_gains/))
- **Why every alternative was eliminated**:
 - **SWR (Vercel)**: solid but loses on (a) **no first-party devtools** — productivity hit for B2B SaaS debugging stale cache states; (b) **mutation/optimistic story is thinner** vs TanStack's `onMutate` + variables-based pattern; (c) **infinite queries less ergonomic** via `useSWRInfinite` vs TanStack's `useInfiniteQuery`; (d) **TypeScript inference shallower** than TanStack's `queryOptions` + tagged keys; (e) **Suspense flagged as still-experimental** in SWR docs vs TanStack's stable `useSuspenseQuery`. Bundle advantage (4 KB vs 13 KB) is real but negligible vs app + React + shadcn dwarfing it
 - **Apollo Client v4**: requires GraphQL backend → eliminates by REST decision in [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md). Adopting Apollo without GraphQL = irrational overhead
 - **RTK Query**: requires Redux Toolkit which we don't have; pulling Redux just for cache = wrong-sized; Suspense still **experimental in 2026** per [issue #1574](https://github.com/reduxjs/redux-toolkit/issues/1574), [issue #3517](https://github.com/reduxjs/redux-toolkit/issues/3517)
 - **Custom fetch + React state**: reinvents dedup, focus refetch, cache invalidation, optimistic rollback, infinite pagination — all of which TanStack Query gives in MIT bytes. Disqualified for "best/standard" criterion per user requirement
 - **TanStack Start / Next.js fetch cache**: framework-level cache, N/A for SPA-only ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md))
- **TanStack Query v5 specific advantages 2026**:
 - **`queryOptions` helper** for shared types between queries and mutations
 - **Tagged query keys** with `InferDataFromTag` on `getQueryData`
 - **Stable Suspense hooks**: `useSuspenseQuery`, `useSuspenseInfiniteQuery`, `useSuspenseQueries`
 - **DevTools v5 rewrite** with cache inline-editing + light mode
 - **`experimental_createPersister`** for opt-in offline persistence
 - **React 19 sibling-waterfall trap documented** by tkdodo with the `useSuspenseQueries` mitigation pattern
- **orval + TanStack Query plugin** ([orval.dev](https://orval.dev/)): generates fully-typed `useQuery` / `useMutation` hooks directly from the NestJS OpenAPI spec → eliminates the hand-written wrapper boilerplate. Pairs perfectly with our [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) Zod-driven OpenAPI decision = single source of truth from Zod schema to typed React hooks. The OpenAPI → TS client codegen is fixed separately by [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md).
- 2026 ecosystem signals (cross-checked):
 - TanStack Query v5.x active, release May 2026, MIT, Tanner Linsley + community maintenance
 - orval actively shipping OpenAPI codegen plugins for the TanStack ecosystem
 - alternative codegen: **Kubb** ([github.com/kubb-labs/kubb](https://github.com/kubb-labs/kubb)) and **`@hey-api/openapi-ts`** ([heyapi.dev](https://heyapi.dev/)) — also produce TanStack Query hooks; per [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md), hey-api is the documented post-1.0 migration target if it stabilises
- **Bus factor explicit honest assessment**: Tanner Linsley went full-time OSS in 2023, **TanStack now has 16 corporate partners** (Cloudflare, Netlify, etc. per [State of TanStack 2 Years](https://tanstack.com/blog/tanstack-2-years)) — healthier than most React-ecosystem libs but still anchored on one human's salary. **Healthier bus factor than Zustand/Jotai/Valtio** (Daishi Kato solo, no confirmed corporate sponsor — see [AgDR-0050](AgDR-0050-zustand-as-client-state-library.md)).
- **Documented production cache footguns**:
 - **GC leak** when last observer unmounts mid-fetch — [issue #2946](https://github.com/TanStack/query/issues/2946); mitigation: avoid query-fetching components that rapidly mount/unmount; enable `gcTime: 0` on transient queries
 - **`invalidateQueries` does not touch infinite caches by default** — [issue #5648](https://github.com/TanStack/query/issues/5648); mitigation: use `invalidateQueries({ refetchType: 'all' })` for infinite queries explicitly
 - **Disabled queries fire post-invalidation** — [issue #648](https://github.com/TanStack/query/issues/648); mitigation: be explicit about `enabled` flag interaction with `invalidateQueries`
 - **`refetchOnWindowFocus` storm** when user opens many tabs — mitigation: increase `staleTime` or set `refetchOnWindowFocus: 'always'` only on critical queries
- **Hidden architectural alternative explicitly considered**: **RR7 loaders + `openapi-fetch` standalone**
 - React Router 7 ([AgDR-0044](AgDR-0044-react-router-7-as-client-router.md)) ships `loader`/`action` primitives that cover **80% of typical B2B CRUD server-state needs**: parallel fetching without Suspense waterfall, automatic revalidation on navigation, built-in pending/error states, declarative data dependencies tied to routes
 - **`openapi-fetch`** ([openapi-ts.dev/openapi-fetch/](https://openapi-ts.dev/openapi-fetch/)) is a 6 KB, zero-runtime typed client that consumes our OpenAPI spec ([AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)) → end-to-end type safety with much smaller surface than TanStack Query
 - **Adversarial recommendation (paraphrased)**: *"default to RR7 loaders + openapi-fetch, opt into TanStack Query per-feature where you genuinely need cache/background sync (notifications, dashboards, real-time lists)"*
 - **Why we still default to TanStack Query** despite this argument: (a) cache invalidation across non-route mutations (e.g. WebSocket-driven updates) is awkward with RR7 loaders alone; (b) optimistic UI with rollback is much cleaner in TanStack Query than RR7 actions; (c) AI tooling (v0, Claude, ChatGPT) outputs TanStack Query directly; (d) OLS continuity (OLS uses `@tanstack/react-query`); (e) RR7 loaders cover route-bound reads, not the long-lived cross-component state cache that TanStack Query provides
 - **Pattern accepted**: paved-road default = TanStack Query; **RR7 loaders + openapi-fetch is a documented complement** for route-bound reads where TanStack Query would be overkill (e.g. simple "load users list on `/users` route" — use RR7 loader; "background-refetch user notifications across all routes" — use TanStack Query)

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@tanstack/react-query` v5+** | 2026 empirical industry standard (12M weekly npm dl, 68% State of React 2025 usage); best-in-class TypeScript (`queryOptions` + tagged keys); React 19 + Suspense first-class (stable `useSuspenseQuery` family); first-party devtools (cache inline-editing); MIT/OSI; full feature coverage (cache/refetch/optimistic/infinite/dependent/prefetch/dedup); pairs with orval codegen for OpenAPI → typed hooks (per AgDR-0080); OLS continuity | Bundle ~13-16 KB gz (vs SWR ~4 KB — negligible at our app size); React 19 sibling-waterfall trap requires `useSuspenseQueries` pattern (documented); persistence is opt-in via `experimental_createPersister` |
| SWR (Vercel) | Smaller bundle ~4-5 KB; Vercel-backed; mature | **No first-party devtools**; thinner mutation/optimistic story; less ergonomic infinite queries; shallower TS inference; Suspense flagged experimental; plateauing adoption (4.9M weekly dl vs TanStack's 12M) |
| Apollo Client v4 | Mature, deep GraphQL ecosystem | Requires GraphQL backend → conflicts with our REST decision ([AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)); adopting Apollo without GraphQL = irrational overhead |
| RTK Query | Tight Redux integration; OpenAPI codegen via `@rtk-query/codegen-openapi` | Requires Redux Toolkit which we don't have; pulling Redux just for cache = wrong-sized; Suspense **still experimental in 2026** per multiple open issues |
| Custom fetch + useState/useEffect | Zero dependency | Reinvents cache, dedup, refetch, optimistic rollback, infinite pagination — disqualified for "best/standard" criterion; State of React 2025 lists "caching issues" + "boilerplate" as top data-loading pain points caused by hand-rolled solutions |
| Framework-level (Next.js fetch cache, TanStack Start) | Best DX with framework-native | N/A — we're SPA-only ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)) |
| `react-query-firebase` / Supabase JS client built-in cache | Vendor-specific | Not applicable to our self-hosted NestJS REST API |

## Decision

Chosen: **`@tanstack/react-query` v5+** as the React server-state management library, with **orval's `@tanstack/react-query` plugin** (per [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) to generate fully-typed hooks from the NestJS OpenAPI spec, because (1) **2026 empirical industry standard** — 12M weekly npm downloads (~2.4× SWR's 4.9M), 49.3k GitHub stars, **68% usage in State of React 2025 survey** (3,760 respondents) with 42% positive vs 1% negative sentiment, named the year's main gainer in data-loading category; (2) **best-in-class TypeScript inference paired with our REST+OpenAPI stack** — `queryOptions` helper + tagged query keys + `InferDataFromTag` on `getQueryData`, plus orval's TanStack Query plugin generates fully-typed hooks directly from NestJS OpenAPI spec → end-to-end type safety: Zod schema ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) → NestJS DTO ([AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)) → OpenAPI spec → TanStack Query typed hooks → React component; (3) **MIT / OSI clean licence**; (4) **React 19 + Suspense first-class** (stable `useSuspenseQuery`, `useSuspenseInfiniteQuery`, `useSuspenseQueries`) with documented sibling-waterfall mitigation pattern; (5) **first-party devtools** with cache inline-editing essential for B2B SaaS debugging stale cache; (6) **full feature coverage** (cache + automatic refetch on focus/reconnect + optimistic mutations + infinite queries + dependent queries + prefetching + request deduplication + retry-with-backoff + structural sharing + offline persistence opt-in); (7) **SWR eliminated** by no first-party devtools + thinner mutation story + less ergonomic infinite queries + shallower TS + experimental Suspense + plateauing adoption; (8) **Apollo Client eliminated** by REST-not-GraphQL stack constraint; (9) **RTK Query eliminated** by no-Redux constraint + experimental Suspense; (10) **custom fetch eliminated** by reinventing primitives at no bundle savings; (11) **trade-offs accepted**: ~13-16 KB bundle (negligible vs app size), React 19 sibling-waterfall trap (mitigated by paved-road conventions referencing tkdodo's pattern), persistence opt-in (matches our B2B SaaS MVP — offline UX is a future feature).

This AgDR fixes the **React server-state management library** (`@tanstack/react-query` v5+); the **OpenAPI → typed hooks codegen** is fixed by [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md) (orval's TanStack Query plugin). Detailed configuration (default `staleTime`, `gcTime`, retry strategy, error boundaries, query key conventions, mutation invalidation patterns, prefetching strategies, devtools mounting in dev only) follows the **official TanStack Query documentation** + **orval documentation** at implementation time.

## Consequences

- All paved-road frontend projects use **`@tanstack/react-query`** (current stable major v5.x line) as the canonical server-state management library, with **`@tanstack/react-query-devtools`** mounted in development.
- All paved-road projects use **orval's `@tanstack/react-query` plugin** ([orval.dev](https://orval.dev/), per [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) to generate fully-typed `useQuery` / `useMutation` hooks from the NestJS OpenAPI spec exported by `nestjs-zod` ([AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md)). Generation runs in CI (`pnpm api:generate` script) on backend changes.
- **QueryClient default config** (paved-road baseline, tunable per project):
 ```ts
 new QueryClient({
 defaultOptions: {
 queries: {
 staleTime: 5 * 60 * 1000, // 5min — OLS pattern, matches OLS
 gcTime: 10 * 60 * 1000, // 10min cache retention after no observers
 retry: 1, // OLS pattern — fail fast, surface errors quickly
 refetchOnWindowFocus: true,
 refetchOnReconnect: true,
 },
 mutations: {
 retry: 0, // mutations should not auto-retry (idempotency not guaranteed)
 },
 },
 });
 ```
- **Query key convention**: tagged + tenant-scoped per the authenticated Passport context ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) — `[tag, tenantId, resource,...filters]` (e.g. `['users', tenantId, 'list', { active: true }]`). RGPD: invalidating user data on Article 17 deletion = `queryClient.invalidateQueries({ queryKey: ['users', tenantId, userId] })`.
- **Mutation pattern**:
 - Optimistic updates via `onMutate` for low-risk mutations (likes, toggles, sorts)
 - Conservative refetch-after-success for high-stakes mutations (payments, deletes)
 - All mutations invalidate related query keys via `queryClient.invalidateQueries({ queryKey })`
- **Suspense pattern** (React 19 first-class):
 - `useSuspenseQuery` for required data — wrapped in `<Suspense fallback={<Skeleton />}>`
 - `useSuspenseQueries` (plural) for sibling queries to avoid React 19 waterfall trap (per [tkdodo's blog](https://tkdodo.eu/blog/react-19-and-suspense-a-drama-in-3-acts))
 - `useQuery` (non-suspense) for optional data (e.g. nice-to-have side panels)
- **Error handling**: Error Boundary wraps suspense blocks; `<QueryErrorResetBoundary>` for retry UX; structured logging via `pino` to backend logs ([AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) for production debugging.
- **DevTools**: `@tanstack/react-query-devtools` mounted in dev only via `import.meta.env.DEV`. Includes cache inline-editing for fast iteration.
- **Persistence (opt-in)**: `experimental_createPersister` available for projects needing offline support — not enabled by default on paved-road template.
- **Mandatory pattern: NO direct `fetch` / `axios` calls** in components. All HTTP through TanStack Query hooks generated by orval (per [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)). Direct `fetch` allowed only in service workers, OAuth callbacks, file uploads.
- **Pair with React Hook Form**: form submissions trigger TanStack Query mutations via `useMutation`; mutation success invalidates queries; mutation error maps to `form.setError` via `@hookform/resolvers` ([AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md)).
- **OLS continuity**: OLS uses `@tanstack/react-query ^5.99.2` with `staleTime: 5min`, `retry: 1`, dedicated vendor chunk in Vite. Paved road formalizes the existing OLS configuration as the canonical default.
- **Detailed configuration** follows the **official TanStack Query documentation** + **orval documentation** at implementation time.
- **Re-evaluation triggers** for moving away from TanStack Query:
 - **Backend pivots to GraphQL** → re-evaluate Apollo Client v4 vs urql vs TanStack Query + `graphql-request`
 - **TanStack Query maintenance signal degrades** (no release for >6 months on the [releases page](https://github.com/tanstack/query/releases), or Tanner Linsley publicly steps back without successor among the 16 corporate partners)
 - **License changes away from MIT** (watch the [LICENSE file](https://github.com/TanStack/query/blob/main/LICENSE))
 - **React 19+ ships first-party data-fetching primitives** (`use(promise)` + cache) mature enough to make a third-party cache redundant — currently not the case per State of React 2025; React 19's `use` + `cache` are SCOPED TO RENDER CYCLE, not cross-component long-lived cache, and have documented infinite-suspend-loop edge cases ([DEV community](https://dev.to/whoffagents/react-19-use-hook-in-production-suspense-data-fetching-without-useeffect-mb5))
 - **A team member arrives with deep Redux experience** AND the app gains substantial client-side derived/global state → consider RTK + RTK Query coherence
 - **Bundle budget on a critical surface drops below ~30 KB JS** — SWR on that surface only could be justified
 - **orval stalls** → migrate codegen to Kubb or `@hey-api/openapi-ts` (both produce TanStack Query hooks too); the codegen choice itself is governed by [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md), whose documented trip wire is migrating to `@hey-api/openapi-ts` once it ships 1.0 stable + a 3-month soak
 - **The cache-footgun cluster (#2946 / #5648 / #648) becomes a recurring 3am incident pattern** despite mitigations → reconsider RR7 loaders + openapi-fetch as primary, scope TanStack Query to specific cache-needing features only (the risk-paranoid pattern)
- **Migration path** if superseded: TanStack Query hooks are generated by orval from OpenAPI → migration to SWR or another lib = swap codegen plugin (orval supports an SWR client mode too) + update QueryClient → useSWRConfig wrapper. Bounded migration, days per project.

## Baseline & Deviations

**Baseline:** [TanStack Query v5 documentation](https://tanstack.com/query/v5/docs/framework/react/overview) + [orval TanStack Query client mode](https://orval.dev/guides/react-query) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512175210/https://tanstack.com/query/v5/docs/framework/react/overview
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `QueryClient` defaults | TanStack docs use library defaults (`staleTime: 0`, `retry: 3`) | `staleTime: 5min`, `gcTime: 10min`, `retry: 1`, mutations `retry: 0` | OLS production-tested defaults; `retry: 1` fails fast for B2B SaaS error surfacing; mutations not idempotent so retry forbidden |
| Query key shape | TanStack docs propose flat arrays without prescribed tenant scoping | Mandatory tagged + tenant-scoped keys `[tag, tenantId, resource,...filters]` | RGPD Article 17 invalidation requires deterministic key shape; multi-tenant B2B SaaS needs tenant axis built-in to prevent cross-tenant cache hits |
| Sibling queries under Suspense | `useSuspenseQuery` documented as the React 19 first-class path; sibling-waterfall trap not flagged in main docs | Mandatory `useSuspenseQueries` (plural) for sibling reads to avoid React 19 waterfall | tkdodo's "React 19 and Suspense" blog documents the waterfall trap; vendor docs are silent on the mitigation |
| HTTP client | TanStack is HTTP-client-agnostic; docs leave `fetch`/`axios` to operator | Forbid direct `fetch`/`axios` in components; all HTTP via orval-generated hooks from NestJS OpenAPI spec (per AgDR-0080) | Single source of truth (Zod → NestJS DTO → OpenAPI → typed hooks) eliminates manual wrapper drift |
| Persistence | `experimental_createPersister` documented as opt-in | Disabled by default on paved-road template | B2B SaaS MVP does not require offline UX; opt-in per project when justified |

## Artifacts

- This AgDR
- TanStack Query GitHub (MIT, 49.3k stars): <https://github.com/TanStack/query>
- TanStack Query official site: <https://tanstack.com/query>
- TanStack Query LICENSE (MIT): <https://github.com/TanStack/query/blob/main/LICENSE>
- TanStack Query v5 announcement: <https://tanstack.com/blog/announcing-tanstack-query-v5>
- TanStack Query TypeScript guide (queryOptions, tagged keys): <https://tanstack.com/query/v5/docs/framework/react/typescript>
- TanStack Query Suspense guide (React 19 first-class): <https://tanstack.com/query/v5/docs/react/guides/suspense>
- TanStack Query Optimistic Updates guide: <https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates>
- orval TanStack Query client mode (OpenAPI → typed hooks, per AgDR-0080): <https://orval.dev/guides/react-query>
- State of React 2025 — Data Loading category (TanStack Query 68% usage): <https://2025.stateofreact.com/en-US/libraries/data-loading/>
- The Register Feb 2026 — TanStack named year's main gainer: <https://www.theregister.com/2026/02/17/react_survey_shows_tanstack_gains/>
- Strapi recap of State of React 2025 takeaways: <https://strapi.io/blog/state-of-react-2025-key-takeaways>
- TkDodo — React 19 and Suspense, a Drama in 3 Acts (sibling-waterfall mitigation): <https://tkdodo.eu/blog/react-19-and-suspense-a-drama-in-3-acts>
- TkDodo — You Might Not Need React Query (counter-argument-perspective from TanStack Query maintainer himself): <https://tkdodo.eu/blog/you-might-not-need-react-query>
- TanStack Query bus factor + corporate sponsorship status (16 partners): <https://tanstack.com/blog/tanstack-2-years>
- Documented TanStack Query production cache footguns (acknowledged honestly):
 - GC leak when last observer unmounts: <https://github.com/TanStack/query/issues/2946>
 - invalidateQueries doesn't touch infinite cache: <https://github.com/TanStack/query/issues/5648>
 - Disabled queries fire post-invalidation: <https://github.com/TanStack/query/issues/648>
 - useSuspenseQuery sibling-waterfall in React 19: <https://github.com/TanStack/query/discussions/8537>
- Hidden architectural alternative considered (RR7 loaders + openapi-fetch standalone):
 - openapi-fetch (6 KB zero-runtime typed client): <https://openapi-ts.dev/openapi-fetch/>
 - RR7 loaders pattern (route-bound data fetching): <https://reactrouter.com/start/data/route-object#loader>
- Duda post-mortem — "Why I will not use React Query in my next project" (real production migration story, weighed honestly): <https://medium.com/duda/what-i-learned-from-react-query-and-why-i-will-not-use-it-in-my-next-project-a459f3e91887>
- LogRocket — SWR vs TanStack Query comparison: <https://blog.logrocket.com/swr-vs-tanstack-query-react/>
- Ruan Martinelli — Type-safe TanStack Query with OpenAPI: <https://ruanmartinelli.com/blog/tanstack-query-openapi/>
- SWR (eliminated alternative): <https://github.com/vercel/swr>
- Apollo Client v4 (eliminated alternative — GraphQL only): <https://www.apollographql.com/blog/announcing-apollo-client-4-0>
- RTK Query Suspense issue (eliminated alternative — Suspense experimental): <https://github.com/reduxjs/redux-toolkit/issues/1574>
- orval (chosen codegen per AgDR-0080): <https://orval.dev/>
- Kubb (alternative codegen, fallback if orval stalls): <https://github.com/kubb-labs/kubb>
- `@hey-api/openapi-ts` (documented post-1.0 migration target per AgDR-0080): <https://heyapi.dev/>
- Related decisions: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS — backend REST + OpenAPI source), [AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod — schemas drive OpenAPI), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (REST + OpenAPI Zod-driven — codegen source), [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/ui), [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) (react-hook-form — pairs with TanStack Query mutations)
- OLS reference: OLS line 37 — OLS uses `@tanstack/react-query ^5.99.2` with `staleTime: 5min`, `retry: 1`, dedicated vendor chunk — paved road formalizes the existing OLS configuration as the canonical default
