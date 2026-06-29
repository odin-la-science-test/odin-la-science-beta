---
id: AgDR-0052
timestamp: 2026-05-08T02:00:00Z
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
    config: templates/frontend/apps/web/src/lib/apiClient.ts
    sha256: feda7792a67530d0114f08409d4e74c8e1820056fa672bb2462491498a923df8
---

# HTTP client — `@nestjs/axios` (backend) + native `fetch` + Zod (frontend) split

> In the context of a NestJS + React paved-road needing HTTP client choices, where @nestjs/axios is NestJS HTTP client and native fetch + Zod is the modern frontend choice, I decided @nestjs/axios backend + native fetch + Zod frontend as the HTTP client split, to achieve framework-native backend client plus modern frontend approach, accepting two-client maintenance.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Split: `@nestjs/axios` backend + native fetch + Zod frontend** | NestJS-org official; native fetch zero bundle; MSW native interception; supply-chain mitigation operational | Two libraries to maintain; isomorphic helper if shared types |
| Single axios both sides | Isomorphic, one library | Frontend bundle penalty (~40 KB gz vs Lighthouse budget); MSW requires axios-mock-adapter |
| Single native fetch both sides | Zero deps both sides | Backend lacks retry/interceptors ecosystem; @nestjs/axios documented path |
| ky frontend default | Built-in retry/hooks/timeout; 5 KB | Pre-paved-road v1 (use only after pattern repeated ≥3x) |
| ofetch (Nuxt-shaped) | Universal | Less verified adoption signal vs ky |
| zodios (higher-level) | RPC-style typed client | Over-engineered when AgDR-0075 OpenAPI Zod-driven covers contracts |
| node-fetch | Familiar legacy | Redundant Node 18+ native fetch |
| got | Mature Node HTTP | Node-only, no advantage |

## Decision

Adopt the following HTTP client stack (paved road v1) **because** verified NestJS official endorsement (`@nestjs/axios`) + native fetch zero-bundle frontend matches TanStack Query agnosticism + MSW native interception fidelity + March 2026 axios supply-chain incident mitigated operationally:

### 1. Backend: `@nestjs/axios` for all outbound HTTP

```typescript
// apps/api/src/billing/stripe.module.ts (per AgDR-0097)
@Module({
 imports: [
 HttpModule.registerAsync({
 inject: [SecretsService], // AgDR-0069 OVH Secret Manager
 useFactory: async (secrets: SecretsService) => ({
 baseURL: 'https://api.stripe.com', <!-- # agdr-skip-url-check -->
 headers: { Authorization: `Bearer ${await secrets.get('stripe/api_key')}` },
 timeout: 10_000,
 }),
 }),
 ],
 providers: [StripeService],
})
export class StripeModule {}
```

Per-vendor module pattern (Stripe / Bedrock / Mistral / Infomaniak / Pact) injects `HttpService` with vendor-specific interceptors for auth, retry (`axios-retry` plugin), and Zod response parsing.

### 2. Frontend: native `fetch` + Zod via helper

```typescript
// apps/web/src/lib/zod-fetch.ts (~30 lines, no dependency)
import type { ZodSchema } from 'zod';

export async function zodFetch<T>(
 url: string,
 schema: ZodSchema<T>,
 init?: RequestInit & { signal?: AbortSignal },
): Promise<T> {
 const response = await fetch(url, {
...init,
 signal: init?.signal ?? AbortSignal.timeout(10_000),
 });
 if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
 return schema.parse(await response.json());
}
```

Used inside TanStack Query `queryFn`:

```typescript
// apps/web/src/scenes/billing/api.ts
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { zodFetch } from '@/lib/zod-fetch';

const InvoiceSchema = z.object({ id: z.string(), amount: z.number() });

export function useInvoices() {
 return useQuery({
 queryKey: ['invoices'],
 queryFn: ({ signal }) => zodFetch('/v1/invoices', z.array(InvoiceSchema), { signal }),
 });
}
```

TanStack Query passes its `signal` to fetch — automatic cancellation when component unmounts.

### 3. Supply-chain hardening (post-March-2026 axios incident)

- **Exact-version pins** in `pnpm-lock.yaml` (no `^x.y.z` ranges in `dependencies`)
- **`npm audit signatures`** in CI (per AgDR-0107 Forgejo Actions) — SLSA provenance verification
- **`--ignore-scripts` default** for `pnpm install` in CI to prevent install-time RCE
- **Renovate** (per AgDR-0110) flags supply-chain security advisories with `:major-security` rule
- **TruffleHog** (per AgDR-0139) catches secrets if exfiltration attempted

### 4. Trip wires documented

- **ky frontend** (5 KB gz) if retry + hooks + base-URL pattern repeated ≥3 scenes — switch from inline `zodFetch` helper to ky-based wrapper
- **zodios** if RPC-style typed-client UX wanted (higher-level than zod-fetch contract layer)
- **`@nestjs/axios` plain Promise mode** via `firstValueFrom` if team not using RxJS for HTTP responses
- **Direct axios injection** bypassing HttpService Observables if RxJS friction outweighs DI benefit

