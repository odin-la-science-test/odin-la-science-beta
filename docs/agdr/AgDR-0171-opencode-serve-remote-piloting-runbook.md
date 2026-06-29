---
id: AgDR-0171
timestamp: 2026-05-13T23:05:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
revised_date: 2026-05-28
revised_reason: "Original 2026-05-13 design wrapped only `opencode serve` (single-agent under original AgDR-0157). AgDR-0157 revised dual-primary forces a 2-paths dispatch: `opencode serve` (self-hosted loopback + SSH tunnel) AND `claude remote-control --spawn=session` (outbound OAuth to claude.ai + native mobile app). Phase B (2026-05-28) absorbed the `just pilot-start/stop/rotate-password` recipes into `just work` + systemd-user template (AgDR-0169 revised) — no more separate piloting recipes."
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/opencode-serve-remote-piloting.md
---

# Remote piloting via agent-native servers (opencode serve | claude remote-control), VPS-detached

> In the context of dual-primary agents (opencode + CC, AgDR-0157 revised) needing phone/web piloting, I decided dispatch on `$AI_AGENT` to each agent's native remote server (`opencode serve` or `claude remote-control --spawn=session`), accepting per-agent connection UX divergence.

## Context

- This AgDR is the second layer of the 2026-05 mobile bridge for paved-road agents. Layer 1 = [AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md) (ntfy push: signal). Layer 2 = this AgDR (piloting: response). The split is unchanged; what changed in 2026-05-28 is that the piloting layer must dispatch on agent.
- **Two agents, two native remote-server primitives** (per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) revised dual-primary):
  - **OpenCode**: [`opencode serve`](https://opencode.ai/docs/server/) is the native first-party MIT server. Auth: `OPENCODE_SERVER_PASSWORD` env, HTTP Basic, default user `opencode`. SSE: `GET /event`, `GET /global/event`. OpenAPI 3.1 at `/doc`. **Loopback-bound** in our deployment (`--hostname 127.0.0.1`); reachable from PC/phone via SSH tunnel.
  - **Claude Code**: [`claude remote-control --spawn=session`](https://code.claude.com/docs/en/remote-control) is the native subcommand. Auth: claude.ai OAuth (the same Pro/Max session the developer is already in). Architecture: **outbound polling** to claude.ai — no local port to tunnel. Reach from any browser via `https://claude.ai/code` or the iOS/Android Claude app.
- **Exposing `opencode serve` publicly is structurally unsafe** (HTTP Basic alone, brute-force vulnerable, no device scoping ; the API can edit files / run tools). The boundary is the SSH tunnel (or VPN per [AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md)). HTTP Basic is now optional defense-in-depth, not the primary security layer ; in the reference deployment (OLS) it is currently disabled because the operator is the only SSH-authorised user on the VPS.
- **Claude Code Remote Control has no exposure concern** — the agent never opens a local listening port. All traffic is outbound HTTPS to claude.ai with short-lived scoped credentials (verbatim [code.claude.com/docs/en/remote-control](https://code.claude.com/docs/en/remote-control): *"Your local Claude Code session makes outbound HTTPS requests only and never opens inbound ports on your machine."*). The remote pilot reaches it via the claude.ai relay, not a direct connection.
- **Phase B (2026-05-28) absorbed the start/stop/rotate-password recipes into [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) revised**. There is no longer a separate `just pilot-start` ; the agent server lifecycle IS the session lifecycle, owned by `spr-session@<slug>.service`. `just work <slug>` starts ; `just work-stop <slug>` stops ; `just work-remove <slug>` removes ; `just sessions` lists.
- [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) Caddy remains the paved-road edge reverse proxy **for product traffic only** — neither `opencode serve` nor `claude remote-control` is routed through public Caddy.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **(C-revised, chosen) Dispatch on `$AI_AGENT` in `spr-session@.service` ExecStart: `opencode serve --hostname 127.0.0.1` OR `claude remote-control --spawn=session --name=%i`** | Each agent's native primitive ; one shared recipe surface (`just work`) ; SSH tunnel for opencode, native relay for CC ; absorbed into AgDR-0169 — no separate piloting recipes | Per-agent connection UX divergence (Termius + browser localhost vs claude.ai/code or Claude app) ; operator must know which agent they configured |
| (C-original) Tier-4 runbook for `opencode serve` only | Honored original 0157 single-primary | Breaks under 0157 revised dual-primary ; CC users have no documented path |
| (A) Pin a specific VPN (Tailscale / NetBird / WireGuard) | Mechanical Tier-2 surface for both agents | NetBird is pinned by [AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md) for team-grade use ; this AgDR documents the lighter SSH-tunnel + claude-relay path for the solo / small-team case ; AgDR-0189 trip-wire describes when to migrate |
| (B) Pin public reverse-proxy + mTLS + IP allowlist | Documented | Larger attack surface than tunnel/relay ; mTLS-on-phone is awkward ; no gain for the CC path (already OAuth-direct) |
| (D) Pin AgentAPI ([coder/agentapi](https://github.com/coder/agentapi)) as the piloting facade | Multi-CLI flexibility | Violates AgDR-0157 revised — paved-road consumers choose AT-INIT-TIME which agent, not at run-time ; AgentAPI adds a wrapper to either path that the natives already cover |
| (E) Pin a community mobile UI | Mobile-first UX | All such projects fail B2B-prod-grade bar per their own READMEs ; CC's native Claude app already supplies the polished mobile UX on the CC path |

## Decision — concrete components

Adopted because the Y-statement above identifies that the two agents have architecturally divergent remote primitives (self-hosted listening server vs. outbound-polling cloud relay) so dispatch is the only way to support both without inventing a wrapper. The dispatch surface is one `case` in the systemd-user template (AgDR-0169 revised) — minimum mechanism per AgDR-0159 rule 9.

### A. systemd-user template ExecStart dispatch

Per [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) revised, `templates/monorepo-base/deploy/systemd/spr-session@.service` dispatches:

```ini
ExecStart=/bin/bash -c 'case "${AI_AGENT}" in \
  opencode) exec opencode serve --port 4096 --hostname 127.0.0.1 ;; \
  claude-code) exec claude remote-control --spawn=session --name="%i" ;; \
esac'
```

`AI_AGENT` is read from `~/spr-pilot.env` (per-consumer-project, sourced from OVH Secret Manager per [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) when populated).

### B. Tier-4 runbook updated — two-path connection guide

[`fragments/runbooks/opencode-serve-remote-piloting.md`](../../fragments/runbooks/opencode-serve-remote-piloting.md) now documents both paths:

1. **opencode path** — operator-side setup: SSH key on VPS, SSH client with port-forward `4096 → 127.0.0.1:4096` (Termius "Saved command" on phone, plain `ssh -L 4096:localhost:4096` on desktop), browser to `http://localhost:4096`. Optional `OPENCODE_SERVER_PASSWORD` for defense-in-depth ; the SSH tunnel is the real boundary.
2. **claude-code path** — operator-side setup: `claude /login` on the VPS once (browser-based device-code flow), accept workspace trust on the parent directory, accept the "Enable Remote Control? y/n" prompt on first interactive invocation (this writes a persistent consent to `~/.claude/`, so future systemd starts no longer prompt). After that, open `claude.ai/code` in any browser or the Claude app — sessions appear in the Code tab list by name (`spr-session@%i` ⇒ name = slug).
3. **Cross-paths** :
   - VPN ([AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md)) is a transport-layer alternative to the SSH tunnel on the opencode path ; the claude-code path is OAuth-direct, the VPN is moot for it.
   - Push ntfy ([AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md)) and CC native push ("Push when Claude decides") coexist — the operator picks one or both.
4. **Lifecycle** (mechanical, AgDR-0169 revised):
   - `just work <slug>` — start (or resume) a session
   - `just sessions` — interactive picker (list + actions)
   - `just work-stop <slug>` — stop the service, preserve the worktree
   - `just work-remove <slug>` — destructive cleanup after merge

### C. No separate `pilot-start` recipe

Phase B (2026-05-28) deleted the original `just pilot-start` / `just pilot-stop` / `just pilot-rotate-password` recipes from `templates/monorepo-base/justfile`. Their function is absorbed by `just work` + the systemd-user template. The password-rotation step is moot in the reference deployment (password disabled) ; consumers who keep HTTP Basic rotate the secret via OVH Secret Manager directly.

### D. No `templates/*` VPN choice pinned by THIS AgDR

VPN is [AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md) scope. This AgDR's only template artefact is the systemd-user unit (per AgDR-0169) ; the runbook is Tier-4.

## Consequences

- **User flow per agent**:
  - opencode: AgDR-0170 ntfy push fires → operator opens phone Termius → SSH-tunnel "Saved command" → browser `localhost:4096` → resolves in the opencode-serve UI.
  - claude-code: AgDR-0170 ntfy push OR CC native push fires → operator opens Claude mobile app or `claude.ai/code` → taps the session in the Code list → resolves in the native CC UI.
- **`opencode.json` and `.claude/settings.json` are NOT modified** by this AgDR ; this layer is the systemd template + the runbook only.
- **No AGENTS.md prose** added (human-side runbook, AgDR-0159 rule 10 rejects prose for non-AI-behaviour items).
- **Cost = free-self-host** ; `opencode serve` MIT, `claude remote-control` is included in any Claude Pro/Max plan the operator already pays for. VPN ([AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md)) cost is documented there.
- **One-time setup per VPS**:
  - opencode: nothing beyond `opencode` binary install
  - claude-code: `claude /login` once + workspace trust acceptance + "Enable Remote Control? y" once
  - Both: `loginctl enable-linger <user>` (per AgDR-0169 revised) so user services survive SSH disconnect.

### Trip wires

- **Reopen toward Tier-2 mechanical VPN pin** if [AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md) team-grade conditions activate — at that point the SSH-tunnel fallback for opencode is documented as a personal-opt-in.
- **Reopen toward upstream client adoption for opencode** if OpenCode ships an official mobile client. Current state per [opencode.ai/docs/server/](https://opencode.ai/docs/server/) is server-only — Claude Code is currently the mobile-polished path.
- **Reopen toward permission-relay-from-phone** for both agents if either ships a primitive equivalent to Anthropic Channels [`relay-permission-prompts`](https://code.claude.com/docs/en/channels-reference#relay-permission-prompts) — the AgDR-0170 plugin / CC `Notification` hook can then approve/deny inline from the ntfy / Claude app, eliminating the piloting-URL roundtrip for simple permission events.
- **Reopen toward single-agent path** if [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) ever reverts to single-primary — at that point drop the `case` dispatch.

### Token budget

McKinley innovation tokens spent: **0**. Both primitives are vendor-native ([opencode.ai/docs/server/](https://opencode.ai/docs/server/) + [code.claude.com/docs/en/remote-control](https://code.claude.com/docs/en/remote-control)). The dispatch is one shell `case` in the systemd unit. The runbook is documentation composition.

## Baseline & Deviations

**Baseline:** [OpenCode server documentation](https://opencode.ai/docs/server/) + [Claude Code Remote Control documentation](https://code.claude.com/docs/en/remote-control) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260528155500/https://opencode.ai/docs/server/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- `OPENCODE_SERVER_PASSWORD` + default user `opencode` (overridable via `OPENCODE_SERVER_USERNAME`) per [opencode.ai/docs/server/](https://opencode.ai/docs/server/) — unchanged.
- `claude remote-control --spawn=session --name=<slug>` per [code.claude.com/docs/en/remote-control](https://code.claude.com/docs/en/remote-control) verbatim. `--spawn=session` is "single-session mode. Serves exactly one session and rejects additional connections." matching our 1 worktree = 1 session = 1 service model from AgDR-0169 revised.
- "Outbound HTTPS requests only and never opens inbound ports" claim verified verbatim in [code.claude.com/docs/en/remote-control](https://code.claude.com/docs/en/remote-control) under "Connection and security".
- Anthropic Remote Control's 2-axis framing (push for ambiguous decisions, piloting for typed direction) honored — push = AgDR-0170, piloting = this AgDR. Both agents now have both layers.

## Artifacts

- [templates/monorepo-base/deploy/systemd/spr-session@.service](../../templates/monorepo-base/deploy/systemd/spr-session@.service) — Tier-4 verification config (the dispatch lives here, per AgDR-0169 revised)
- [fragments/runbooks/opencode-serve-remote-piloting.md](../../fragments/runbooks/opencode-serve-remote-piloting.md) — Tier-4 runbook (now two-paths)
- OpenCode server documentation: <https://opencode.ai/docs/server/>
- Claude Code Remote Control: <https://code.claude.com/docs/en/remote-control>
- OpenCode configuration: <https://opencode.ai/docs/config/>
- OpenCode providers: <https://opencode.ai/docs/providers/>
- AgentAPI (considered, not pinned — out of scope of dual-primary): <https://github.com/coder/agentapi>
- Tailscale (one possible VPN, not pinned): <https://tailscale.com>
- Headscale (OSS alternative, not pinned): <https://github.com/juanfont/headscale>
- Cloudflare Access (one possible alternative, not pinned): <https://www.cloudflare.com/products/zero-trust/access/>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md), [AgDR-0168](AgDR-0168-long-running-agent-session-continuity.md), [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md), [AgDR-0170](AgDR-0170-ntfy-push-notifications-for-ambiguous-decision-points.md), [AgDR-0189](AgDR-0189-netbird-as-paved-road-vpn-for-remote-agent-piloting.md).
