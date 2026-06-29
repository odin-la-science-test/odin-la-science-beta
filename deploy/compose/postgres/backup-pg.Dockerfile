# Stage 1 : récupérer le binaire mc depuis l'image officielle déjà SHA-pinstée
# (même SHA que minio-setup dans docker-compose.yml — cohérence intentionnelle)
FROM quay.io/minio/mc@sha256:a7fe349ef4bd8521fb8497f55c6042871b2ae640607cf99d9bede5e9bdf11727 AS mc

# Stage 2 : image de backup basée sur postgres:17 — DOIT matcher la version
# majeure du serveur (deploy/compose/postgres/Dockerfile = postgres:17), sinon
# pg_dump/pg_dumpall avortent sur un mismatch client/serveur (#192).
FROM postgres:17

# mc est un binaire Go statique — compatible Debian/glibc sans dépendances
COPY --from=mc /usr/bin/mc /usr/local/bin/mc

# Script de backup + entrée cron
COPY backup-pg.sh /usr/local/bin/postgres-backup.sh
RUN chmod +x /usr/local/bin/postgres-backup.sh

# cron est disponible dans postgres:17 (Debian trixie) via apt
RUN apt-get update && \
    apt-get install -y --no-install-recommends cron && \
    rm -rf /var/lib/apt/lists/*

# Cron horaire — stdout vers le process init (PID 1) pour que Docker Logs le capte.
# NB: ce cron.d est RÉ-ÉCRIT au démarrage par l'entrypoint, qui y injecte les variables
# d'env (POSTGRES_PASSWORD, S3_*) — les jobs cron n'héritent PAS de l'env du conteneur,
# sinon pg_dump échoue sur « fe_sendauth: no password supplied ». Ce RUN n'est qu'un
# défaut inerte (schedule sans secrets) si l'entrypoint n'est pas utilisé.
RUN echo '0 * * * * root /usr/local/bin/postgres-backup.sh >> /proc/1/fd/1 2>&1' \
    > /etc/cron.d/postgres-backup && \
    chmod 0644 /etc/cron.d/postgres-backup

# Entrypoint: matérialise l'env du conteneur dans le cron.d (0600), puis lance cron -f.
COPY backup-pg-entrypoint.sh /usr/local/bin/backup-pg-entrypoint.sh
RUN chmod +x /usr/local/bin/backup-pg-entrypoint.sh
ENTRYPOINT ["/usr/local/bin/backup-pg-entrypoint.sh"]
