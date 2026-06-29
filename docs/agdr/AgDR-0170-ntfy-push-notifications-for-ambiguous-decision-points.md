---
id: AgDR-0170
timestamp: 2026-05-13T22:50:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
revised_date: 2026-05-28
revised_reason: "Original 2026-05-13 design shipped only the OpenCode plugin (single-primary under original AgDR-0157). AgDR-0157 revised dual-primary requires push parity on Claude Code too. Phase B (2026-05-28) added CC-side parity surface: `spr mirror-agents` emits `.claude/hooks/ntfy-post.sh` (the same curl-to-ntfy call) and a `.claude/settings.json` `hooks` section binding it to `Notification` (matchers `permission_prompt` / `idle_prompt`) and `StopFailure`. CC native push ('Push when Claude decides') is documented as a coexisting parallel channel, operator chooses."
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/.opencode/plugins/ntfy-notify.ts
    sha256: e05df0bfd2b725a93fd4f681a1afaad2df530473b152770e1087429dd07e4e5a
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-ntfy-plugin-baseline.ts
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'binwiederhier/ntfy' }
---

# Push notifications for ambiguous-decision points via self-hosted ntfy.sh (mirrored to both agents)

> In the context of long-running agents needing ambiguous-decision push to a phone, I decided self-hosted ntfy with opencode plugin AND CC hooks (mirrored by `spr mirror-agents`), to achieve agent-agnostic push parity, accepting one ntfy server self-hosted.

## Context

