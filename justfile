set windows-shell := ["pwsh", "-NoLogo", "-Command"]
set shell := ["bash", "-euo", "pipefail", "-c"]

# Default: list available recipes.
[group('setup')]
default:
    @just --list

# Install all workspace dependencies.
[group('setup')]
install:
    pnpm install

# Run the full local quality gate (lint + typecheck + test).
[group('quality')]
check: lint typecheck test

# Build all packages via Turborepo.
[group('quality')]
build:
    pnpm turbo run build

# Run dev mode across all apps.
[group('quality')]
dev:
    pnpm turbo run dev

# Lint all packages.
[group('quality')]
lint:
    pnpm turbo run lint

# Typecheck all packages.
[group('quality')]
typecheck:
    pnpm turbo run typecheck

# Run all tests.
[group('quality')]
test:
    pnpm turbo run test

# Format the entire repo with Prettier.
[group('quality')]
format:
    pnpm format

# Check formatting without writing.
[group('quality')]
format-check:
    pnpm format:check

# Run the architectural fitness checks (Tier 1+2 verifiers).
[group('quality')]
fitness:
    pnpm fitness:check

# Clean all build artefacts and caches.
[group('setup')]
clean:
    pnpm turbo run clean
    rm -rf node_modules **/node_modules **/dist **/build **/.turbo **/.next

# === Session lifecycle (AgDR-0168/0169/0171 Phase B refonte) ============================
# Unified surface for the dual-agent design (opencode + Claude Code first-class):
#   - `work`        : create OR resume a session on the VPS (idempotent, SSH-dispatch transparent).
#   - `sessions`    : interactive picker (see / new / resume / stop), inspired by Claude Code's session list UX.
#   - `work-stop`   : stop the systemd-user service (worktree preserved — resume with `just work <slug>`).
#   - `work-remove` : nuke the worktree + branch (destructive cleanup after merge).
# The agent runs detached on the VPS as `spr-session@<slug>.service` (template in `deploy/systemd/`),
# dispatching on `$AI_AGENT` (opencode|claude-code). PC/phone are remote viewers via the agent's native
# client (claude.ai/code for CC, SSH-tunnel + browser for opencode). The previous `pilot-*` recipes
# (opencode-serve foreground HTTP + Basic auth) are absorbed into this surface and retired.

# Create OR resume a session. Idempotent: if the service is already active, prints connection info.
# When run off the VPS, SSH-dispatches transparently (export SPR_VPS=user@host on the operator side).
# Usage: just work [<slug>]   — slug optional, defaults to task-YYYYMMDD-HHMMSS.
[group('session')]
work slug="":
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "${SPR_HOST_ROLE:-}" != "vps" ]; then
      # bash -lc sources ~/.profile → mise shims in PATH for `just` (debian
      # default ~/.bashrc returns early when non-interactive, so the durable
      # PATH must live in ~/.profile and we must force a login shell here).
      exec ssh "${SPR_VPS:-debian@137.74.16.99}" "bash -lc 'cd ${SPR_VPS_REPO:-OLS} && just work {{slug}}'"
    fi
    SLUG="{{slug}}"
    if [ -z "$SLUG" ]; then SLUG="task-$(date +%Y%m%d-%H%M%S)"; fi
    REPO="$(basename "$(pwd)")"
    AGENT="${AI_AGENT:-claude-code}"
    UNIT="spr-session@${SLUG}.service"
    if systemctl --user is-active --quiet "$UNIT"; then
      echo "Session '${SLUG}' already active (no spawn)."
    else
      WT="../${REPO}-${SLUG}"
      # 4 worktree states to handle:
      #  (a) registered with git and dir present  → use as-is
      #  (b) dir present but not registered (post-VPS-restart corner case) → re-attach
      #  (c) branch exists but no worktree (after work-remove that only zapped the dir) → reuse branch
      #  (d) fresh                                              → create both
      if ! git worktree list --porcelain | grep -q "/${REPO}-${SLUG}\$"; then
        if [ -d "${WT}" ]; then
          git worktree add "${WT}" "feat/${SLUG}" 2>/dev/null || git worktree add "${WT}"
        elif git show-ref --verify --quiet "refs/heads/feat/${SLUG}"; then
          git worktree add "${WT}" "feat/${SLUG}"
        else
          git worktree add "${WT}" -b "feat/${SLUG}"
        fi
      fi
      cd "${WT}"
      # pnpm install is idempotent — no-op (~1s verify) if node_modules matches the lockfile.
      pnpm install --prefer-frozen-lockfile
      systemctl --user start "$UNIT"
      sleep 1
      if ! systemctl --user is-active --quiet "$UNIT"; then
        echo "FAIL: $UNIT failed to start. Inspect: journalctl --user -u $UNIT -n 50" >&2
        exit 1
      fi
      echo "Session '${SLUG}' started."
    fi
    case "$AGENT" in
      claude-code) echo "Pilot: https://claude.ai/code  (look for session named '${SLUG}')" ;;
      opencode)    echo "Pilot: SSH tunnel 4096 → http://localhost:4096 (slug '${SLUG}')" ;;
    esac

