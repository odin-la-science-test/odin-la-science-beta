---
id: AgDR-0069
timestamp: 2026-05-07T20:00:00Z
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
    config: templates/backend/apps/api/src/config/config.module.ts
    sha256: a107f0c6d4e83209dc45ec0628455b08a04eed05e5c5872ef995006bc38a81e2
---

# Configuration management — `@nestjs/config` + Zod boot validation for non-secret config + OVHcloud Secret Manager for runtime secrets

> In the context of a NestJS paved-road needing secret separation, facing env-var leakage and off-the-shelf containers that cannot call a secrets API, I decided @nestjs/config + Zod for non-secret config, OVH Secret Manager for app-code secrets, and Compose `secrets:` files for service-container secrets, to achieve fail-fast least-leakage config, accepting three-layer maintenance discipline.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`@nestjs/config` + Zod `validate:` callback + OVH Secret Manager (Vault-KV2) for app-code secrets** | NestJS first-party module; reuses AgDR-0065 Zod (1 validation library); reuses AgDR-0105 layered secrets architecture; boot-time fail-fast; type-safe via `z.infer`; verified universal `.env.example` pattern (Cal.com/Sentry/Supabase) | Three-layer model (env non-secrets / Compose `secrets:` for service-container secrets / Secret Manager for app-code secrets) requires discipline on what goes where — codified by the §2 dividing rule |
| `@nestjs/config` + Joi (NestJS docs default) | Matches NestJS docs example | Adds Joi as 2nd validation library beside AgDR-0065 Zod; no advantage over Zod via `validate:` callback |
| `t3-env` | Modern Standard Schema spec; Zod-friendly | Next.js-shaped with `NEXT_PUBLIC_*` client/server split; misfit for NestJS backend |
| `znv` | Zod-first env parser with auto-coercion | Pre-1.0; wraps `parse` for marginal gain |
| `nestjs-zod-config` / `nestjs-zod` community wrappers | Slightly tighter integration | 5-line `validate:` integration doesn't justify maintenance dependency |
| Secrets in env vars (production) | Simplest | OWASP + CIS reject (env leakage via `docker inspect`/`/proc`/logs); manager (app-code secrets) + Compose `secrets:` files (service-container secrets) supersede |
| Compose `secrets:` for **off-the-shelf service-container** secrets (chosen, as the second layer) | Vendor-recommended, preferred over env vars per Docker docs + CIS K8s 5.4.1; the only mechanism that reaches containers (Postgres/Valkey/MinIO) which **cannot** call a secrets-manager API at boot | Requires gitignored secret files (or external secrets) on the host; not a central audited store (acceptable — these are infra credentials, not per-request app secrets) |
| Compose `secrets:` for **application-code** secrets | Better than env vars per CIS | For secrets the app itself fetches, OVH Secret Manager (AgDR-0105) is canonical — central per-read audit + versioning + IAM. Compose `secrets:` is reserved for the off-the-shelf-container layer above |
| Named-env files (`.env.production`, `config.dev.json`) | Familiar | 12-Factor III explicit anti-pattern (combinatorial config explosion) |
| Runtime config via API endpoint | Dynamic | Couples boot to network SPOF; 12-Factor IX disposability violation |
| Trip wire to Doppler/Infisical/Vault | Industry-standard managed secrets | Already adopted OVH Secret Manager per AgDR-0105 (OVH-native managed store; reversible via its Vault-KV2-compatible API) |

## Decision

Adopt the following configuration management stack (paved road v1) **because** `@nestjs/config` is the NestJS first-party module already integrated with the framework's DI/lifecycle/testing, Zod via `validate:` callback reuses the project-wide validation library (AgDR-0065) avoiding a second library, and the secrets split follows AgDR-0105's layered architecture — **three layers, partitioned by consumer**: non-secret config in env vars (§1), application-code secrets fetched from OVH Secret Manager at boot (§2), and off-the-shelf service-container secrets delivered via Compose `secrets:` files (§5), with no trip wire to additional secrets managers:

### 1. Non-secret config (env vars)