- This AgDR fulfils the forward-reference from AgDR-0168 line 105 verbatim. The slot was reserved; the decision was deferred pending product framing.
- [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 *prioritise mechanical*: the notification mechanic is the OpenCode plugin file (Bun runtime, deterministic) plus the mirrored CC hooks (bash, deterministic), NOT prose in AGENTS.md. No bullet is added to AGENTS.md by this AgDR. Rule 10 *AI-specific only* would be violated by adding prose, because the trigger is each agent's event bus (mechanical), not an AI judgment call.
- [OpenCode plugins doc](https://opencode.ai/docs/plugins/) confirms the function signature: `({ project, directory, worktree, client, $ })` where `$` is [Bun's shell API](https://bun.com/docs/runtime/shell) with native `fetch`. Plugins are **not sandboxed** — full network egress is available. This makes the integration trivial.
- OpenCode event taxonomy exposes 24 events ([opencode.ai/docs/plugins/](https://opencode.ai/docs/plugins/)). The three relevant events for ambiguous decisions are:
  - `permission.asked` — fires when the agent requests permission (canonical ambiguous-decision per [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md) `ask`-tier rules)
  - `session.error` — fires on mechanical failure (timeout, provider 5xx, tool failure)
  - `session.idle` — fires on task completion / agent idle (optional, opt-in via env flag to avoid notification fatigue)
- **Phase B (2026-05-28) added CC parity.** Per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) revised dual-primary, the push behaviour must mirror on Claude Code. CC's hook surface ([code.claude.com/docs/en/hooks](https://code.claude.com/docs/en/hooks)) exposes the equivalent events:
  - `Notification` (matcher `permission_prompt`) ≡ opencode `permission.asked`
  - `Notification` (matcher `idle_prompt`) ≡ opencode `session.idle` (opt-in)
  - `StopFailure` ≡ opencode `session.error`
- **CC also ships a native push channel** ("Push when Claude decides", v2.1.110+, per [code.claude.com/docs/en/remote-control#mobile-push-notifications](https://code.claude.com/docs/en/remote-control)) that reaches the Anthropic mobile app without self-hosting. This is documented as a **coexisting parallel** option — the operator can enable both (ntfy + Anthropic native) or pick one. Self-hosted ntfy is retained as paved-road because: (i) it works on opencode too, (ii) it survives Anthropic outages, (iii) it has no per-developer Anthropic-account dependency for the push side specifically.
- **ntfy.sh selection rationale (unchanged from original)**: Apache-2.0 OSS, self-hostable ~20-50 MB RAM, dedicated iOS/Android apps, [UnifiedPush](https://unifiedpush.org/) compatible, [HTTP PUT/POST API](https://docs.ntfy.sh/publish/), [access control documented](https://docs.ntfy.sh/config/#access-control), [Grafana / Alertmanager integration documented](https://docs.ntfy.sh/integrations/). Consistent with OVH self-host stack (AgDR-0090 / AgDR-0089).
- Discord/Slack/Telegram/email/Pushover/Apprise considerations unchanged from original 2026-05-13.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **(C-revised) Self-hosted ntfy.sh + OpenCode plugin + CC hooks (mirrored by spr mirror-agents) (chosen)** | Apache-2.0 ; agent-agnostic ; mirror cost ~0 ; dedicated mobile apps ; self-host on OVH ; ~30 LOC opencode plugin + ~30 LOC bash hook script ; composes with AgDR-0124 alert routing | One ntfy server to operate (small footprint) ; notification fatigue risk (mitigated by event-selection discipline) |
| (C-original) Self-hosted ntfy.sh + OpenCode plugin only | Same pros ; one mechanism file | Breaks under AgDR-0157 revised dual-primary (no CC parity) |
| (A) CC native push only | Zero new self-host infra ; deepest Claude app integration | Anthropic-account-bound ; doesn't mirror to opencode users ; outage-coupled to Anthropic |
| (B) Discord/Slack/Telegram bot bridge | Most devs already have one | Proprietary cloud relay ; per-dev account dep ; non-deterministic mobile delivery ; sovereignty cost |
| (D) Pushover proprietary | Polished mobile UX | $5/platform paid ; no self-host ; fails `free-self-host` |
| (E) Apprise multi-backend abstraction | One config supports 60+ backends | Over-abstraction ; AgDR-0004 boring violation ; trip-wire if multi-channel becomes a need |

## Decision — concrete components

Adopted because the Y-statement above identifies that ntfy.sh remains the only 2026 OSS Apache-2.0 push system with dedicated mobile apps + documented self-host topology + cross-agent compatibility, and that Phase B's `spr mirror-agents` adapter made dual-agent emit-parity ~0 ongoing cost. The mechanism stays mechanical (rule 9 compliant) on both agents.

### A. OpenCode plugin — `templates/.opencode/plugins/ntfy-notify.ts` (unchanged)

The plugin reads `NTFY_URL`, `NTFY_TOPIC`, `NTFY_TOKEN`, `NTFY_NOTIFY_ON_IDLE`, and `PILOT_URL` from the environment and emits HTTP POST per the ntfy publish protocol with optional `Click: <PILOT_URL>` header (per [ntfy Click action doc](https://docs.ntfy.sh/publish/#click-action)). See [`templates/.opencode/plugins/ntfy-notify.ts`](../../templates/.opencode/plugins/ntfy-notify.ts) for the canonical source.

### B. `templates/opencode.json` plugin registration (unchanged)

`"plugin": ["./.opencode/plugins/ntfy-notify.ts"]` (relative path, OpenCode plugin loader resolves from the project root per [opencode.ai/docs/plugins/](https://opencode.ai/docs/plugins/)).

### C. CC parity surface — emitted by `spr mirror-agents` (Phase B, new)

`spr mirror-agents` (sensa-paved-road `src/commands/mirror-agents.ts`, per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) revised) writes four artefacts in the consumer project:

1. **`.claude/hooks/ntfy-post.sh`** — a fixed bash template that mirrors the opencode plugin's HTTP POST shape. Reads `NTFY_URL` / `NTFY_TOPIC` / `NTFY_TOKEN` / `PILOT_URL`, and — because CC was observed **not** to reliably inject the SessionStart `CLAUDE_ENV_FILE` exports into hook subprocesses — **self-sources the sibling `.claude/ntfy.env`** when those creds are not already in the env (no-op where `NTFY_*` are pre-exported, e.g. the systemd VPS session). This self-sourcing is the reliable credential path; item 2 below is a best-effort secondary. Best-effort (`|| true`) so the agent loop never blocks on notification failure.
2. **`.claude/hooks/ntfy-env.sh`** — a `SessionStart` best-effort bootstrap. CC has **no settings.json `env` block**, so this hook appends the `export …` lines of the gitignored `.claude/ntfy.env` to `$CLAUDE_ENV_FILE` ([CC hooks env-injection doc](https://code.claude.com/docs/en/hooks-guide.md)) to populate the session env for other consumers. It greps for `^export ` only, so the env file may carry comments. In practice CC's hook subprocesses did not pick these up, which is why item 1 self-sources; this hook is retained as a harmless secondary. **The vars are the same set the OpenCode plugin reads, so one filled `.claude/ntfy.env` serves both agents** (OpenCode sources it in the shell).
3. **`.claude/ntfy.env.example`** — a committed placeholder file (the only non-generated-looking artefact a dev must act on): copy to the gitignored `.claude/ntfy.env` and fill the values minted by `just ntfy-add-user`. Without `NTFY_TOKEN` the deny-all server returns 403 and the best-effort hook drops the push silently.
4. **`.claude/settings.json` `hooks` section** — declarative binding:
   - `SessionStart` → `bash ntfy-env.sh` (env bootstrap, above)
   - `Notification` (matcher `permission_prompt`) → `bash ntfy-post.sh "claude-code: permission needed" ...` (priority `high`)
   - `Notification` (matcher `idle_prompt`) → `bash ntfy-post.sh "claude-code: task idle" ...` (priority `default`)
   - `Stop` → `bash ntfy-post.sh "claude-code: done" ...` (priority `default`) — end-of-turn "finished responding"
   - `StopFailure` → `bash ntfy-post.sh "claude-code: session error" ...` (priority `high`)

   Each binding is emitted in **shell form** — the whole invocation is a single `command` string (`bash "$CLAUDE_PROJECT_DIR/.claude/hooks/ntfy-post.sh" '<title>' '<body>' '<priority>'`), **not** a `command`+`args` pair. CC 2.1.x silently mis-runs the `args` array form: it executes bare `bash` and pipes the event JSON to stdin, so bash errors with `bash: line 1: session_id:…: command not found` and the hook never runs the script. The script is referenced via **`$CLAUDE_PROJECT_DIR`** (set by CC for every hook), double-quoted so it expands — so the committed `settings.json` carries **no machine-specific absolute path** and is portable across the dev box and the Linux VPS `just work` sessions. Notification **bodies are ASCII-only** — a non-ASCII body makes ntfy deliver a binary `attachment.txt` instead of an inline message.

The mirror is run automatically by `spr init` (new consumer bootstrap) and `spr sync` (paved-road updates) — no consumer command. Idempotent regeneration on each call. The consumer `.gitignore` (from `templates/monorepo-base/.gitignore`) excludes `.claude/ntfy.env` so the filled-in token is never committed.

### D. Self-hosted ntfy.sh deployment (unchanged)

Operational configuration lives in `deploy/ntfy/` (OpenTofu module per [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) + Ansible role per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md)). Follows the [ntfy access-control docs](https://docs.ntfy.sh/config/#access-control):

- `NTFY_AUTH_DEFAULT_ACCESS=deny-all`
- `NTFY_ENABLE_LOGIN=true`
- Per-dev user with write+read access scoped to `dev-<username>` topic (revocable individually)
- TLS-fronted by [Caddy](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)

### E. Tier-2 fitness function — `scripts/fitness/run-ntfy-plugin-baseline.ts`

Asserts the OpenCode plugin file is present and registered in `opencode.json`'s `plugin` array (unchanged from original). CC-side artefacts are byte-derived from the opencode source via `spr mirror-agents` (sensa-paved-road authoring discipline) — verified by the mirror-agents tests in sensa-paved-road, not duplicated as a consumer fitness check.

## Consequences

- Each dev subscribes to their `dev-<username>` topic in the ntfy iOS/Android app once. Push notifications fire on every `permission.asked` / `Notification(permission_prompt)` AND `session.error` / `StopFailure` event from any of their agent sessions across worktrees ([AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md) revised), regardless of which agent (opencode or CC) is configured.
- The notification mechanism is **best-effort** on both surfaces — `fetch.catch()` on opencode side, `|| true` on CC bash side. Agent loop never blocked by notification infra.
- **CC native push ("Push when Claude decides") coexists**: the operator may toggle it on in `/config` independently of ntfy. The two channels emit on different triggers (CC native = Claude's internal heuristic about needing user input ; ntfy = our explicit hook bindings) so they complement rather than duplicate.
- **No AGENTS.md prose added** by this AgDR (unchanged ; the mechanic is the plugin + hook scripts, AgDR-0159 rule 9 fully respected).
- **`permission-relay-from-phone` stays out of scope** for both agents. Neither opencode nor CC exposes a primitive equivalent to Anthropic Channels [`relay-permission-prompts`](https://code.claude.com/docs/en/channels-reference#relay-permission-prompts). The user's flow remains: receive push → open the relevant piloting surface ([AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md) revised) → approve/deny there.

### Trip wires

- **Reopen toward permission-relay-from-phone** if either opencode upstream ships a `permission.relay` primitive OR CC ships an external-callback resolution for `Notification(permission_prompt)` — the plugin / hook can then handle approve/deny inline from the ntfy app, eliminating the piloting-URL roundtrip.
- **Reopen toward (E) Apprise** if the team documents a real multi-channel routing need (e.g. ops topic to Slack + dev topic to ntfy + escalation to PagerDuty) — Apprise becomes the boring abstraction.
- **Reopen toward notification-fatigue mitigation** if measured push count per dev per day exceeds a threshold (suggest > 50/day) — drop `session.idle` / `idle_prompt` even from opt-in, restrict `permission.asked` / `permission_prompt` to specific tools, or batch.
- **Reopen toward AgDR-0093 SMTP digest** if the team requests an end-of-day digest summary instead of per-event push.
- **Retire ntfy entirely in favour of CC native push** if (i) [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) reverts to single-primary CC AND (ii) Anthropic's mobile app push proves uptime-reliable in production. Unlikely while opencode parity is paved-road.

### Token budget

McKinley innovation tokens spent: **0**. ntfy.sh is the documented OSS push standard ; the OpenCode plugin is ~30 LOC of TS over the documented Bun `fetch` ; the CC mirror is ~30 LOC of bash that already shipped from `spr mirror-agents` Phase B work. No invention.

## Baseline & Deviations

**Baseline:** [ntfy.sh publishing docs](https://docs.ntfy.sh/publish/) + [ntfy access control](https://docs.ntfy.sh/config/#access-control) + [OpenCode plugins doc](https://opencode.ai/docs/plugins/) + [Claude Code hooks doc](https://code.claude.com/docs/en/hooks) + [Claude Code Remote Control (native push framing)](https://code.claude.com/docs/en/remote-control) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/20260509124233/https://docs.ntfy.sh/publish/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- ntfy.sh HTTP POST + `Title` + `Priority` + `Authorization: Bearer <token>` headers match the [ntfy publish doc](https://docs.ntfy.sh/publish/) verbatim — unchanged.
- OpenCode plugin signature + Bun-runtime `fetch` capability + event names verified against [opencode.ai/docs/plugins/](https://opencode.ai/docs/plugins/) — unchanged.
- CC hook events `Notification` (matchers `permission_prompt` / `idle_prompt`) and `StopFailure` verified against [code.claude.com/docs/en/hooks](https://code.claude.com/docs/en/hooks). The matcher list under `Notification` includes `permission_prompt`, `idle_prompt`, `auth_success`, `elicitation_dialog`, `elicitation_complete`, `elicitation_response` ; we bind only the two relevant for ambiguous-decision parity.
- CC native push channel framing ("Push when Claude decides") verified verbatim against [code.claude.com/docs/en/remote-control#mobile-push-notifications](https://code.claude.com/docs/en/remote-control) — coexists, does not replace.
- Anthropic Remote Control framing of push as for *"ambiguous decision points"* (verbatim) is honored on both agents.

## Artifacts

- [templates/.opencode/plugins/ntfy-notify.ts](../../templates/.opencode/plugins/ntfy-notify.ts) — Tier-2 verification config (OpenCode plugin)
- [templates/opencode.json](../../templates/opencode.json) — `plugin` array entry
- **`.claude/hooks/ntfy-post.sh` + `.claude/hooks/ntfy-env.sh` + `.claude/ntfy.env.example` + `.claude/settings.json` `hooks` section** — Phase B Layer 3d outputs, derived from the OpenCode plugin shape by `spr mirror-agents` (per AgDR-0157 revised); `.claude/ntfy.env` (gitignored) is the dev-filled credentials file the SessionStart hook sources
- [scripts/fitness/run-ntfy-plugin-baseline.ts](../../scripts/fitness/run-ntfy-plugin-baseline.ts) — Tier-2 fitness function (opencode-side ; CC-side verified upstream in spr tests)
- [templates/deploy/compose/docker-compose.ntfy.yml](../../templates/deploy/compose/docker-compose.ntfy.yml) — server compose stack
- [templates/deploy/ntfy/server.yml](../../templates/deploy/ntfy/server.yml) — server config (`auth-default-access: deny-all`, per-user ACL, behind-proxy)
- [templates/deploy/caddy/Caddyfile](../../templates/deploy/caddy/Caddyfile) — `ntfy.{{DOMAIN}}` public-TLS block
- Just recipes (`templates/monorepo-base/justfile`): `ntfy-stack-up`, `ntfy-stack-down`, `ntfy-add-user`, `ntfy-revoke-user`, `ntfy-send-test`
- `.env.example` placeholders: `NTFY_URL`, `NTFY_TOPIC`, `NTFY_TOKEN`, `NTFY_NOTIFY_ON_IDLE`
- OVH Secret Manager secrets convention: `secret/ntfy/devs/<username>` carries `password`, `token`, `topic` (per [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md))
- Operational runbook: [`fragments/runbooks/ntfy-push-notifications-for-ambiguous-decision-points.md`](../../fragments/runbooks/ntfy-push-notifications-for-ambiguous-decision-points.md)
- ntfy.sh publishing: <https://docs.ntfy.sh/publish/>
- ntfy.sh access control: <https://docs.ntfy.sh/config/#access-control>
- ntfy.sh integrations: <https://docs.ntfy.sh/integrations/>
- OpenCode plugins: <https://opencode.ai/docs/plugins/>
- Claude Code hooks: <https://code.claude.com/docs/en/hooks>
- Claude Code Remote Control + mobile push: <https://code.claude.com/docs/en/remote-control>
- Anthropic Channels (considered, Claude-Code-only — not adopted for paved-road): <https://code.claude.com/docs/en/channels>
- ntfy.sh repository: <https://github.com/binwiederhier/ntfy>
- UnifiedPush: <https://unifiedpush.org/>
- MagicBell — notification fatigue (mitigation rationale): <https://www.magicbell.com/blog/help-your-users-avoid-notification-fatigue>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md), [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md), [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md), [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md), [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md), [AgDR-0168](AgDR-0168-long-running-agent-session-continuity.md), [AgDR-0169](AgDR-0169-parallel-agent-isolation-via-just-recipe-and-pnpm-worktrees.md), [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md).