# Interactive session picker — table + actions (see / new / resume / stop / quit).
# SSH-dispatches transparently like `just work`.
[group('session')]
sessions:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "${SPR_HOST_ROLE:-}" != "vps" ]; then
      exec ssh -t "${SPR_VPS:-debian@137.74.16.99}" "bash -lc 'cd ${SPR_VPS_REPO:-OLS} && just sessions'"
    fi
    AGENT="${AI_AGENT:-claude-code}"
    echo ""
    echo "  Sessions  (agent: ${AGENT})"
    echo "  ──────────────────────────────────────────"
    SLUGS=()
    i=0
    while IFS= read -r unit; do
      [ -z "$unit" ] && continue
      slug="${unit#spr-session@}"; slug="${slug%.service}"
      [ "$slug" = "$unit" ] && continue
      i=$((i+1))
      SLUGS+=("$slug")
      st="$(systemctl --user is-active "$unit" 2>/dev/null || true)"
      case "$st" in active) icon="●" ;; *) icon="○" ;; esac
      printf "   %d  %s %-24s %s\n" "$i" "$icon" "$slug" "$st"
    done < <(systemctl --user list-units --type=service --all --no-legend --plain 'spr-session@*.service' 2>/dev/null | awk '{print $1}')
    [ "$i" -eq 0 ] && echo "   (no sessions)"
    echo "  ──────────────────────────────────────────"
    echo "  Actions: [1-${i}] resume   [n]ew   [s N] stop   [r N] remove   [q]uit"
    echo "           (stop preserves the worktree; remove nukes the branch+worktree)"
    read -rp "  > " action
    case "$action" in
      ""|q|Q) exit 0 ;;
      n|N)
        read -rp "  slug ? " ns
        [ -z "$ns" ] && { echo "  empty slug, aborting"; exit 1; }
        exec just work "$ns" ;;
      s\ *|S\ *)
        n="${action#? }"
        idx=$((n - 1))
        [ "$idx" -lt 0 ] || [ "$idx" -ge "${#SLUGS[@]}" ] && { echo "  invalid number"; exit 1; }
        exec just work-stop "${SLUGS[$idx]}" ;;
      r\ *|R\ *)
        n="${action#? }"
        idx=$((n - 1))
        [ "$idx" -lt 0 ] || [ "$idx" -ge "${#SLUGS[@]}" ] && { echo "  invalid number"; exit 1; }
        exec just work-remove "${SLUGS[$idx]}" ;;
      [0-9]*)
        idx=$((action - 1))
        [ "$idx" -lt 0 ] || [ "$idx" -ge "${#SLUGS[@]}" ] && { echo "  invalid number"; exit 1; }
        exec just work "${SLUGS[$idx]}" ;;
      *) echo "  unknown action"; exit 1 ;;
    esac

# Stop a session (kill the systemd-user service, preserve the worktree).
# Resume later with `just work <slug>`. For destructive cleanup, see `just work-remove`.
# Usage: just work-stop <slug>
[group('session')]
work-stop slug:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "${SPR_HOST_ROLE:-}" != "vps" ]; then
      exec ssh "${SPR_VPS:-debian@137.74.16.99}" "bash -lc 'cd ${SPR_VPS_REPO:-OLS} && just work-stop {{slug}}'"
    fi
    systemctl --user stop "spr-session@{{slug}}.service" 2>/dev/null || true
    systemctl --user reset-failed "spr-session@{{slug}}.service" 2>/dev/null || true
    echo "Session '{{slug}}' stopped. Worktree preserved (resume with: just work {{slug}})."

