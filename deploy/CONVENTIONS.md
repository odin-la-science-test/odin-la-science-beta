# OLS Infrastructure — Conventions

Source unique des regles obligatoires pour ce repo.
Herite du [CLAUDE.md racine](../CLAUDE.md).
Lire [README.md](README.md) pour les commandes et la reference complete.

---

## Images Docker

- **Prod** : pas de `build:` dans `docker-compose.yml` pour les images applicatives — uniquement des images pre-buildees depuis le registre Forgejo (`forgejo.odinlascience.fr/odin-la-science/ols-*`, AgDR-0106). **Exception documentee** : les images Postgres custom (`postgres`, `postgres-backup`, `wal-g-basebackup`) utilisent `build:` car WAL-G requiert un binaire qui ne peut pas etre injecte via env vars ; elles sont buildees localement sur le VPS (voir le commentaire `EXCEPTION CONVENTIONS` en tete de `docker-compose.yml`).
- **Dev** : `docker-compose.local.yml` uniquement, jamais commite avec des secrets

---

## Secrets

- **Jamais commiter** de secrets, `.env`, ou credentials dans le repo
- Les secrets de prod sont dans les **secrets Forgejo** du depot (monorepo) ; les secrets runtime du serveur dans `~/.ols.env` (jamais commite)
- Les tokens de monitoring (`$GLITCHTIP_TOKEN`, `$GRAFANA_TOKEN`) sont dans `~/.ols.env` sur la machine locale (jamais commite)

---

## Workflow de deploiement

```
feature/* → staging → main
```

- Push sur `main` interdit directement — passer par une PR validee
- `staging` : auto-deploy sur `staging.odinlascience.fr`
- `main` : auto-deploy prod + auto-tag version (`v0.1.0`, `v0.2.0`...)
- Merge vers `main` ou `staging` : **gate humaine obligatoire (PO)**

---

## Modifications infra

- Toute modification de `docker-compose.yml` ou `Caddyfile` : verifier que le serveur prod est en etat stable avant (`docker compose ps`)
- Rollback disponible : `scripts/rollback.sh backend|frontend`
- Chemins critiques (review humaine recommandee) : `docker-compose*.yml`, `.env*`, `scripts/deploy*`
