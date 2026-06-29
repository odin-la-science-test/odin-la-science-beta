---
title: 'coturn TURN relay — deploy & operations'
description: 'Self-hosted coturn TURN relay for WebRTC (#635 / AgDR-LOCAL-0014 trip-wire a). DEPLOYED + LIVE on prod 2026-06-18. Records the VALIDATED config — the original draft had 4 bugs that only surfaced against the real engine (see §7).'
last_updated: '2026-06-18'
audience: 'operator'
status: 'published'
agdr_refs:
  ['AgDR-LOCAL-0014', 'AgDR-0096', 'AgDR-0105', 'AgDR-0163', 'AgDR-0103', 'AgDR-0181', 'AgDR-0007']
tracks_issue: 635
---

# coturn TURN relay — deploy & operations

> **STATUS: LIVE on prod (`137.74.16.99`) since 2026-06-18.** The app code shipped in #635
> (backend `GET /turn-credentials`, frontend `use-video-call.ts`); the relay container +
> firewall + secret were deployed per this runbook. It now records the **validated** config
> — the original draft had 4 bugs that only surfaced against the real engine (§7).
> Prod-touching steps remain PO-gated per `AGENTS.local.md`.

## 0. Why

[AgDR-LOCAL-0014](../agdr/local/AgDR-LOCAL-0014-real-time-communication-stack.md) trip-wire
(a) fired (#635): WebRTC is STUN-only, so the ~10% of peers behind symmetric NAT can't
connect. coturn relays for them. The relay forwards **DTLS-SRTP ciphertext only** — it
cannot decrypt or record (RFC 5766 L3/L4), so the mesh's sovereignty property survives.

## 1. Credential model (no static password in the browser)

coturn runs in **`use-auth-secret`** (REST) mode: it and the backend share ONE secret. The
backend mints `username=<unix-expiry>:<userId>` + `credential=base64(HMAC-SHA1(secret, username))`;
coturn validates statelessly by recomputing the HMAC. The raw secret never reaches the SPA
— only the short-lived pair does. Do **not** also set `lt-cred-mech`/`user=`.

## 2. coturn service (spr-managed compose — template edit + sync)

`deploy/compose/docker-compose.yml` is **spr-managed** (AgDR-0007); edit the upstream
`sensa-paved-road` template + `spr sync`. The validated service:

```yaml
coturn:
  image: coturn/coturn:latest@sha256:<pinned-digest>
  container_name: {{PROJECT_NAME}}-coturn
  restart: unless-stopped
  network_mode: host # relay needs the full UDP range + correct NAT mapping
  # The secret + public IP CANNOT live in turnserver.conf — coturn does not
  # shell-substitute in its config file (§7.1). Inject on the command line; the
  # secret is read from its Docker-secret file like redis' requirepass.
  command:
    - sh
    - -c
    - 'exec turnserver -c /etc/coturn/turnserver.conf --static-auth-secret="$$(cat /run/secrets/coturn_static_auth_secret)" --external-ip="$${COTURN_EXTERNAL_IP}" --relay-ip="$${COTURN_EXTERNAL_IP}"'
  environment:
    COTURN_EXTERNAL_IP: ${COTURN_EXTERNAL_IP:-} # `:-`, NOT `:?` (§7.2)
  volumes:
    - ./coturn/turnserver.conf:/etc/coturn/turnserver.conf:ro
  secrets:
    - coturn_static_auth_secret
```

`turnserver.conf` — **NO** `static-auth-secret` / `external-ip` / `relay-ip` lines (those
are command-injected), and **NO** `-n` flag on the command (§7.3):

```
listening-port=3478
fingerprint
use-auth-secret
realm=odinlascience.fr
min-port=49160
max-port=49200
total-quota=100
no-tls
no-dtls
no-cli
```

Plain TURN over **3478 (UDP+TCP)** only; TURN-over-TLS (5349) is deferred (media is already
DTLS-SRTP; TLS needs a cert + DNS). Caddy does not proxy coturn (UDP). Backend
`TURN_URLS=turn:137.74.16.99:3478?transport=udp,turn:137.74.16.99:3478?transport=tcp`.

## 3. Firewall (MANUAL `ufw` — there is no ansible on this host)

UFW is the sole firewall, but it is **NOT ansible-managed on prod** — `deploy/ansible/`
does not exist (AgDR-0181/0102 describe the target, not today's reality). Open the ports
with a direct `ufw allow` (this is the correct action, not drift):

```
ufw allow 3478/udp ; ufw allow 3478/tcp   # TURN/STUN control
ufw allow 49160:49200/udp                 # bounded relay range (MUST equal min/max-port)
```

(5349 not opened — TLS deferred.) Open the relay range or ICE fails on closed ports. Open
the firewall **after** the container is verified running (§6) — internet ingress is the
last, verified step.

## 4. Secret

`COTURN_STATIC_AUTH_SECRET` (= the backend's `TURN_STATIC_AUTH_SECRET`) is shared by coturn
and the backend and MUST be identical. **Both read it from `/opt/ols/.env`** via compose env
substitution — the backend gets `TURN_STATIC_AUTH_SECRET: ${COTURN_STATIC_AUTH_SECRET}`,
**not** OVH Secret Manager (verified: JWT-class secrets flow via `.env` here; the OVH SM
loader only merges keys it actually holds). coturn (off-the-shelf) additionally needs it as
a Docker-secret file: `secrets/gen-secrets.sh` materialises
`/opt/ols/secrets/coturn_static_auth_secret` (**0644** in a 0700 dir — a non-root container
reads it; no trailing newline) from the `.env` value. Generate with `openssl rand -hex 32`.
`.env.example` carries the placeholder only (AgDR-0163; redact `[REDACTED]` in output).

## 5. Cutover (as executed 2026-06-18)

1. **Prod-prep** (reversible, no ingress): `.env` += `COTURN_STATIC_AUTH_SECRET` (openssl) +
   `COTURN_EXTERNAL_IP=137.74.16.99` + `TURN_URLS`; materialise the secret file
   (`gen-secrets.sh`); place `/opt/ols/coturn/turnserver.conf`.
2. **spr template:** add the coturn service + `turnserver.conf`; `spr sync`; PR → merge.
3. **Compose to prod:** `scp` the merged compose (api-deploy's scp source — note it does
   **not** include `coturn/`, so place `turnserver.conf` in step 1) + `docker compose
config -q` validate + swap (keep a `.bak`).
4. `docker compose up -d coturn` → verify it listens + the turnutils round-trip (§6).
5. `docker compose up -d backend` → recreates with the TURN env.
6. **Only then** `ufw allow` the ports (§3) — internet ingress last + verified.

## 6. Verify

- `docker logs ols-coturn` — listening on 3478, no errors.
- **Functional TURN test** (auth + allocation + relay round-trip) with coturn's own client
  and a backend-format cred (run in-container; the secret is never printed):

  ```sh
  SECRET=$(cat /opt/ols/secrets/coturn_static_auth_secret)
  U="$(( $(date +%s)+3600 )):test"
  P=$(printf %s "$U" | openssl dgst -sha1 -hmac "$SECRET" -binary | base64)
  docker exec ols-coturn turnutils_uclient -y -u "$U" -w "$P" -p 3478 -n 5 -m 1 127.0.0.1
  ```

  PASS = `tot_send_msgs == tot_recv_msgs` (relay round-trips). A 401 ⇒ §7.3; `tot_recv=0` ⇒ §7.4.

- From a browser, `GET /turn-credentials` returns `{urls,username,credential}` (authed), and
  a forced-symmetric-NAT call shows a `relay` candidate in `chrome://webrtc-internals`.

## 7. Gotchas that bit us (validated against the real engine 2026-06-18)

1. **Secret/IP cannot live in `turnserver.conf`.** coturn does not shell-substitute in its
   config — `static-auth-secret=$(cat …)` is read **literally** → broken. Inject on the
   command line (§2), reading the Docker-secret file like redis' `requirepass`.
2. **`COTURN_EXTERNAL_IP` is `:-`, not `:?`.** A `:?` fails `docker compose` parse for EVERY
   command (incl. `up -d backend`) when the co-tenant `.env.staging` lacks the var.
3. **No `-n`.** `turnserver -n` tells coturn to **ignore the config file** → no
   `use-auth-secret` → every credential returns **401**.
4. **`--relay-ip` is required.** A host-network coturn discovers every docker bridge and
   spreads relay sockets across them, so the round-trip never completes (`tot_recv=0`). Pin
   relays to the public IP: `--relay-ip=${COTURN_EXTERNAL_IP}`.

## 8. Future

- **TURN-over-TLS (5349):** add a cert + `turn.<domain>` DNS, drop `no-tls`/`no-dtls`, open 5349.
- **ansible-manage** the UFW rules (+ the Forgejo runner config) once `deploy/ansible/` exists
  (AgDR-0102) — today both are hand-managed on the host.

---

**Governing decision:** [AgDR-LOCAL-0014](../agdr/local/AgDR-LOCAL-0014-real-time-communication-stack.md)
(trip-wire a, crossed #635). **Tracks:** #635. **Status:** coturn deployed + verified LIVE on
prod 2026-06-18.