# Destructive: tear down a worktree + branch after merge/abort (irreversible).
# Stops the service first if still active. Usage: just work-remove <slug>
[group('session')]
work-remove slug:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "${SPR_HOST_ROLE:-}" != "vps" ]; then
      exec ssh "${SPR_VPS:-debian@137.74.16.99}" "bash -lc 'cd ${SPR_VPS_REPO:-OLS} && just work-remove {{slug}}'"
    fi
    systemctl --user stop "spr-session@{{slug}}.service" 2>/dev/null || true
    systemctl --user reset-failed "spr-session@{{slug}}.service" 2>/dev/null || true
    REPO="$(basename "$(pwd)")"
    git worktree remove "../${REPO}-{{slug}}" 2>/dev/null || true
    git branch -d "feat/{{slug}}" 2>/dev/null || true
    echo "Worktree and branch for '{{slug}}' removed."

# Show LLM spend last 30 days per virtual key x model (AgDR-0174 extension).
[group('llm')]
llm-stats:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${LITELLM_BASE_URL:?LITELLM_BASE_URL not set}"
    : "${LITELLM_MASTER_KEY:?LITELLM_MASTER_KEY not set}"
    START="$(date -u -d '30 days ago' +%Y-%m-%d 2>/dev/null || date -u -v-30d +%Y-%m-%d)"
    curl -sS "${LITELLM_BASE_URL}/spend/logs?startTime=${START}" \
      -H "Authorization: Bearer ${LITELLM_MASTER_KEY}" \
      | jq -r '["KEY_ALIAS","MODEL","SPEND_EUR"], (.[] | [.api_key_alias // "?", .model // "?", (.spend | tostring)]) | @tsv' \
      | column -t
    echo ""
    echo "Attribution: per-virtual-key (api_key_alias) × per-model. For per-x-litellm-tags slicing (agent type) query /spend/logs directly; for per-session, see AgDR-0174 Langfuse trip-wire."

# Show remaining budget for the current virtual key (AgDR-0174 extension).
[group('llm')]
llm-budget:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${LITELLM_BASE_URL:?LITELLM_BASE_URL not set}"
    : "${LITELLM_VIRTUAL_KEY:?LITELLM_VIRTUAL_KEY not set}"
    : "${LITELLM_MASTER_KEY:?LITELLM_MASTER_KEY not set}"
    curl -sS "${LITELLM_BASE_URL}/key/info?key=${LITELLM_VIRTUAL_KEY}" \
      -H "Authorization: Bearer ${LITELLM_MASTER_KEY}" \
      | jq '{ alias: .info.key_alias, spend: .info.spend, max_budget: .info.max_budget, remaining: ((.info.max_budget // 0) - (.info.spend // 0)) }'
    echo ""
    echo "Note: LiteLLM auto-fires a budget_alerts webhook to ntfy at the 80% threshold per AgDR-0174 extension — if remaining < 20% you should already have received a notification."

# Open the LiteLLM spend Grafana dashboard in the default browser (AgDR-0174 extension).
[group('llm')]
llm-dashboard:
    @URL="${GRAFANA_URL:-http://localhost:3000}/d/litellm-spend"; \
      (xdg-open "$URL" 2>/dev/null) || (open "$URL" 2>/dev/null) || (start "$URL" 2>/dev/null) || echo "open manually: $URL"

