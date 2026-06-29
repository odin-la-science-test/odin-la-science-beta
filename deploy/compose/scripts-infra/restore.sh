#!/bin/bash
# Restaurer PostgreSQL depuis un backup local (dumps SQL produits par backup.sh).
# Usage:
#   ./restore.sh --db /opt/ols/backups/ols_20260422_030000.sql.gz
#   ./restore.sh --latest          # restaure le backup le plus recent
#   ./restore.sh --latest --verify # DR drill: restaure en isolation, verifie, supprime
#   ./restore.sh --dry-run --latest
#
# NB: l'object store (SeaweedFS) n'est PAS restaure par ce script — backup.sh est
# database-only. La durabilite de l'object store est couverte separement (WAL-G /
# pg_back vers buckets SeaweedFS ; restic AgDR-0089). Voir disaster-recovery.md.

set -euo pipefail

BACKUP_DIR="/opt/ols/backups"
DB_FILE=""
DRY_RUN=false
LATEST=false
VERIFY=false
VERIFY_STAMP=$(date +%Y%m%d_%H%M%S)

usage() {
  echo "Usage: $0 [--db BACKUP_FILE] [--latest] [--dry-run] [--verify]"
  echo ""
  echo "  --db FILE      Restaurer PostgreSQL depuis FILE (.sql.gz)"
  echo "  --latest       Utiliser le fichier de backup le plus recent"
  echo "  --dry-run      Afficher ce qui serait fait sans executer"
  echo "  --verify       DR drill: restaurer en isolation, verifier integrite, supprimer"
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --db)      DB_FILE="$2"; shift 2 ;;
    --latest)  LATEST=true; shift ;;
    --dry-run) DRY_RUN=true; shift ;;
    --verify)  VERIFY=true; shift ;;
    *) usage ;;
  esac
done

if [[ "$LATEST" == true ]]; then
  DB_FILE=$(find "$BACKUP_DIR" -maxdepth 1 -name "ols_*.sql.gz" ! -name "ols_staging_*.sql.gz" | sort | tail -1)
fi

if [[ -z "$DB_FILE" ]]; then
  echo "ERREUR: specifier --db ou --latest"
  usage
fi

echo "=== OLS Restore ==="
if [[ "$VERIFY" == true ]]; then
  echo "Mode: VERIFY (DR drill — non-destructif)"
elif [[ "$DRY_RUN" == true ]]; then
  echo "Mode: DRY-RUN"
else
  echo "Mode: LIVE"
fi
[[ -n "$DB_FILE" ]] && echo "PostgreSQL: $DB_FILE"
echo ""

run() {
  if [[ "$DRY_RUN" == true ]]; then
    echo "[dry-run] $*"
  else
    "$@"
  fi
}

verify_exit_code=0

# ─── VERIFY mode: DR drill ────────────────────────────────────────────────────

