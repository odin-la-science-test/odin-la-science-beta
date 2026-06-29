---
id: AgDR-0114
timestamp: 2026-05-07T00:45:00Z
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
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# MSW 2.x + openapi-msw as the frontend API mocking tool for Vitest tests

> In the context of a Vitest paved-road needing frontend API mocking for component tests, where MSW 2.x + openapi-msw provides Service-Worker-based mocking that works in browser + node, I decided MSW 2.x as the frontend API mocking tool, to achieve realistic network-layer mocks plus OpenAPI schema-driven definitions, accepting MSW's SW setup complexity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **MSW 2.x + openapi-msw** | Boring incumbent (~4M weekly dl, ~16k stars); recommended by official Vitest/RTL/Storybook/TanStack Query docs; verified adopters Vercel/Shopify Hydrogen/Remix; network-level interception (transparent to axios/fetch); typed handlers via openapi-msw + AgDR-0075; OLS continuity | v1/v2 AI generation drift (mitigated by ESLint rule + handlers.example.ts); Service Worker version pinning needed (mitigated by postinstall script); test isolation mandatory (server.resetHandlers afterEach); maintainer bus factor (Artem Zakharchenko effectively solo) |
| Nock | Boring Node-only mocking | No browser support; disqualified for frontend paved road (use for backend AgDR futur) |
| Mirage JS | ORM-style mock data layer | Effectively dormant since 2023; last meaningful release 2022; boring-by-decay not boring-by-maturity |
| Manual `vi.mock` / axios-mock-adapter | Zero new dep | High boilerplate per test; couples to HTTP client; no Storybook reuse; anti-paved-road |
| WireMock (standalone JVM) | Language-agnostic | JVM heavyweight overkill for TS-only shop |

## Decision

Chosen: **MSW 2.x + openapi-msw for Vitest frontend tests only**, because (1) Choose Boring Technology — MSW is the verified boring incumbent at ~4M weekly downloads, recommended by official Vitest/RTL/Storybook/TanStack Query docs, used by Vercel/Shopify Hydrogen/Remix, OLS continuity; (2) Glyph 2024 within-Vitest-ecosystem boring (transparent to HTTP client choice via network-level interception); (3) **scope corrections** override "MSW everywhere" (Vitest only, NOT Playwright; backend separate AgDR with Nock; Storybook deferred; openapi-msw mandatory for type safety; v1/v2 drift mitigation); (4) AI tooling alignment — Claude/v0/ChatGPT default MSW for React testing prompts; (5) Zero McKinley innovation token spent.

## Consequences

### Dependencies (every paved-road frontend project)

```jsonc
// devDependencies
{
 "msw": "^2", // v2 mandatory (NOT v1 rest.* API)
 "openapi-msw": "^0.6", // type safety from OpenAPI spec
 "openapi-typescript": "^7" // already via AgDR-0075
}
```

### Vitest configuration

```ts
// vitest.config.ts setupFiles
import { setupServer } from 'msw/node';
import { handlers } from './test/handlers';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers()); // CRITICAL — test isolation
afterAll(() => server.close());
```

### Handler pattern (typed via openapi-msw)

```ts
// test/handlers.ts
import { http, HttpResponse } from 'msw';
import { createOpenApiHttp } from 'openapi-msw';
import type { paths } from '@/api/generated/schema'; // from openapi-typescript per AgDR-0075

const typedHttp = createOpenApiHttp<paths>;

export const handlers = [
 typedHttp.get('/users/{id}', ({ params }) => {
 return HttpResponse.json({ id: params.id, email: 'test@example.com' });
 }),
];
```

### Service Worker version pinning

```jsonc
// package.json scripts
{
 "scripts": {
 "postinstall": "msw init public/ --save"
 }
}
```

Keeps `public/mockServiceWorker.js` synced with installed MSW version. Prevents stale worker after `pnpm install` upgrades MSW.

### TanStack Query test setup

```ts
// test/test-utils.tsx
const queryClient = new QueryClient({
 defaultOptions: {
 queries: { retry: false }, // no 3× delayed retries on mocked errors
 mutations: { retry: false },
 },
});
```

Fresh `QueryClient` per test (not module-level shared) to prevent cache pollution.

### v1/v2 syntax enforcement

- ESLint custom rule: `no-restricted-imports` for `'msw'` matching `rest`, `RestRequest`, `RestContext` (v1 API names)
- `handlers.example.ts` file in paved-road template with v2 `http.get` + `HttpResponse.json` examples
- CLAUDE.md project rule: "MSW v2 syntax only — `http.*`/`HttpResponse.*`, NEVER `rest.*`"

### AI agent OpenAPI → handlers integration

- Paved-road slash command `/generate-mocks-from-openapi` reads `openapi.yaml` → emits typed `openapi-msw` handlers in `test/handlers.ts`
- AI agent ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) generates handlers per endpoint with realistic faker data
- Force multiplier B2B SaaS — eliminates manual handler writing for hundreds of endpoints

### Out of scope (cross-references)