# Mint a per-dev LiteLLM virtual key (admin, AgDR-0174). Distribute the printed
# `key` value to the dev — they set it as LITELLM_VIRTUAL_KEY in their .env.
# Usage: just llm-mint-key dev-alice              # default 50 EUR / 30d
#        just llm-mint-key dev-alice 100          # custom budget
[group('llm')]
llm-mint-key alias budget="50":
    #!/usr/bin/env bash
    set -euo pipefail
    : "${LITELLM_BASE_URL:?LITELLM_BASE_URL not set}"
    : "${LITELLM_MASTER_KEY:?LITELLM_MASTER_KEY not set}"
    curl -sSf -X POST "${LITELLM_BASE_URL}/key/generate" \
      -H "Authorization: Bearer ${LITELLM_MASTER_KEY}" \
      -H "Content-Type: application/json" \
      -d "{\"key_alias\":\"{{alias}}\",\"max_budget\":{{budget}},\"budget_duration\":\"30d\"}" \
      | jq -r '"alias:  " + .key_alias + "\nkey:    " + .key + "\nbudget: " + (.max_budget|tostring) + " EUR / 30d"'
    echo ""
    echo "Distribute the 'key' value to the dev — they set it as LITELLM_VIRTUAL_KEY in their local .env."

# Revoke a LiteLLM virtual key by alias (admin, AgDR-0174).
# Usage: just llm-revoke-key dev-alice
[group('llm')]
llm-revoke-key alias:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${LITELLM_BASE_URL:?LITELLM_BASE_URL not set}"
    : "${LITELLM_MASTER_KEY:?LITELLM_MASTER_KEY not set}"
    curl -sSf -X POST "${LITELLM_BASE_URL}/key/delete" \
      -H "Authorization: Bearer ${LITELLM_MASTER_KEY}" \
      -H "Content-Type: application/json" \
      -d "{\"key_aliases\":[\"{{alias}}\"]}" >/dev/null
    echo "virtual key '{{alias}}' revoked"

# Pull the 4 stack-level secrets from OVH Secret Manager and write deploy/compose/.env.llm
# (chmod 600). Compose stack reads it via --env-file at up time (AgDR-0174 + AgDR-0105).
# Run once after seeding the secrets (see fragments/runbooks/anthropic-direct-and-openrouter-with-litellm-proxy.md).
[group('llm')]
llm-bootstrap-env:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${OVH_SECRET_MANAGER_ADDR:?OVH Secret Manager not configured (AgDR-0105) — set OVH_SECRET_MANAGER_ADDR/_CERT/_KEY}"
    osm() { curl -sf --cert "$OVH_SECRET_MANAGER_CERT" --key "$OVH_SECRET_MANAGER_KEY" ${OVH_SECRET_MANAGER_CA:+--cacert "$OVH_SECRET_MANAGER_CA"} "${OVH_SECRET_MANAGER_ADDR%/}/v1/secret/data/$1" | jq -r ".data.data.$2"; }
    OUT="deploy/compose/.env.llm"
    mkdir -p "$(dirname "$OUT")"
    {
      echo "# Auto-generated by 'just llm-bootstrap-env' — DO NOT COMMIT (gitignored)"
      echo "ANTHROPIC_API_KEY=$(osm llm/anthropic api_key)"
      echo "OPENROUTER_API_KEY=$(osm llm/openrouter api_key)"
      echo "LITELLM_MASTER_KEY=$(osm llm/litellm master_key)"
      echo "LITELLM_DB_PASSWORD=$(osm llm/litellm db_password)"
      echo "NTFY_BUDGET_WEBHOOK_URL=$(osm ntfy/budget_webhook url 2>/dev/null || echo '')"
    } > "$OUT"
    chmod 600 "$OUT"
    echo "wrote $OUT (chmod 600)"
    echo "next: just llm-stack-up"

# Bring up the LiteLLM stack (AgDR-0174). Reads deploy/compose/.env.llm.
[group('llm')]
llm-stack-up:
    @[ -f deploy/compose/.env.llm ] || { echo "FAIL: deploy/compose/.env.llm missing — run 'just llm-bootstrap-env' first" >&2; exit 1; }
    docker compose --env-file deploy/compose/.env.llm -f deploy/compose/docker-compose.llm.yml up -d

# Tear down the LiteLLM stack (AgDR-0174). Keeps the postgres volume.
[group('llm')]
llm-stack-down:
    docker compose --env-file deploy/compose/.env.llm -f deploy/compose/docker-compose.llm.yml down

# Bring up the ntfy stack (AgDR-0170). Server config is templates/deploy/ntfy/server.yml;
# no secrets at deploy time (user.db built up at runtime via 'just ntfy-add-user').
[group('ntfy')]
ntfy-stack-up:
    docker compose -f deploy/compose/docker-compose.ntfy.yml up -d

