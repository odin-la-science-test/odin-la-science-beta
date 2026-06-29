// Orval config — AgDR-0080 (Orval as OpenAPI → TypeScript client codegen).
//
// `httpClient: 'axios'` here is purely orval's *codegen-shape* selector: it makes
// generated operations call the mutator with a single config object
// (`{ url, method, data, params, signal, … }`) and return the UNWRAPPED body `T`.
// It does NOT pull in axios — the generated files import only `orvalMutator`, and
// OLS's mutator fulfils every call with native `fetch` (AgDR-0052: zero axios in
// the bundle; the dependency is removed from package.json). The OLS fetch client's
// interceptors (httpOnly auth cookies, 401 refresh-and-retry, network retry,
// ApiError transform) are inherited via that mutator.
//
// We deliberately do NOT use `httpClient: 'fetch'`: orval's fetch client wraps every
// response in a `{ data, status, headers }` discriminated union, which would force a
// rewrite of every hook consumer + the orvalCrudApi/orvalModuleApi adapters (which
// expect the unwrapped `T`) for zero runtime benefit.
import { defineConfig } from 'orval';

export default defineConfig({
  api: {
    input: {
      // Truthful contract committed by `pnpm --filter @ols/api openapi:generate`.
      target: '../api/docs/openapi.json',
    },
    output: {
      mode: 'tags-split',
      target: 'src/api/generated',
      schemas: 'src/api/generated/schemas',
      client: 'react-query',
      httpClient: 'axios',
      prettier: true,
      override: {
        // NOTE: the paved-road template sets `useDates: true`, but with a custom
        // mutator orval emits NO date transform — the mutator returns the raw JSON
        // body. The API serialises dates as ISO strings, so `useDates` would type
        // `createdAt`/`updatedAt`/… as `Date` while runtime delivers `string` (a
        // latent crash: `x.createdAt.getTime()` is not a function). Omitting it
        // keeps date fields truthfully typed as `string`.
        query: {
          useQuery: true,
          useInfinite: false,
          signal: true,
        },
        mutator: {
          path: './src/api/orval-mutator.ts',
          name: 'orvalMutator',
        },
      },
    },
    hooks: {
      afterAllFilesWrite: 'prettier --write src/api/generated',
    },
  },
});
