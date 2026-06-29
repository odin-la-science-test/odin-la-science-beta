#!/bin/bash
set -euo pipefail

# Usage: ./rollback.sh <service> [image_tag]
# Example: ./rollback.sh backend
# Example: ./rollback.sh frontend v0.5.0

SERVICE="${1:?Usage: rollback.sh <service> [image_tag]}"
# OLS images live in the Forgejo registry (deploy/AGENTS.md), not ghcr.io — the
# ghcr path was a stale GitHub-era leftover so every `docker pull` 404'd (#401).
REGISTRY="forgejo.odinlascience.fr/odin-la-science"

cd /opt/ols

case "${SERVICE}" in
  backend)
    COMPOSE_SERVICE="backend"
    ENV_VAR="BACKEND_IMAGE_TAG"
    IMAGE="ols-backend"
    ;;
  frontend)
    COMPOSE_SERVICE="frontend"
    ENV_VAR="FRONTEND_IMAGE_TAG"
    IMAGE="ols-frontend"
    ;;
  *)
    echo "ERROR: Unknown service '${SERVICE}' — add its IMAGE_TAG var to this script"
    exit 1
    ;;
esac

if [ -n "${2:-}" ]; then
  TAG="$2"
  echo "Rolling back ${SERVICE} (${COMPOSE_SERVICE}) to tag: ${TAG}"
  docker pull "${REGISTRY}/${IMAGE}:${TAG}"
else
  echo "Rolling back ${SERVICE} (${COMPOSE_SERVICE}) to previous image..."
  # Get the current image ID
  CURRENT=$(docker compose images "${COMPOSE_SERVICE}" -q 2>/dev/null | head -1)

  # List available images, pick the one that's not current
  PREVIOUS=$(docker image ls "${REGISTRY}/${IMAGE}" --format "{{.ID}} {{.Tag}}" | grep -v "${CURRENT:-none}" | head -1 | awk '{print $2}')

  if [ -z "${PREVIOUS}" ]; then
    echo "ERROR: No previous image found for ${COMPOSE_SERVICE}"
    echo "Available images:"
    docker image ls "${REGISTRY}/${IMAGE}" --format "  {{.Tag}} ({{.CreatedSince}})"
    exit 1
  fi

  TAG="${PREVIOUS}"
fi

echo "Rolling back ${COMPOSE_SERVICE} to: ${TAG}"

# Persist in .env so docker compose up picks the right image on every restart
if grep -q "^${ENV_VAR}=" .env 2>/dev/null; then
  sed -i "s|^${ENV_VAR}=.*|${ENV_VAR}=${TAG}|" .env
else
  echo "${ENV_VAR}=${TAG}" >> .env
fi

docker compose up -d "${COMPOSE_SERVICE}"

echo "Waiting for health check..."
for i in $(seq 1 30); do
  if docker compose ps "${COMPOSE_SERVICE}" --format "{{.Health}}" 2>/dev/null | grep -q "healthy"; then
    echo "Rollback successful - ${COMPOSE_SERVICE} is healthy"
    exit 0
  fi
  sleep 2
done

echo "WARNING: ${COMPOSE_SERVICE} did not become healthy within 60s"
echo "Check logs: docker compose logs ${COMPOSE_SERVICE}"
exit 1