# Tear down the ntfy stack (AgDR-0170). Keeps the user.db + cache volumes.
[group('ntfy')]
ntfy-stack-down:
    docker compose -f deploy/compose/docker-compose.ntfy.yml down

# Onboard a dev: create ntfy user + topic ACL + Bearer token, save to OVH Secret Manager,
# print connection details for distribution (AgDR-0170).
# Usage: just ntfy-add-user alice    # creates user 'alice' + topic 'dev-alice'
[group('ntfy')]
ntfy-add-user username:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${NTFY_DOMAIN:?NTFY_DOMAIN not set (e.g. ntfy.example.com)}"
    NTFY_COMPOSE="deploy/compose/docker-compose.ntfy.yml"
    PASSWORD="$(openssl rand -hex 16)"
    TOPIC="dev-{{username}}"
    docker compose -f "$NTFY_COMPOSE" exec -T -e NTFY_PASSWORD="$PASSWORD" ntfy \
      ntfy user add "{{username}}" >/dev/null
    docker compose -f "$NTFY_COMPOSE" exec -T ntfy \
      ntfy access "{{username}}" "$TOPIC" rw >/dev/null
    TOKEN="$(docker compose -f "$NTFY_COMPOSE" exec -T ntfy ntfy token add "{{username}}" 2>&1 | grep -oE 'tk_[A-Za-z0-9_]+' | head -1)"
    curl -sf --cert "$OVH_SECRET_MANAGER_CERT" --key "$OVH_SECRET_MANAGER_KEY" ${OVH_SECRET_MANAGER_CA:+--cacert "$OVH_SECRET_MANAGER_CA"} \
      "${OVH_SECRET_MANAGER_ADDR%/}/v1/secret/data/ntfy/devs/{{username}}" \
      -H 'Content-Type: application/json' \
      -d "{\"data\":{\"password\":\"$PASSWORD\",\"token\":\"$TOKEN\",\"topic\":\"$TOPIC\"}}" >/dev/null
    echo ""
    echo "User '{{username}}' provisioned. Distribute to the dev:"
    echo "  NTFY_URL=https://${NTFY_DOMAIN}"
    echo "  NTFY_TOPIC=${TOPIC}"
    echo "  NTFY_TOKEN=${TOKEN}"
    echo ""
    echo "Dev also subscribes to topic '${TOPIC}' in the ntfy iOS/Android app."

# Offboard a dev: revoke all Bearer tokens, delete user + ACL, drop the OVH Secret Manager record (AgDR-0170).
# Usage: just ntfy-revoke-user alice
[group('ntfy')]
ntfy-revoke-user username:
    #!/usr/bin/env bash
    set -euo pipefail
    NTFY_COMPOSE="deploy/compose/docker-compose.ntfy.yml"
    docker compose -f "$NTFY_COMPOSE" exec -T ntfy ntfy user remove "{{username}}" >/dev/null || true
    curl -sf -X DELETE --cert "$OVH_SECRET_MANAGER_CERT" --key "$OVH_SECRET_MANAGER_KEY" ${OVH_SECRET_MANAGER_CA:+--cacert "$OVH_SECRET_MANAGER_CA"} \
      "${OVH_SECRET_MANAGER_ADDR%/}/v1/secret/metadata/ntfy/devs/{{username}}" 2>/dev/null || true
    echo "User '{{username}}' revoked (tokens, ACL, OVH Secret Manager secret cleared)."

# Sanity-check a topic by publishing a test message (AgDR-0170).
# Usage: just ntfy-send-test dev-alice "hello from just"
[group('ntfy')]
ntfy-send-test topic message="test message from just":
    #!/usr/bin/env bash
    set -euo pipefail
    : "${NTFY_URL:?NTFY_URL not set (export from your .env)}"
    : "${NTFY_TOKEN:?NTFY_TOKEN not set (export from your .env)}"
    curl -sSf -X POST "${NTFY_URL}/{{topic}}" \
      -H "Authorization: Bearer ${NTFY_TOKEN}" \
      -H "Title: ntfy-send-test" \
      -d "{{message}}"
    echo ""
    echo "(check your phone — message should arrive within a couple seconds)"

