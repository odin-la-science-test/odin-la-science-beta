---
id: AgDR-0021
timestamp: 2026-05-07T18:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-07
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/monorepo-base/pnpm-workspace.yaml
    sha256: 60ce4d1dbf137701a4683d171391c51662700c2f3e32a7caab8b2efc22540e65
---

# Monorepo organization — folder structure, naming conventions, and package boundaries

> In the context of a pnpm workspaces monorepo paved-road needing a folder-structure convention, where OLS uses `apps/`, `packages/`, `libs/` with type-based shared structure, I decided to mandate the OLS folder convention with explicit package boundaries, to achieve consistency across consumer projects, accepting some rigidity vs free-form structure.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`apps/`+`packages/` split, scoped kebab-case, split config packages, `deploy/` for IaC** | Verified 4/4 application monorepo adopters (Cal.com, Supabase, Next.js, Turborepo); Turborepo official recommendation verbatim; matches existing AgDRs (pnpm AgDR-0019, OpenAPI/Zod AgDR-0075) | 1 monorepo decision surface to learn for new devs |
| Flat `packages/*` only (Babel/React/Vue/Vite library pattern) | Simpler 1-bucket | Library convention, not application monorepo (no `apps/`); no verified B2B SaaS product adopter |
| Umbrella `packages/shared` | 1 place for shared code | Turborepo verbatim anti-pattern ("avoid creating one `shared` package"); zero adopter signal among application monorepos |
| Umbrella `packages/config` for ESLint+TS+Tailwind | 1 package | Zero verified adopter; verified 4/4 split per-tool |
| `infra/` literal at root | Conventional name | Zero verified adopter; replaced with `deploy/` (Cal.com pattern) |
| Multiple tool-named root dirs (`docker/`, `tofu/`, `caddy/`, `iam/`) | Supabase/PostHog pattern | Fragments root; requires renames when switching tools |
| Database in `packages/database/` | Prisma official Turborepo guide; future-proof for 2nd consumer | YAGNI v1 (single API consumer); trip wire documented |
| `tools/` directory at root | Nx convention | Not Turborepo; YAGNI; trip wire if codegen grows |
| Unscoped package names (`shared` instead of `@my-org/shared`) | Shorter | Turborepo verbatim recommends scoped; zero verified internal-only adopter uses unscoped |
| PascalCase / camelCase folders | Some TypeScript styles | Zero verified adopter; FS-case-sensitivity bugs on cross-platform |

## Decision

Adopt the following monorepo organization (paved road v1) **because** the verified adopter signal among application monorepos is unanimous (4/4 use `apps/`+`packages/` split, scoped kebab-case naming, split config packages) AND Turborepo's published guidance verbatim recommends this split AND the closest analogue Cal.com (B2B SaaS NestJS+React+Postgres) uses `deploy/` (not `infra/`):

### Folder structure

```
<repo-root>/
├── apps/
│ ├── api/ # NestJS (AgDR-0064)
│ │ └── prisma/ # Schema + migrations co-located v1 (YAGNI)
│ └── web/ # React 19 + Vite (AgDR-0041, AgDR-0024)
├── packages/
│ ├── contracts/ # @my-org/contracts — Zod schemas + inferred TS types (AgDR-0065, AgDR-0075)
│ ├── ui/ # @my-org/ui — shared React components + Tailwind primitives (AgDR-0042)
│ ├── eslint-config/ # @my-org/eslint-config (AgDR-0025, AgDR-0027)
│ ├── typescript-config/ # @my-org/typescript-config (AgDR-0008)
│ └── tailwind-config/ # @my-org/tailwind-config (AgDR-0042)
├── deploy/ # (Cal.com pattern; verified analogue B2B SaaS NestJS+React+Postgres)
│ ├── compose/ # docker-compose.yml + overlays (AgDR-0100)
│ ├── caddy/ # Caddyfile + snippets (AgDR-0103)
│ ├── tofu/ # OpenTofu IaC (AgDR-0101)
│ ├── ansible/ # Ansible playbooks/roles (AgDR-0102)
│ ├── dockerfiles/ # Per-app Dockerfiles (AgDR-0099)
│ ├── forgejo/ # Forgejo IaC + governance (AgDR-0012, AgDR-0018)
│ ├── pg-back/ # pg_back logical backups (AgDR-0088)
│ ├── wal-g/ # WAL-G physical backups + PITR (AgDR-0087)
│ ├── restic/ # restic OVH offsite backups (AgDR-0089)
│ ├── seaweedfs/ # SeaweedFS S3-compatible storage (AgDR-0090)
│ ├── valkey/ # Valkey cache/queue (AgDR-0091)
│ ├── nginx/ # Nginx static container (AgDR-0104)
│ ├── fail2ban/ # fail2ban intrusion prevention (AgDR-0137)
│ ├── prometheus/ # Metrics collector (AgDR-0123)
│ ├── grafana/ # Dashboards + alerting (AgDR-0124)
│ ├── loki/ # Logs aggregator (AgDR-0125)
│ ├── tempo/ # Tracing backend (AgDR-0127)
│ ├── alertmanager/ # Alert routing (AgDR-0124)
│ ├── config-drift/ # Drift detection (AgDR-0181)
│ ├── host-baseline/ # Host audit (AgDR-0180)
│ ├── host-cve/ # Host CVE mgmt (AgDR-0179)
│ └── iam/ # AWS IAM roles/policies (AgDR-0174)
├── docs/ # AgDR + architecture + runbooks (existing pattern)
│ ├── agdr/ # Existing
│ ├── architecture/ # C4 diagrams (future AgDR-0147)
│ └── runbooks/ # Operational runbooks
├── scripts/ # Repo-wide automation (universal pattern 10/10)
├──.forgejo/ # Workflows + CODEOWNERS (AgDR-0107, AgDR-0018)
├── package.json # Root, scripts globaux
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.base.json
```