## Consequences

### Token budget

McKinley innovation tokens spent: **0**. NestJS first-party module + Node.js native + Zod already adopted; zero new tool, zero new dependency frontend.

### Anti-patterns explicitly forbidden

- Single isomorphic library both sides (axios on frontend = bundle penalty; fetch on backend = ecosystem gap)
- `node-fetch` package import (Node 18+ native covers it)
- `got` (Node-only, no advantage over @nestjs/axios)
- axios on frontend without bundle budget exception
- `^x.y.z` version ranges on axios in `dependencies` (supply-chain risk post March 2026)
- `--ignore-scripts: false` without explicit per-install audit
- Mixing axios + fetch in same module (consistency)

## Baseline & Deviations

**Baseline:** [NestJS — HTTP module (`@nestjs/axios`)](https://docs.nestjs.com/techniques/http-module) + [Node.js — Using Fetch with Undici](https://nodejs.org/learn/getting-started/fetch) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20251114075910/https://docs.nestjs.com/techniques/http-module
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| HttpService API surface | NestJS docs show `HttpService` returning RxJS `Observable<T>` | Allow both Observable and `firstValueFrom` → Promise based on team preference; direct `axios` injection authorized when bypassing Observable adds clarity | RxJS friction is a per-team call; both patterns are documented |
| `HttpModule` registration | NestJS docs use `HttpModule.register({...})` static or `registerAsync` | Mandatory `registerAsync` with `inject: [SecretsService]` for any vendor needing secrets | Hard-coded base config can leak secrets and breaks AgDR-0069 OVH Secret Manager runtime fetch; async injection is the safe-by-default form |
| Dependency pinning | Node + axios docs use SemVer caret ranges | Exact pins in `pnpm-lock.yaml`; no `^x.y.z` in `dependencies` for axios | Mitigation for the March 2026 axios npm supply-chain compromise (Sapphire Sleet/UNC1069) |
| Install script execution | npm/pnpm default = run lifecycle scripts | `--ignore-scripts` default in CI installs | Defense-in-depth against install-time RCE post-axios incident |
| Provenance verification | `npm audit signatures` is opt-in | Mandatory CI step per AgDR-0107 | SLSA provenance verification surfaces malicious-publish events earlier |
| Frontend HTTP client | NestJS docs do not address frontend; Node fetch docs are server-side | Native `fetch` + Zod via ~30-line `zodFetch` helper inside TanStack Query `queryFn` | Zero bundle penalty (axios ~40 KB gz) per AgDR-0142 Lighthouse budget; MSW native fetch interception fidelity per AgDR-0114 |

## Artifacts

- Backend HTTP modules: `apps/api/src/<vendor>/<vendor>.module.ts` per vendor (Stripe, Bedrock, Mistral, Infomaniak, OVH Secret Manager, Pact)
- Frontend helper: `apps/web/src/lib/zod-fetch.ts`
- pnpm exact pins: `pnpm-lock.yaml`
- CI supply-chain: `.forgejo/workflows/ci.yml` step `pnpm audit signatures`

External sources:

- [NestJS — HTTP module (`@nestjs/axios`)](https://docs.nestjs.com/techniques/http-module)
- [@nestjs/axios npm](https://www.npmjs.com/package/@nestjs/axios)
- [nestjs/axios GitHub (NestJS-org official)](https://github.com/nestjs/axios)
- [TanStack Query — TypeScript docs (HTTP-agnostic)](https://tanstack.com/query/latest/docs/framework/react/typescript)
- [TanStack Query Discussion #2825 — Axios vs Fetch](https://github.com/TanStack/query/discussions/2825)
- [Node.js — Using Fetch with Undici (stable since v18)](https://nodejs.org/learn/getting-started/fetch)
- [nodejs/undici (Node official HTTP client)](https://github.com/nodejs/undici)
- [sindresorhus/ky (trip wire reference)](https://github.com/sindresorhus/ky)
- [zod-fetch (Matt Pocock)](https://github.com/mattpocock/zod-fetch)
- [zodios (trip wire reference)](https://github.com/ecyrbe/zodios)
- [ThoughtWorks Tech Radar — axios](https://www.thoughtworks.com/radar/tools/axios)
- [ThoughtWorks Tech Radar — Fetch](https://www.thoughtworks.com/en-us/radar/languages-and-frameworks/fetch)
- [Microsoft Security — Axios npm supply-chain compromise (April 2026)](https://www.microsoft.com/en-us/security/blog/2026/04/01/mitigating-the-axios-npm-supply-chain-compromise/)
- [CISA — Supply Chain Compromise Impacts Axios](https://www.cisa.gov/news-events/alerts/2026/04/20/supply-chain-compromise-impacts-axios-node-package-manager)
- [Google Cloud Threat Intelligence — UNC1069 / axios](https://cloud.google.com/blog/topics/threat-intelligence/north-korea-threat-actor-targets-axios-npm-package)
- [npm — audit signatures (SLSA provenance)](https://docs.npmjs.com/cli/v10/commands/npm-audit#description)
- [MSW (per AgDR-0114, native fetch interception)](https://mswjs.io/)