# Mint a NetBird setup key for a new peer (phone / laptop), distribute to the
# user (AgDR-0189). Default 7-day expiry.
# Usage: just netbird-mint-setup-key dev-alice-phone           # 7d
#        just netbird-mint-setup-key dev-alice-phone 30        # custom days
[group('netbird')]
netbird-mint-setup-key name expires_days="7":
    #!/usr/bin/env bash
    set -euo pipefail
    : "${NETBIRD_MANAGEMENT_URL:?NETBIRD_MANAGEMENT_URL not set (e.g. https://netbird.YOUR_DOMAIN)}"
    : "${NETBIRD_API_TOKEN:?NETBIRD_API_TOKEN not set (admin PAT from dashboard)}"
    EXPIRES=$(( {{expires_days}} * 86400 ))
    curl -sSf -X POST "${NETBIRD_MANAGEMENT_URL}/api/setup-keys" \
      -H "Authorization: Token ${NETBIRD_API_TOKEN}" \
      -H "Content-Type: application/json" \
      -d "{\"name\":\"{{name}}\",\"type\":\"reusable\",\"expires_in\":${EXPIRES}}" \
      | jq -r '"name: " + .name + "\nkey:  " + .key + "\nid:   " + .id'
    echo ""
    echo "Distribute the 'key' to the user — they paste it during NetBird mobile app onboarding (or 'netbird up --setup-key=...' for CLI)."

# Revoke a NetBird setup key by id (AgDR-0189).
# Usage: just netbird-revoke-setup-key <id>
[group('netbird')]
netbird-revoke-setup-key key_id:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${NETBIRD_MANAGEMENT_URL:?}"
    : "${NETBIRD_API_TOKEN:?}"
    curl -sSf -X DELETE "${NETBIRD_MANAGEMENT_URL}/api/setup-keys/{{key_id}}" \
      -H "Authorization: Token ${NETBIRD_API_TOKEN}"
    echo "setup key {{key_id}} revoked"

# List active NetBird peers with name / IP / OS / last seen / status (AgDR-0189).
[group('netbird')]
netbird-list-peers:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${NETBIRD_MANAGEMENT_URL:?}"
    : "${NETBIRD_API_TOKEN:?}"
    curl -sSf "${NETBIRD_MANAGEMENT_URL}/api/peers" \
      -H "Authorization: Token ${NETBIRD_API_TOKEN}" \
      | jq -r '["NAME","IP","OS","LAST_SEEN","STATUS"], (.[] | [.name, .ip, .os, .last_seen, (if .connected then "online" else "offline" end)]) | @tsv' \
      | column -t

# Pull observability-stack secrets from OVH Secret Manager and write deploy/compose/.env.obs
# (chmod 600). Compose stack reads it via --env-file at up time
# (AgDR-0123 Prometheus + AgDR-0124 Grafana + AgDR-0125 Loki + AgDR-0126 GlitchTip
# + AgDR-0127 Tempo + AgDR-0105 OVH Secret Manager).
[group('observability')]
obs-bootstrap-env:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${OVH_SECRET_MANAGER_ADDR:?OVH Secret Manager not configured (AgDR-0105) — set OVH_SECRET_MANAGER_ADDR/_CERT/_KEY}"
    osm() { curl -sf --cert "$OVH_SECRET_MANAGER_CERT" --key "$OVH_SECRET_MANAGER_KEY" ${OVH_SECRET_MANAGER_CA:+--cacert "$OVH_SECRET_MANAGER_CA"} "${OVH_SECRET_MANAGER_ADDR%/}/v1/secret/data/$1" | jq -r ".data.data.$2"; }
    OUT="deploy/compose/.env.obs"
    mkdir -p "$(dirname "$OUT")"
    {
      echo "# Auto-generated by 'just obs-bootstrap-env' — DO NOT COMMIT (gitignored)"
      echo "GLITCHTIP_DB_PASSWORD=$(osm observability/glitchtip db_password)"
      echo "GLITCHTIP_SECRET_KEY=$(osm observability/glitchtip secret_key)"
      echo "GRAFANA_ADMIN_PASSWORD=$(osm observability/grafana admin_password)"
      echo "SMTP_USER=$(osm smtp/infomaniak user)"
      echo "SMTP_PASSWORD=$(osm smtp/infomaniak password)"
    } > "$OUT"
    chmod 600 "$OUT"
    echo "wrote $OUT (chmod 600)"
    echo "next: bring up your main compose — observability (Prometheus/Grafana/Loki/Tempo/GlitchTip) is embedded there and reads this .env.obs"