### Naming conventions

- **Folders**: kebab-case (universal — verified 10/10 surveyed repos; FS-case-safety on Windows/macOS).
- **Internal packages**: scoped `@my-org/<purpose>` (verified Turborepo verbatim "best practice"; universal among application monorepos: `@calcom/*`, `@repo/*`, `@vue/*`, `@babel/*`).
- **Single-purpose packages** (Turborepo verbatim): no umbrella `@my-org/shared` or `@my-org/utils` — split by purpose.
- **Files**: follow content convention — PascalCase for React components (`UserCard.tsx`) per react.dev, camelCase for TS utilities (`formatDate.ts`), kebab-case for config files (`tailwind.config.ts`).
- **Workspace cycles**: forbidden via `pnpm-workspace.yaml` `disallowWorkspaceCycles: true` (per `pnpm.io/workspaces`).

### Trip wires documented

- **`packages/database/` extraction** (Prisma official Turborepo guide pattern) when 2nd consumer of Prisma schema arrives (worker service, edge function, mobile app share).
- **`tools/` directory at root** when codegen / custom CLIs grow significantly (Nx convention).
- **`apps/docs/` deployable docs site** if docs become a Next.js / Astro site rather than markdown (`docs/` at root remains for AgDR markdown).
- **Split `packages/contracts`** further (e.g., `packages/api-contracts` + `packages/event-contracts`) if it grows beyond ~20 schemas.
- **Multiple tool-named root dirs** (`docker/`, `tofu/`, `caddy/`) instead of `deploy/` if `deploy/` becomes deeply nested or hard to navigate.

## Consequences

### `pnpm-workspace.yaml`

```yaml
packages:
 - 'apps/*'
 - 'packages/*'

# anti-pattern enforcement (per pnpm.io/workspaces)
disallowWorkspaceCycles: true
```

### Root `package.json`

```jsonc
{
 "name": "<my-org>-paved-road",
 "private": true,
 "engines": {
 "node": ">=20.10",
 "pnpm": ">=9"
 },
 "scripts": {
 "lint": "turbo run lint",
 "test": "turbo run test",
 "build": "turbo run build",
 "dev": "turbo run dev"
 },
 "devDependencies": {
 "turbo": "latest"
 }
}
```

### Example internal package `package.json` (`packages/contracts/package.json`)

```jsonc
{
 "name": "@my-org/contracts",
 "version": "0.0.0",
 "private": true,
 "type": "module",
 "main": "./src/index.ts",
 "types": "./src/index.ts",
 "exports": {
 ".": "./src/index.ts"
 }
}
```

### Example app consuming workspace package (`apps/api/package.json` excerpt)

```jsonc
{
 "name": "@my-org/api",
 "private": true,
 "dependencies": {
 "@my-org/contracts": "workspace:*"
 }
}
```

### `turbo.json` minimal

