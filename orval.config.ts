// Canonical Orval config — AgDR-0080 (Orval as OpenAPI → TypeScript client codegen).
// Source: NestJS-served OpenAPI document. Target: type-safe client + TanStack Query
// hooks bundle consumed by apps/web.
import { defineConfig } from 'orval';

export default defineConfig({
  api: {
    input: {
      target: process.env.OPENAPI_SPEC ?? 'apps/api/openapi.json',
    },
    output: {
      mode: 'tags-split',
      target: 'apps/web/src/api/generated',
      schemas: 'apps/web/src/api/generated/schemas',
      client: 'react-query',
      httpClient: 'fetch',
      prettier: true,
      override: {
        useDates: true,
        query: {
          useQuery: true,
          useInfinite: false,
          signal: true,
        },
      },
    },
    hooks: {
      afterAllFilesWrite: 'pnpm prettier --write apps/web/src/api/generated',
    },
  },
});
