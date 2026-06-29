# OLS Backend

NestJS backend for the **Odin La Science** platform — science learning (bacteriology, mycology, etc.) with integrated messaging.

## Stack

- **Framework** : NestJS 11 / TypeScript (strict)
- **Runtime** : Node.js 22 + Express (NestJS adapter)
- **DB** : PostgreSQL 17 (ORM: Prisma)
- **Cache** : Redis (password required in dev and prod)
- **Storage** : MinIO (S3-compatible)
- **Auth** : JWT in httpOnly cookie, DB sessions, TOTP MFA, OAuth2 (Google, CAS)
- **Real-time** : Socket.io
- **Tests** : Jest (unit + integration + e2e)

## Prerequisites

- Node.js 22+
- pnpm 9+
- PostgreSQL 17 running
- Redis running (with password)
- MinIO running (optional for file features)

In development, use `deploy/compose/docker-compose.local.yml`.

## Start

```bash
pnpm install
cp .env.example .env   # then fill in the variables
pnpm prisma migrate dev
pnpm prisma db seed    # 5 admin accounts created
pnpm start:dev
```

The server listens on `http://localhost:8081` (set by `PORT` in `.env`).

### Port topology (dev ↔ prod)

| Where                           | Port     | Notes                                                                                                                                  |
| ------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| API — local dev (native)        | **8081** | `PORT=8081` in `.env`; the host port the API binds directly                                                                            |
| API — prod container (internal) | **8080** | `PORT: 8080` in the prod compose + `EXPOSE 8080` + Docker `HEALTHCHECK`; published to host `8081`, fronted by Caddy → `localhost:8081` |
| Web — Vite dev server           | **3000** | proxies `/api` → `http://127.0.0.1:8081` (see `apps/web/vite.config.ts`)                                                               |

So in both dev and prod the API is reachable on host port **8081**; only the prod _container-internal_ port is 8080. Open the app at `http://localhost:3000` (Vite), which proxies API calls to 8081.

## Commands

```bash
pnpm start:dev          # Dev server (watch mode)
pnpm build              # Build TypeScript to dist/
pnpm start:prod         # Start from dist/ (after build)
pnpm lint               # ESLint with --fix
pnpm lint:ci            # ESLint without --fix (CI)
pnpm typecheck          # Type checking (nest build --tsc)
pnpm format             # Prettier
pnpm test               # Jest (unit tests)
pnpm test:watch         # Jest in watch mode
pnpm test:cov           # Jest with coverage report
pnpm test:e2e           # e2e tests (requires test DB)
```

## Database

```bash
pnpm prisma migrate dev         # Apply migrations (dev)
pnpm prisma migrate deploy      # Apply migrations (prod)
pnpm prisma db seed             # Seed 5 admin accounts
pnpm prisma studio              # Prisma GUI (DB explorer)
pnpm prisma migrate reset       # Full dev reset (DESTRUCTIVE)
```

Source of truth schema: `prisma/schema.prisma`.

## Environment variables

Copy `.env.example` to `.env`. Required variables:

| Variable                                  | Description                                       |
| ----------------------------------------- | ------------------------------------------------- |
| `DATABASE_URL`                            | PostgreSQL URL (auto-generated from POSTGRES\_\*) |
| `REDIS_PASSWORD`                          | Redis password (required)                         |
| `JWT_SECRET`                              | JWT secret (`openssl rand -base64 32`)            |
| `TOTP_ENCRYPTION_KEY`                     | MFA encryption key (`openssl rand -hex 32`)       |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | MinIO credentials                                 |
| `CORS_ORIGINS`                            | Allowed origins (comma-separated)                 |

Optional variables: `MAIL_*`, `GOOGLE_CLIENT_ID/SECRET`, `CAS_SERVER_URL`, `SENTRY_DSN`, `SWAGGER_ENABLED`.

## Architecture

```
src/
├── auth/           # JWT, sessions, OAuth, MFA, guards, schedulers
├── common/         # GlobalExceptionFilter, AuditLogInterceptor, circuit-breaker
├── config/         # Environment variable validation (env.validation.ts)
├── modules/        # Business modules: quickshare, organization, support, validation...
├── user/           # User and profile management
└── main.ts         # Bootstrap Express, Swagger, CORS, ValidationPipe
```

## Code quality

The CI (GitHub Actions) runs: format check → lint → typecheck → unit tests → build.

- Strict ESLint: `no-floating-promises: error`, `no-unused-vars: error`
- Swagger UI available in dev: `http://localhost:8081/swagger` (if `SWAGGER_ENABLED=true`)

## Documentation

- [CONVENTIONS.md](CONVENTIONS.md) — mandatory code rules
- [prisma/schema.prisma](prisma/schema.prisma) — database schema
- [docs/openapi.json](docs/openapi.json) — generated OpenAPI schema
- [../OLS-documentation/](../OLS-documentation/) — Diataxis documentation
