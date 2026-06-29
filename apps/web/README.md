# OLS Frontend

React frontend for the **Odin La Science** platform.

## Stack

- **Runtime** : Vite 8 + React 19 + TypeScript (strict)
- **Styling** : Tailwind CSS v4 + shadcn/ui (Radix primitives)
- **State** : Zustand (client), TanStack React Query (server)
- **Forms** : React Hook Form + Zod
- **Animations** : Motion (`motion/react`)
- **Icons** : Lucide React
- **i18n** : react-i18next (FR/EN)
- **Tour guide** : driver.js (interactive guided tour of modules)
- **Tests** : Vitest + Testing Library (unit/integration), Playwright (E2E)

## Prerequisites

This package is part of a **pnpm + Turborepo** monorepo — install from the repo root with `pnpm install`, never `npm install` (a single lockfile is mandated, AgDR-0019).

- Node.js 24+
- OLS backend running (the dev proxy targets `http://127.0.0.1:8081`)

## Start

```bash
pnpm install   # from the repo root (single workspace install)
pnpm dev       # Dev server (port 3000, proxy /api to 127.0.0.1:8081)
```

## Commands

```bash
pnpm dev               # Dev server
pnpm build             # TypeScript check + Vite build
pnpm lint              # ESLint (--max-warnings=0)
pnpm lint:fix          # ESLint with --fix (fixes imports, etc.)
pnpm typecheck         # TypeScript check without build (tsc --noEmit)
pnpm format            # Prettier — format code
pnpm format:check      # Prettier — check formatting (CI)
pnpm test              # Vitest (watch mode)
pnpm test:coverage     # Vitest with V8 coverage
pnpm test:e2e          # Playwright E2E
pnpm test:e2e:ui       # Playwright E2E (interactive mode)
pnpm i18n:extract      # Extract translations to public/locales/<lng>/common.json
```

## Code quality

Code is automatically checked by **CI** (Forgejo Actions): format check → lint (0 warnings) → typecheck → unit tests → E2E tests (Playwright) → build. Static analysis runs inline via the **sonarjs** ESLint plugin (AgDR-0027; SonarQube was rejected).

Specifics:

- **Import ordering** : enforced by `eslint-plugin-simple-import-sort` (5 groups: node builtins, react+third-party, @/ internal, relative, styles). `pnpm lint:fix` fixes automatically.
- **Zero warnings** : `pnpm lint` uses `--max-warnings=0`, no warning tolerated.

## Architecture

Architecture inspired by VS Code: core + modules via `ModuleDefinition`. See [CONVENTIONS.md](CONVENTIONS.md#architecture) for details.

## i18n

Always use `t('key')`, never hard-coded text. After adding keys: `pnpm i18n:extract`.

## Git workflow

See the Git & Workflow rules in the [root AGENTS.md](../../AGENTS.md).

## Error tracking

Errors (warn + error) are automatically sent to **GlitchTip** via the logger: <https://glitchtip.odinlascience.fr>

Use `logger` from `@/lib/logger.ts`, never `console.*`. See [deploy/README.md](../../deploy/README.md) for details.

## Documentation

- **Rules and conventions** : [CONVENTIONS.md](CONVENTIONS.md)
- **Module creation guide** : [module-creation-guide.md](../../docs/tutorials/module-creation-guide.md)

<!-- staging frontend deploy refresh 2026-06-02 -->