# NOTE: the standalone `obs-stack-up` / `obs-stack-down` recipes were removed. They drove a
# separate `docker-compose.observability.yml`, deleted as a divergent, weaker duplicate (no
# requirepass, separate GlitchTip DB, no network → "deployed by nothing") — AgDR-0126. The
# observability services are now embedded in the consumer's main compose and come up with it;
# `obs-bootstrap-env` above still provisions the `.env.obs` that the embedded stack reads.

# System 2 — Agent behavior overrides (AgDR-0159 extension). Operates on
# AGENTS.local.md (gitignored, transient, per-dev). Distinct from System 1
# (`agdr-override-*` recipes below) which operates on agdr.overrides.yaml +
# docs/agdr/local/AgDR-LOCAL-*.md per AgDR-0006.

# Append a transient project-local agent behavior override to AGENTS.local.md.
[group('agent-override')]
agent-override-add text:
    #!/usr/bin/env bash
    set -euo pipefail
    [ -f AGENTS.local.md ] || { echo "AGENTS.local.md missing — re-run spr init" >&2; exit 1; }
    printf '\n## Override added %s\n\n%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "{{text}}" >> AGENTS.local.md
    echo "Override appended to AGENTS.local.md."

# Print the current AGENTS.local.md content.
[group('agent-override')]
agent-override-show:
    @if [ -f AGENTS.local.md ]; then cat AGENTS.local.md; else echo "(no AGENTS.local.md)"; fi

# Empty AGENTS.local.md, keep the leading header comment.
[group('agent-override')]
agent-override-clear:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ ! -f AGENTS.local.md ]; then echo "(no AGENTS.local.md)"; exit 0; fi
    # Keep only the line range from the first `<!--` through the matching `-->`.
    awk 'BEGIN{keep=1} /^# AGENTS.local.md/{print; next} /^<!--/{print; inside=1; next} inside && /-->/{print; inside=0; exit} inside{print}' AGENTS.local.md > AGENTS.local.md.tmp
    mv AGENTS.local.md.tmp AGENTS.local.md
    echo "AGENTS.local.md cleared (header preserved)."

# System 1 — Paved-road decision overrides (AgDR-0006). Operates on
# agdr.overrides.yaml (trivial disables, committed) + docs/agdr/local/AgDR-LOCAL-NNNN-*.md
# (substantive overrides, committed). Distinct from System 2 (`agent-override-*` recipes
# above) which operates on AGENTS.local.md per AgDR-0159.
#
# IMPORTANT — use these only for BUSINESS DOMAIN overrides non-generalizable to any
# SaaS. Engineering patterns are paved-road material : if you find yourself reaching
# for a disable on an engineering AgDR (Idempotency, healthcheck split, etc.), the
# right move is to refacto the consumer to adopt the paved-road, OR to rewrite-over
# the paved-road AgDR upstream — not to disable.

# Append a disable entry to agdr.overrides.yaml. agdr arg = AgDR-NNNN ; rationale = short comment.
[group('agdr-override')]
agdr-override-disable agdr rationale:
    #!/usr/bin/env bash
    set -euo pipefail
    case "{{agdr}}" in AgDR-[0-9][0-9][0-9][0-9]) ;; *) echo "FAIL: agdr must match AgDR-NNNN (4 digits), got '{{agdr}}'" >&2; exit 1 ;; esac
    if [ ! -f agdr.overrides.yaml ]; then
        cat > agdr.overrides.yaml <<'EOF'
    # agdr.overrides.yaml — disabled paved-road AgDRs for this project (AgDR-0006).
    # Use ONLY for non-generalizable business-domain disables. Engineering patterns
    # belong in the paved-road, not as local disables.
    disabled:
    EOF
    fi
    if grep -qE "^\s*-\s+{{agdr}}\b" agdr.overrides.yaml; then
        echo "FAIL: {{agdr}} already disabled in agdr.overrides.yaml" >&2
        exit 1
    fi
    printf '  - %s  # %s\n' '{{agdr}}' '{{rationale}}' >> agdr.overrides.yaml
    echo "Disabled {{agdr}} in agdr.overrides.yaml. Run 'just verify' (when wired) to validate R31."

