# OLS Frontend — AGENTS.md

Inherits the root [AGENTS.md](../../AGENTS.md).

**MANDATORY**: read [CONVENTIONS.md](CONVENTIONS.md) before changing any code.

## Landmarks

- **Module Registry**: `src/lib/module-registry/` — central singleton; the core never references modules by name
- **Features**: `src/features/{module}/` — each module ships definition.ts, api.ts, hooks.ts, types.ts, page.tsx
- **Path alias**: `@/` maps to `src/`
- **Commands**: see [README.md](README.md)

## CI — non-inferable decisions

CodeQL runs via `.forgejo/workflows/web-codescan.yml` on push/PR (main + staging).
CodeQL JS/TS needs ~4–8 GB RAM — affordable since the VPS-4 upgrade (48 GB, April 2026).
Forgejo has no GitHub-Advanced-Security equivalent, so SARIF upload is impossible:
results are published as a `codeql-sarif` artifact (open with the VS Code "SARIF Viewer"
extension or <https://microsoft.github.io/sarif-web-component/>).

`web-deploy.yml` and `validate-pr-title.yml` use per-ref `concurrency` groups
(`web-deploy-${ref}` / `validate-pr-${ref}`) with `cancel-in-progress`, so a newer push
supersedes an in-flight run on the same ref instead of queuing (matters when Renovate —
the dependency-update bot, `renovate.json` — pushes to many branches).

## Where to find what

| Need                        | File                                                                      |
| --------------------------- | ------------------------------------------------------------------------- |
| Commands (build, test, dev) | [README.md](README.md)                                                    |
| Rules and conventions       | [CONVENTIONS.md](CONVENTIONS.md)                                          |
| Module creation guide       | [module-creation-guide.md](../../docs/tutorials/module-creation-guide.md) |
| Resource catalog            | [platform-catalog.md](../../docs/reference/platform-catalog.md)           |
| Design direction            | [design-direction.md](../../docs/explanation/design-direction.md)         |