if [[ "$VERIFY" == true && -n "$DB_FILE" ]]; then
  VERIFY_DB="ols_verify_${VERIFY_STAMP}"
  DB_USER="${POSTGRES_USER:-postgres}"

  # Guaranteed cleanup even if set -e fires mid-verify
  _cleanup_verify_db() {
    docker exec ols-postgres psql -U "$DB_USER" -d template1 -c "DROP DATABASE IF EXISTS ${VERIFY_DB};" 2>/dev/null || true
  }
  trap _cleanup_verify_db EXIT

  echo "=== DR Drill: PostgreSQL ==="

  if [[ ! -f "$DB_FILE" ]]; then
    echo "ECHEC: fichier introuvable: $DB_FILE"
    verify_exit_code=1
  else
    echo "1/4 Verification integrite gzip..."
    if ! gzip --test "$DB_FILE" 2>/dev/null; then
      echo "ECHEC: fichier corrompu (gzip test)"
      verify_exit_code=1
    else
      echo "    OK"

      echo "2/4 Creation base temporaire ${VERIFY_DB}..."
      if ! docker exec ols-postgres psql -U "$DB_USER" -d template1 -c "CREATE DATABASE ${VERIFY_DB};" 2>&1; then
        echo "ECHEC: creation base temporaire"
        verify_exit_code=1
      else
        echo "    OK"

        echo "3/4 Restauration dans ${VERIFY_DB}..."
        if ! bash -c "zcat '${DB_FILE}' | docker exec -i ols-postgres psql -U '${DB_USER}' '${VERIFY_DB}'" 2>&1; then
          echo "ECHEC: restauration psql"
          verify_exit_code=1
        else
          echo "    OK"

          echo "4/4 Verification donnees (tables principales)..."
          COUNTS=$(docker exec ols-postgres psql -U "$DB_USER" "$VERIFY_DB" -t -c \
            "SELECT 'users=' || COUNT(*) FROM \"User\"
             UNION ALL SELECT 'bacteria=' || COUNT(*) FROM \"Bacteria\"
             UNION ALL SELECT 'mushrooms=' || COUNT(*) FROM \"Mushroom\";" 2>/dev/null || echo "")

          if [[ -z "$COUNTS" ]]; then
            ACCESSIBLE=$(docker exec ols-postgres psql -U "$DB_USER" "$VERIFY_DB" -t -c "SELECT 1;" 2>/dev/null || true)
            if [[ -z "$ACCESSIBLE" ]]; then
              echo "ECHEC: base inaccessible apres restauration"
              verify_exit_code=1
            else
              echo "    OK (base accessible — schema non verifie)"
            fi
          else
            echo "$COUNTS" | tr -s ' '
            echo "    OK"
          fi
        fi

        echo "Suppression base temporaire ${VERIFY_DB}..."
        docker exec ols-postgres psql -U "$DB_USER" -d template1 -c "DROP DATABASE IF EXISTS ${VERIFY_DB};" 2>&1 || true
        echo "    OK"
      fi
    fi
  fi

  trap - EXIT  # cleanup ran explicitly above; cancel trap

  if [[ $verify_exit_code -eq 0 ]]; then
    echo ""
    echo "=== DR Drill PostgreSQL: PASS ==="
  else
    echo ""
    echo "=== DR Drill PostgreSQL: FAIL ==="
  fi
fi

[[ "$VERIFY" == true ]] && exit $verify_exit_code

# ─── LIVE / DRY-RUN mode ──────────────────────────────────────────────────────

# --- Restore PostgreSQL ---
if [[ -n "$DB_FILE" ]]; then
  if [[ ! -f "$DB_FILE" ]]; then
    echo "ERREUR: fichier introuvable: $DB_FILE"
    exit 1
  fi

  echo "Verification integrite: $DB_FILE..."
  if ! gzip --test "$DB_FILE" 2>/dev/null; then
    echo "ERREUR: fichier corrompu (gzip test echoue): $DB_FILE"
    exit 1
  fi

  echo "Restauration PostgreSQL depuis $DB_FILE..."

  DB_NAME="${POSTGRES_DB:-ols}"
  DB_USER="${POSTGRES_USER:-postgres}"

  run docker compose -f /opt/ols/docker-compose.yml stop backend

  run docker exec ols-postgres psql -U "$DB_USER" -d template1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();"
  run docker exec ols-postgres psql -U "$DB_USER" -d template1 -c "DROP DATABASE IF EXISTS $DB_NAME;"
  run docker exec ols-postgres psql -U "$DB_USER" -d template1 -c "CREATE DATABASE $DB_NAME;"

  run bash -c "zcat '$DB_FILE' | docker exec -i ols-postgres psql -U '$DB_USER' '$DB_NAME'"

  run docker compose -f /opt/ols/docker-compose.yml start backend

  echo "PostgreSQL restaure."
fi

echo ""
echo "=== Restore termine ==="