```json
{
 "$schema": "https://turbo.build/schema.json",
 "tasks": {
 "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
 "test": { "dependsOn": ["^build"] },
 "lint": {},
 "dev": { "cache": false, "persistent": true }
 }
}
```

### Token budget

McKinley innovation tokens spent: **0**. All choices within already-committed ecosystems (pnpm AgDR-0019, Turborepo is the modal pattern with no new boundary, Caddy AgDR-0103, OpenTofu AgDR-0101, Docker Compose AgDR-0100).

## Baseline & Deviations

**Baseline:** [Turborepo — Structuring a Repository](https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository) + [Turborepo — Creating an Internal Package](https://turborepo.dev/docs/crafting-your-repository/creating-an-internal-package) + [pnpm — Workspaces (cycle prevention)](https://pnpm.io/workspaces) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260227025207/https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `apps/` + `packages/` split | Turborepo verbatim recommends this split | Same — adopted as-is | Aligned with vendor recommendation + verified 4/4 application-monorepo adopter pattern |
| Database package | Prisma's official Turborepo guide recommends `packages/database/` | Prisma schema co-located in `apps/api/prisma/` v1 | YAGNI — single API consumer v1; trip wire to extract when 2nd consumer (worker, edge, mobile) arrives |
| IaC / deploy directory | Turborepo docs do not opinionate; vendors use various names (`docker/`, `terraform/`) | `deploy/{compose,caddy,tofu,ansible,dockerfiles,forgejo,pg-back,wal-g,restic,seaweedfs,valkey,nginx,fail2ban,prometheus,grafana,loki,tempo,alertmanager,config-drift,host-baseline,host-cve,iam}` (Cal.com pattern, extended; all subdirectories flat — no intermediate grouping). Note: cluster `deploy` is the only one whose engine emit preserves the directory prefix — all other clusters strip the cluster name (rewrite-over 2026-05-15). | Zero verified adopter uses literal `infra/` or `infrastructure/`; Cal.com is the closest analogue B2B SaaS NestJS+React+Postgres stack; `infrastructure/` naming used in older AgDRs (0012, 0018, 0028, 0106, 0107, 0122, 0124, 0130, 0132, 0134, 0155, 0170, 0174) was legacy pre-AgDR-0021 — corpus-wide sweep applied 2026-05-15. |
| Shared utilities package | Some Turborepo examples ship `packages/shared` | Single-purpose packages (`packages/contracts`, `packages/ui`, etc.) — no umbrella `shared` | Turborepo's own docs explicitly call out `packages/shared` as anti-pattern ("avoid creating one `shared` package") |
| Internal-package naming scope | Turborepo recommends a namespace prefix but examples often use unscoped names in toy demos | Scoped `@my-org/<purpose>` mandatory for all internal packages | Aligned with Turborepo "best practice" + verified universal adoption (`@calcom/*`, `@repo/*`, `@vue/*`, `@babel/*`) |

## Artifacts

- `pnpm-workspace.yaml`
- Root `package.json` + `turbo.json` + `tsconfig.base.json`
- Internal package templates: `packages/contracts/package.json`, `packages/eslint-config/package.json`, etc.
- Runbook: `docs/runbooks/monorepo-organization.md` (cross-package refactor flow, package creation checklist, anti-pattern triage)

External sources:

- [Turborepo — Structuring a Repository](https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository)
- [Turborepo — Creating an Internal Package](https://turborepo.dev/docs/crafting-your-repository/creating-an-internal-package)
- [Turborepo — TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript)
- [Turborepo — ESLint guide](https://turborepo.dev/docs/guides/tools/eslint)
- [pnpm Workspaces (cycle prevention)](https://pnpm.io/workspaces)
- [Prisma — Turborepo guide (`packages/database/` reference)](https://www.prisma.io/docs/guides/turborepo)
- [Cal.com monorepo (verified `apps/`+`packages/`+`deploy/`)](https://github.com/calcom/cal.com)
- [Supabase monorepo (verified split config + `docker/`)](https://github.com/supabase/supabase)
- [Vercel/Next.js monorepo (verified `eslint-config-next` separate)](https://github.com/vercel/next.js)
- [Turborepo `with-tailwind` scaffold (`@repo/eslint-config` + `@repo/typescript-config` + `@repo/ui`)](https://github.com/vercel/turborepo/tree/main/examples/with-tailwind)
- [React docs — Components convention (PascalCase)](https://react.dev/learn/your-first-component)