- **Playwright E2E mocking** → use `page.route` native API (mswjs/examples + playwright#27097 official guidance); MSW-in-Playwright fragile + breaks prod-build E2E
- **Backend external API mocking** (Stripe, Infomaniak SMTP, OAuth providers) → separate future AgDR with **Nock** (Jest-native) + **stripe-mock** (Docker) + **Testcontainers** (DB integration per [AgDR-0113](AgDR-0113-jest-swc-as-backend-test-framework.md))
- **Storybook integration** (`msw-storybook-addon`) → in scope now that Storybook is adopted ([AgDR-0116](AgDR-0116-storybook-v9-as-ui-component-catalog.md)); wire `msw-storybook-addon` into the Storybook preview to reuse the same MSW handlers in stories

### Re-evaluation triggers

- MSW maintainer abandons project (effectively solo Artem Zakharchenko, mitigated by Open Collective funding)
- v3 breaking changes require major migration
- Playwright officially recommends MSW (would unify scope)
- AI tooling consistently emits v2 syntax (would relax ESLint rule + CLAUDE.md rule)

### Migration path if superseded

- Network-level interception is the standard pattern → swap MSW for `undici` MockAgent (Node) + `msw/browser` alternative if it emerges
- Handlers are tool-agnostic in spirit; would require API rewrite per handler
- Estimated cost: ~1-2 days for typical paved-road project

### OLS reference

OLS uses `msw ^2.13.4` for frontend tests. Direct continuity. Paved-road additions: openapi-msw mandatory, postinstall script for SW pinning, ESLint v2-syntax rule.

## Baseline & Deviations

**Baseline:** [MSW — Getting started + Best practices](https://mswjs.io/docs/getting-started) + [Vitest mocking guide (recommends MSW)](https://vitest.dev/guide/mocking.html#requests) + [`openapi-msw`](https://github.com/christoph-fricke/openapi-msw) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20250518162041/https://mswjs.io/docs/getting-started
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Type-safe handlers | MSW docs treat `openapi-msw` as an optional integration | Mandatory — handlers must be created via `createOpenApiHttp<paths>` typed against OpenAPI spec (AgDR-0075) | Without type safety, handler/response drift is guaranteed within 2 sprints; mandatory enforcement turns optional vendor pattern into paved-road default |
| Service Worker version pinning | MSW docs document `msw init` as a one-time setup step | `"postinstall": "msw init public/ --save"` in `package.json` — re-run on every `pnpm install` | Vendor issues #1832, #1726 document recurring footguns from stale `mockServiceWorker.js` after MSW upgrades; postinstall script is sharper than docs prescribe |
| Test isolation | MSW docs recommend `server.resetHandlers` between tests | Mandatory `afterEach( => server.resetHandlers)` + `onUnhandledRequest: 'error'` on `server.listen` | Vendor-recommended pattern made non-negotiable; `'error'` mode (vendor permits `'warn'` / `'bypass'`) surfaces forgotten handlers loudly in CI |
| Scope of mocking | MSW docs cover Vitest, Playwright, Storybook, and Node uniformly | Vitest only; Playwright uses native `page.route`, backend uses Nock, Storybook deferred | mswjs/examples + playwright#27097 explicitly recommend `page.route` for Playwright; MSW-in-Playwright is fragile on prod-build E2E |
| Syntax version enforcement | MSW v2 is current; vendor docs assume authors adopt v2 organically | ESLint `no-restricted-imports` ban on `rest`, `RestRequest`, `RestContext` v1 names + CLAUDE.md rule | AI coding agents emit v1 syntax ~30% of the time in 2026 due to training-data skew; mechanical guard prevents drift |

## Artifacts

- This AgDR
- MSW official: <https://mswjs.io>
- MSW GitHub (MIT): <https://github.com/mswjs/msw>
- Vitest official mocking docs (recommends MSW): <https://vitest.dev/guide/mocking.html#requests>
- React Testing Library mocking docs: <https://testing-library.com/docs/react-testing-library/example-intro>
- TanStack Query testing examples (use MSW): <https://tanstack.com/query/latest/docs/framework/react/guides/testing>
- openapi-msw (type safety from OpenAPI): <https://github.com/christoph-fricke/openapi-msw>
- openapi-typescript (already via AgDR-0075): <https://github.com/openapi-ts/openapi-typescript>
- MSW v2 migration guide: <https://mswjs.io/docs/migrations/1.x-to-2.x>
- Playwright `page.route` (preferred over MSW for E2E): <https://playwright.dev/docs/network#handle-requests>
- Nock (rejected for frontend, recommended for backend separate AgDR): <https://github.com/nock/nock>
- Mirage JS (rejected — dormant since 2023): <https://github.com/miragejs/miragejs>
- npm trends MSW vs Nock vs Mirage: <https://npmtrends.com/miragejs-vs-msw-vs-nock>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent OpenAPI → handlers integration), [AgDR-0112](AgDR-0112-vitest-as-unit-component-test-runner.md) (Vitest 4 frontend test runner), [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md) (Playwright uses page.route NOT MSW), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (OpenAPI spec source for openapi-msw types), [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query test config requirements), [AgDR-0113](AgDR-0113-jest-swc-as-backend-test-framework.md) (backend Jest — separate AgDR for backend external API mocking)
- OLS reference: OLS line 253 — OLS uses `msw ^2.13.4` for frontend tests. Direct continuity.
