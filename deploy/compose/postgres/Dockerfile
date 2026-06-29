FROM postgres:17

# Locale fr_FR.utf8 + WAL-G en une seule couche RUN pour eviter les conflits apt-get.
# - Locale requise : le volume postgres_data a ete initialise avec LC_COLLATE=fr_FR.utf8.
# - WAL-G v3.0.8 binaire Ubuntu 22.04 amd64 (wal-g-pg-alpine abandonne depuis v3.0.6+).
# - postgres:17 = Debian trixie, glibc compatible avec le binaire Ubuntu 22.04 (AgDR-0083).
# Source WAL-G : https://github.com/wal-g/wal-g/releases/tag/v3.0.8
RUN apt-get update && \
    apt-get install -y --no-install-recommends locales ca-certificates curl && \
    sed -i '/fr_FR.UTF-8/s/^# //g' /etc/locale.gen && locale-gen && \
    curl -fsSL \
      https://github.com/wal-g/wal-g/releases/download/v3.0.8/wal-g-pg-22.04-amd64.tar.gz \
      -o /tmp/walg.tar.gz && \
    tar -xzf /tmp/walg.tar.gz -C /usr/local/bin && \
    mv /usr/local/bin/wal-g-pg-22.04-amd64 /usr/local/bin/wal-g && \
    chmod +x /usr/local/bin/wal-g && \
    rm /tmp/walg.tar.gz && \
    apt-get purge -y curl && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*

ENV LANG=fr_FR.UTF-8
ENV LC_ALL=fr_FR.UTF-8
