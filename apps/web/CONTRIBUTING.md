# Contributing to OLS Frontend

## Before you start

1. Read [README.md](README.md) for installation and commands
2. Read [CONVENTIONS.md](CONVENTIONS.md) for code rules
3. For architecture / tooling decisions, consult `docs/agdr/` (AgDR corpus vendored from the paved-road `Ness712/sensa-paved-road`)

## Contribution process

1. Create a branch from `staging` (see [root CLAUDE.md](../CLAUDE.md#conventions-git) for branch and commit format)
2. Develop locally
3. Open a PR against `staging`

## PR checklist

- [ ] `npm run lint` passes (0 errors, 0 warnings)
- [ ] `npm run format:check` passes
- [ ] `npm run typecheck` passes
- [ ] `npm run test` passes
- [ ] `npm run build` passes
- [ ] All UI strings go through `t('key')` (i18n)
- [ ] Documentation updated if applicable (CONVENTIONS.md, README.md)