# Scaffold a new AgDR-LOCAL file at docs/agdr/local/AgDR-LOCAL-NNNN-<slug>.md. slug = kebab-case.
[group('agdr-override')]
agdr-override-local-new slug:
    #!/usr/bin/env bash
    set -euo pipefail
    case "{{slug}}" in [a-z0-9-]*) ;; *) echo "FAIL: slug must be kebab-case (a-z0-9-), got '{{slug}}'" >&2; exit 1 ;; esac
    mkdir -p docs/agdr/local
    # Find next number
    last=$(ls docs/agdr/local/AgDR-LOCAL-[0-9][0-9][0-9][0-9]-*.md 2>/dev/null | sed -E 's|.*AgDR-LOCAL-([0-9]{4})-.*|\1|' | sort -n | tail -1)
    if [ -z "$last" ]; then next="0001"; else next=$(printf '%04d' $((10#$last + 1))); fi
    file="docs/agdr/local/AgDR-LOCAL-${next}-{{slug}}.md"
    [ -e "$file" ] && { echo "FAIL: $file already exists" >&2; exit 1; }
    cat > "$file" <<EOF
    ---
    id: AgDR-LOCAL-${next}
    timestamp: $(date -u +%Y-%m-%dT%H:%M:%SZ)
    agent: human
    trigger: user-prompt
    status: draft
    language: en
    license: not-applicable
    license_osi: not-applicable
    cost_model: not-applicable
    boring_choice: boring
    synthesis_kind: standard-adoption
    # Optional — uncomment if this AgDR-LOCAL supersedes a paved-road AgDR :
    # supersedes: AgDR-NNNN
    tier: 3
    ---

    # {{slug}} — TODO: rewrite as a Y-statement

    > In the context of <X>, where <Y is true>, I decided <decision>, to achieve <goal>, accepting <tradeoff>.

    ## Context

    TODO: project-domain-specific justification for why this can't be generalized to the paved-road.

    ## Options Considered

    | Option | Pros | Cons |
    |---|---|---|
    | **A — chosen** | — | — |

    ## Decision

    TODO

    ## Consequences

    TODO

    ## Baseline & Deviations

    **Baseline:** N/A — project-domain-specific decision.

    ## Artifacts

    - TODO
    EOF
    echo "Created $file. Fill in TODOs, then 'git add' and commit."

# List current paved-road decision overrides (agdr.overrides.yaml disables + docs/agdr/local/ files).
[group('agdr-override')]
agdr-override-list:
    #!/usr/bin/env bash
    set -euo pipefail
    echo "=== agdr.overrides.yaml (System 1 disables) ==="
    if [ -f agdr.overrides.yaml ]; then cat agdr.overrides.yaml; else echo "(no agdr.overrides.yaml)"; fi
    echo ""
    echo "=== docs/agdr/local/ (System 1 substantive overrides) ==="
    if [ -d docs/agdr/local ] && ls docs/agdr/local/AgDR-LOCAL-*.md >/dev/null 2>&1; then
        for f in docs/agdr/local/AgDR-LOCAL-*.md; do
            id=$(sed -n 's/^id: //p' "$f" | head -1)
            title=$(sed -n 's/^# //p' "$f" | head -1)
            supersedes=$(sed -n 's/^supersedes: //p' "$f" | head -1)
            printf '  %-20s %s%s\n' "$id" "$title" "${supersedes:+  (supersedes $supersedes)}"
        done
    else
        echo "(no AgDR-LOCAL files)"
    fi

# Forgejo runners: see deploy/keda/ — KEDA on k3s is the paved-road autoscaler
# per AgDR-0107 §Autoscaler. A long-lived Compose runner pool is explicitly
# rejected (no scale-to-zero, no burst, diverges from one-job ephemeral
# mandate); the previous `runner-pool-*` recipes were dropped together with
# the Compose runner service in templates/deploy/forgejo/compose.yml.
