---
title: 'Forgejo container registry'
description: 'Auth, push, pull, and retention for the canonical OLS image registry, per AgDR-0106.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0106', 'AgDR-0107']
---

# Forgejo container registry

OLS images live in the self-hosted Forgejo registry at `forgejo.odinlascience.fr`
(AgDR-0106): `odin-la-science/ols-backend` and `ols-frontend`, each tagged `:latest`
and `:<git-sha>`.

## Auth

CI logs in with a `write:package` PAT exposed as `PACKAGES_TOKEN` (Forgejo reserves
the `FORGEJO_`/`GITEA_`/`GITHUB_` secret prefixes, so the paved road drops the
prefix). Locally: `docker login forgejo.odinlascience.fr -u <user>` (PAT as password).

## Push (CI)

`docker build` → tag `:latest` + `:<git-sha>` → push, with a `:cache` build cache.
See `.forgejo/workflows/api-deploy.yml` / `web-deploy.yml`. Images are cosign-signed

- SBOM-attested (AgDR-0134).

## Pull (prod)

`/opt/ols/.env` pins `BACKEND_IMAGE_TAG` / `FRONTEND_IMAGE_TAG`; `docker compose pull`
fetches them. See [rollback.md](rollback.md).

## Retention

`[PO/ops]` Confirm/set the registry cleanup policy (untagged + old-`<sha>` images) in
the Forgejo org package settings — the T3 checklist `forgejo-container-registry-retention`
enumerates the conformance items.
