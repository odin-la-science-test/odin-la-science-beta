---
title: 'Remote piloting of opencode serve'
description: 'How to drive a long-running OpenCode agent remotely — push (ntfy) + piloting (opencode serve), per AgDR-0171.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0171', 'AgDR-0170']
---

# Remote piloting of `opencode serve` (AgDR-0171)

How to drive a long-running OpenCode agent from a phone/laptop away from the dev
machine. Two layers: a **push** surface (ntfy, AgDR-0170) tells you when the
agent needs you; a **piloting** surface (`opencode serve`, this runbook) lets you
respond. `opencode serve` can edit files and run tools, so it is **never** exposed
publicly through Caddy — reach it only over a private network (SSH tunnel by
default, NetBird VPN for phones, AgDR-0189).

## Recipes (the mechanism)

| Recipe                       | What it does                                                                                                                                                                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `just pilot-start [port]`    | Starts `opencode serve` (default `:4096`) in the background, prints the piloting URL + how to reach it, sets `PILOT_URL` so ntfy pushes embed a `Click` action. Reads `OPENCODE_SERVER_PASSWORD` (HTTP Basic, user `opencode`) from the secret store, else the env var. |
| `just pilot-stop`            | Kills the server (PID file) and cleans up.                                                                                                                                                                                                                              |
| `just pilot-rotate-password` | Rotates the server password (hygiene).                                                                                                                                                                                                                                  |

There is intentionally no `/pilot` slash command — the recipes carry no
agent-state logic beyond `just`, per AgDR-0159.

## Layer 1 — SSH port-forward (default, no VPN)

The boring, zero-extra-infra path. On the dev machine:

```sh
just pilot-start        # starts opencode serve on :4096
```

From the piloting device (laptop), tunnel the port over SSH and open it locally:

```sh
ssh -N -L 4096:localhost:4096 <user>@<dev-host>
# then browse/POST to http://localhost:4096 (HTTP Basic: opencode / <password>)
```

The SSH tunnel is the single point of session failure — if it drops, re-run it;
`opencode serve` keeps running (it was started with `nohup`).

## Layer 2 — NetBird VPN (phones, AgDR-0189)

For a phone (no SSH client), put the dev host and the phone on the NetBird mesh
and reach `opencode serve` at the dev host's NetBird IP — no port-forward, works
over carrier NAT. Setup:

1. NetBird management must be deployed and reachable (see AgDR-0189 + the
   `netbird-*` just recipes; requires the `netbird.<domain>` DNS record + the VPN
   ports open on the host firewall).
2. Install the NetBird app on the phone, enrol it with a setup key.
3. Run the NetBird agent on the dev host (same tenant).
4. `just pilot-start`; reach `http://<dev-host-netbird-ip>:4096` from the phone.
5. ntfy (AgDR-0170) pushes a `Click` action pointing at `PILOT_URL` — tap it to
   jump straight to the session.

`just netbird-list-peers` shows enrolled devices; `just netbird-revoke-setup-key`
revokes a key.

## Security

- Never route `opencode serve` through public Caddy (AgDR-0103 is product traffic
  only). Private-network reach only.
- HTTP Basic alone is brute-force-vulnerable + has no device scoping — the VPN /
  SSH tunnel is the real boundary.
- Rotate the password (`just pilot-rotate-password`) on device loss.