- `@nestjs/config` `ConfigModule.forRoot({ isGlobal: true, validate: (env) => EnvSchema.parse(env) })`
- Zod schema in `apps/api/src/config/env.schema.ts` = single source of truth
- Type inferred via `z.infer<typeof EnvSchema>` consumed via `ConfigService<Env, true>`
- **Boot-time fail-fast**: invalid config → container exit code 1
- Allowed in env vars: `NODE_ENV`, `PORT`, `LOG_LEVEL`, `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `OVH_SECRET_MANAGER_ADDR`, `CADDY_DOMAIN`, `BEDROCK_REGION`, etc. (everything **non-secret** — the Secret Manager *endpoint* is non-secret; the *credential token* is injected separately, never committed)

### 2. Application-code secrets (OVH Secret Manager via Vault-KV2, loaded pre-bootstrap)

- A single **pre-bootstrap loader** (`apps/api/src/config/secret-manager.loader.ts`) issues one mTLS GET against the OVH Secret Manager **Vault-KV2-compatible endpoint** (`OVH_SECRET_MANAGER_ADDR`) and **merges the returned key/values into `process.env`**. No `SecretsService`, no DI, no per-consumer refactor — the rest of the app reads the secrets via `@nestjs/config` like any other env var.
- **Ordering is load-bearing** (§Bootstrap ordering below): the loader runs in `main.ts` **before** `AppModule` is imported, because `ConfigModule.forRoot({ validate })` executes `validate` synchronously at `forRoot()` evaluation — i.e. at module import time, not inside `NestFactory.create`.
- Auth via the **OKMS access certificate (mTLS)** — client cert + private key + CA file paths (`OVH_SECRET_MANAGER_CERT` / `_KEY` / `_CA`), no bearer token, no self-hosted AppRole/unseal (AgDR-0105).
- Configured-but-unreachable **throws** (loud): an opted-in managed store being down is an ops incident, not a reason to silently boot with a half-empty environment. The zod schema then fail-fast-validates the merged result.
- Versioning handled by Secret Manager (each change is a new version, review/revert); per-read audit streamed to OVHcloud Logs Data Platform per AgDR-0105.

Allowed in Secret Manager — secrets whose **only consumer is application code we write**, so the app can fetch them: `JWT_SECRET`, `TOTP_ENCRYPTION_KEY`, `STRIPE_WEBHOOK_SECRET`, `MISTRAL_API_KEY`, OAuth client secrets, third-party API keys.

**Not** in Secret Manager — secrets a **shared off-the-shelf service container also consumes** (PostgreSQL/Valkey/object-store passwords, SMTP password). Those go in the Compose `secrets:` layer (§5) because the database/cache/object-store containers boot before any app process and read their credential from a file, not from a manager API. A single source of truth per secret: put it where its lowest-level consumer can reach it.

### 3. `.env.example` non-secret config contract

```bash
#.env.example (committed)
NODE_ENV=development
PORT=3000
LOG_LEVEL=info

DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=app

# OVH Secret Manager — Vault-KV2-compatible endpoint (non-secret) + the OKMS
# access certificate for mTLS (cert/key/CA file paths, mounted not committed).
# Production reads app-code secrets from here at boot. Unset → environment-only.
OVH_SECRET_MANAGER_ADDR=
OVH_SECRET_MANAGER_CERT=
OVH_SECRET_MANAGER_KEY=
OVH_SECRET_MANAGER_CA=

# Cloud
BEDROCK_REGION=eu-central-1

# Edge
CADDY_DOMAIN=app.example.com

# DO NOT add secret VALUES here. App-code secrets are fetched from OVH Secret
# Manager at boot (AgDR-0105); service-container secrets (DB/cache/object-store
# passwords) are delivered via Docker Compose `secrets:` files (AgDR-0069 §5).
```

### 4. `.env` gitignored

- `.env` for local dev only
- May contain dev-only secrets for local convenience (no managed store needed locally)
- Never committed (enforced by `.gitignore` + TruffleHog AgDR-0139)

### 5. Compose `secrets:` — service-container secrets the manager cannot reach

OVH Secret Manager covers secrets the **application code** fetches (§2). It does **not** cover the off-the-shelf service containers in the Compose file — PostgreSQL (AgDR-0083), Valkey/Redis (AgDR-0091), MinIO/SeaweedFS (AgDR-0090), an SMTP relay — because those images **cannot make a Vault-KV2 API call**: they read their credential from an env var or, preferably, a file at container start, before any app process exists.

For those, the paved road uses the Docker Compose **`secrets:`** directive: the secret is defined once and mounted read-only at `/run/secrets/<name>`; the image consumes it via its documented `*_FILE` convention (`POSTGRES_PASSWORD_FILE`, `MINIO_ROOT_PASSWORD_FILE`, …). This is the boring, vendor-recommended mechanism — **preferred over plain env vars** per the Docker Compose docs and CIS Kubernetes 5.4.1 (env vars leak via `docker inspect`, `/proc/<pid>/environ`, crash dumps and logs).

```yaml
# compose.yml (sketch)
secrets:
  postgres_password:
    file: ./secrets/postgres_password   # gitignored; or a Compose external secret
services:
  postgres:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/postgres_password
    secrets: [postgres_password]
