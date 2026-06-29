# ols

OLS — paved-road consumer

## Stack

Bootstrapped from the paved-road template. See `docs/agdr/` for every architectural decision and its rationale.

## Getting started

```sh
# Install dependencies
just install

# Run the dev environment (all apps in parallel)
just dev

# Run the full local quality gate before committing
just check
```

### Dev environment (devcontainer + mise)

Per AgDR-0150, the reproducible dev environment is a devcontainer plus `mise`:

- **Devcontainer** — open the repo in VS Code / Cursor / JetBrains Gateway and "Reopen in Container" (or push to GitHub Codespaces, optional). The `.devcontainer/devcontainer.json` layers a `workspace` service on top of `deploy/compose/docker-compose.local.yml`, so the backing services (Postgres, Redis, MinIO) are defined once.
- **mise** — on a host (outside the container), `mise install` reads `.mise.toml` and pins the Node and pnpm versions to match the devcontainer. Codespaces is supported but not required; self-hosted laptop dev is the default path.

## Layout

```
apps/          # Deployable applications (api, web)
packages/      # Shared workspace libraries (typescript-config, eslint-config, tailwind-config, …)
deploy/        # Infrastructure as code (Docker Compose, Caddy, OpenTofu, Ansible)
docs/          # Documentation including AgDR architectural decision records
```

## Task runner layers

Three layers, no overlap (per AgDR-0151):

| Layer                           | Tool                | Scope                                 |
| ------------------------------- | ------------------- | ------------------------------------- |
| 1 — package primitives          | `pnpm run <script>` | inside one package                    |
| 2 — cached pipeline             | `turbo run <task>`  | multi-package with task graph + cache |
| 3 — cross-cutting orchestration | `just <recipe>`     | repo-wide infra & convenience         |

Run `just --list` to see all available recipes.

## Contributing

See `docs/agdr/` for the architectural rules every PR is expected to respect. The conformance hook (`pnpm fitness:check`) runs locally and in CI.