```

The prior OpenBao **unseal-key bootstrap** and the Ansible-Vault key-escrow burden are gone (the managed store has no seal). What remains is this distinct, always-present need: delivering credentials to containers that predate and cannot call the app. The dividing rule (AgDR-0105): **code we write → Secret Manager; off-the-shelf container → Compose `secrets:` file.**

### 6. OIDC for cloud auth (separate from Secret Manager)

- Forgejo Actions OIDC token → AWS IAM role assume → no long-lived AWS credentials
- OVH VPS → AWS Bedrock via assumed role (sigv4)
- **OIDC auth mechanism** for the AgDR-0174 LLM provider stack is currently not pinned explicitly; revisit if the assumed-role pattern needs codification

## Consequences

### Schema (`apps/api/src/config/env.schema.ts`)

```typescript
import { z } from 'zod';

export const EnvSchema = z.object({
 NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
 PORT: z.coerce.number().int().positive().default(3000),
 LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

 DATABASE_HOST: z.string().min(1),
 DATABASE_PORT: z.coerce.number().int().positive().default(5432),
 DATABASE_NAME: z.string().min(1),

 // App-code secret: SOURCED from OVH Secret Manager in prod, but still required
 // + validated here — the pre-bootstrap loader merged it into process.env first,
 // so a missing/short value fails fast exactly like any other env var.
 JWT_SECRET: z.string().min(32),

 // OVH Secret Manager: non-secret endpoint + mTLS access-cert file paths.
 // Optional so local dev runs without the managed store (loader no-ops).
 OVH_SECRET_MANAGER_ADDR: z.string().url().optional(),
 OVH_SECRET_MANAGER_CERT: z.string().optional(),
 OVH_SECRET_MANAGER_KEY: z.string().optional(),
 OVH_SECRET_MANAGER_CA: z.string().optional(),

 BEDROCK_REGION: z.string().regex(/^eu-/, 'Bedrock region must be EU per AgDR-0174'),

 CADDY_DOMAIN: z.string().min(1),
});

export type Env = z.infer<typeof EnvSchema>;
```

### Bootstrap ordering (`apps/api/src/main.ts`)

`ConfigModule.forRoot({ validate })` runs `validate` **synchronously the moment `forRoot()` is evaluated** — which is when `app.module.ts` is *imported*, not inside `NestFactory.create`. So a top-level `import { AppModule }` would validate the env **before** any secret could be fetched. The loader must therefore run first, and `AppModule` must be a **dynamic import** after it:

```typescript
import { loadSecretManagerSecrets } from './config/secret-manager.loader';

async function bootstrap(): Promise<void> {
 // 1. Fetch app-code secrets from OVH Secret Manager into process.env (no-op
 // unless OVH_SECRET_MANAGER_ADDR/_CERT/_KEY are set). Throws if configured
 // but unreachable — an opted-in store being down is an ops incident.
 await loadSecretManagerSecrets();

 // 2. Only NOW import AppModule, so ConfigModule.forRoot({ validate }) sees the
 // merged secrets. A static top-level import would evaluate forRoot too early.
 const { AppModule } = await import('./app.module');
 const app = await NestFactory.create(AppModule, { bufferLogs: true });
 // ... helmet, versioning, shutdown hooks (AgDR-0070/0077) ...
 await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
```

### NestJS module wiring (`apps/api/src/app.module.ts`)

```typescript
import { ConfigModule } from '@nestjs/config';
import { EnvSchema } from './config/env.schema';

@Module({
 imports: [
 ConfigModule.forRoot({
 isGlobal: true,
 // Boot-time fail-fast. By the time this runs (see main.ts ordering),
 // OVH-SM secrets are already merged into process.env, so they are
 // validated here like any other env var — no SecretsModule, no DI.
 validate: (env) => EnvSchema.parse(env),
 }),
 //... other modules
 ],
})
export class AppModule {}
```

### Loader sketch (`apps/api/src/config/secret-manager.loader.ts`)

```typescript
// One mTLS GET against the OVH Secret Manager Vault-KV2 endpoint; merge the
// returned key/values into process.env. No node-vault dependency — node:https.
export async function loadSecretManagerSecrets(env = process.env): Promise<void> {
 const { OVH_SECRET_MANAGER_ADDR: addr, OVH_SECRET_MANAGER_CERT: certFile,
 OVH_SECRET_MANAGER_KEY: keyFile, OVH_SECRET_MANAGER_CA: caFile } = env;
 if (!addr || !certFile || !keyFile) return; // unset → environment-only

 const url = `${addr.replace(/\/$/, '')}/v1/${env.OVH_SECRET_MANAGER_PATH ?? 'secret/data/app'}`;
 // mTLS: client cert + key + CA (OKMS access certificate, AgDR-0105). No token.
 const res = await mtlsGet(url, { cert: read(certFile), key: read(keyFile), ca: caFile && read(caFile) });
 if (res.status !== 200) throw new Error(`OVH Secret Manager HTTP ${res.status}`);

 const secrets = (JSON.parse(res.body) as { data?: { data?: Record<string, unknown> } }).data?.data;
 for (const [k, v] of Object.entries(secrets ?? {})) {
 if (typeof v === 'string') env[k] = v; // KV2 values are scalar strings
 }
}
```

### Audit / GDPR

- Every Secret Manager secret read streamed to OVHcloud Logs Data Platform per AgDR-0105 (≥1 year retention)
- Aligns SOC 2 CC6.1 logical access controls
- Non-secret env vars: no audit (no sensitive data)

### Token budget

McKinley innovation tokens spent: **0**. `@nestjs/config` first-party NestJS, Zod already adopted (AgDR-0065), OVH Secret Manager already adopted (AgDR-0105). The loader is a single mTLS GET over Node's built-in `node:https` — **no `node-vault` / HTTP-client dependency** — and Compose `secrets:` is a native Docker Compose directive. Zero new tools.

## Baseline & Deviations

**Baseline:** [NestJS — Configuration (`@nestjs/config`)](https://docs.nestjs.com/techniques/configuration) + [12-Factor III — Config](https://12factor.net/config) + [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260216060411/https://docs.nestjs.com/techniques/configuration
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Validation library | NestJS docs use Joi as the example `validate:` schema | Zod via `validate: (env) => EnvSchema.parse(env)` callback | Reuses AgDR-0065 Zod project-wide; avoids a second validation library |
| Secrets in env vars | 12-Factor III treats secrets and non-secret config uniformly as env vars | Strict split — non-secrets in env vars; app-code secrets fetched from OVH Secret Manager; service-container secrets in Compose `secrets:` files | OWASP + CIS K8s 5.4.1 verbatim: env vars leak via process listings, logs, `/proc/<pid>/environ` |
| Named-environment files | Common community pattern (`.env.production`, `config.production.json`) | Forbidden — single `.env.example` non-secret contract; runtime values come from env + Secret Manager + Compose secrets | 12-Factor III explicit anti-pattern ("named environment grouping... combinatorial explosion") |
| Compose `secrets:` directive | Docker Compose docs promote this as the safer alternative to env vars | **Adopted** — for off-the-shelf service-container secrets (Postgres/Valkey/MinIO `*_FILE`) that cannot call the Secret Manager API; app-code secrets use the Secret Manager | Full alignment with the Docker baseline for the container layer; the manager adds central audit/versioning only where the consumer (our code) can authenticate |
| Validation timing | NestJS docs show validation at module construction | Boot-time fail-fast (`EnvSchema.parse(env)` exits the container on invalid config) | Aligned with ASVS V14.1.4 reproducible deploys + 12-Factor IX disposability (AgDR-0070) |

## Artifacts

- Env schema: `apps/api/src/config/env.schema.ts`
- Secret Manager loader (pre-bootstrap, mTLS): `apps/api/src/config/secret-manager.loader.ts`
- `.env.example`: repo root (non-secret contract)
- `.gitignore`: must include `.env` + `.env.local` + the gitignored Compose secret files
- Secrets backends: OVH Secret Manager (app-code secrets, managed) + Docker Compose `secrets:` files (service-container secrets) — no self-hosted unseal bootstrap (removed with OpenBao)
- Runbook: `docs/runbooks/configuration.md` (env var addition flow, Secret Manager secret addition flow, Compose-secret addition flow, rotation procedures)

External sources:

- [NestJS — Configuration](https://docs.nestjs.com/techniques/configuration)
- [@nestjs/config GitHub repo](https://github.com/nestjs/config)
- [12-Factor III — Config](https://12factor.net/config)
- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [OWASP ASVS v4.0.3 — V14 Configuration](https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x22-V14-Config.md)
- [CIS Kubernetes Benchmark 5.4.1 — secrets as files over env vars](https://avd.aquasec.com/compliance/kubernetes/cis-kubernetes-benchmarks-v1.23-1.23/5.4.1/)
- [Docker Compose — Use secrets](https://docs.docker.com/compose/use-secrets/)
- [GitHub Actions — OpenID Connect security hardening](https://docs.github.com/en/actions/deployment/security-hardening-your-deployments/about-security-hardening-with-openid-connect)
- [OVHcloud Secret Manager (Vault-KV2-compatible)](https://www.ovhcloud.com/en/identity-security-operations/secret-manager/)
- [OVHcloud Secret Manager — Vault KV2-compatible API guide](https://help.ovhcloud.com/csm/en-secret-manager-kv2-api)
- [OVHcloud — Manage your OKMS access certificate (mTLS auth)](https://support.us.ovhcloud.com/hc/en-us/articles/45416066039443-Manage-your-OKMS-access-certificate)
- [PostgreSQL Docker Official Image — `*_FILE` secrets convention](https://hub.docker.com/_/postgres)
- [Cal.com.env.example](https://github.com/calcom/cal.com/blob/main/.env.example)
- [Supabase Docker.env.example](https://github.com/supabase/supabase/blob/master/docker/.env.example)
