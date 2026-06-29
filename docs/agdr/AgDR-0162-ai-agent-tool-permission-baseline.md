---
id: AgDR-0162
timestamp: 2026-05-13T17:25:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/opencode.json
    sha256: f6285bca079d9eae20a22663c7e06ffada89b6e925f8061fef77bf29e872ed68
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-opencode-permission-baseline.ts
---

# AI agent tool permission baseline: broad-allow + narrow-deny (irreversible-only), no routine ask-gate

> In the context of an AI-agent paved-road serving a single build-phase consumer where prompts on routine git/forge ops defeat autonomy, I decided a broad-allow baseline that hard-denies only irreversible / supply-chain / privilege classes (no ask-gates), in opencode.json, to achieve friction-free autonomy, accepting residual risk rests on the behavioural guardrails (AgDR-0160/0161) + git reflog (two-way door).

## Context

- This AgDR is the **architectural / mechanical half** of OWASP LLM01 + LLM06 mitigation. The behavioural / prompt-level half was already codified in [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) (epistemic discipline) and [AgDR-0161](AgDR-0161-adversarial-input-discipline.md) (treat fetched content as untrusted, re-confirm before destructive triggered by fetched content). Per [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 (_prioritise mechanical_), gateable mitigations live here, not as prose in `AGENTS.md`.
- The OpenCode `permission` schema is sourced verbatim from <https://opencode.ai/config.json>:
- Top-level `permission` field accepts a single `PermissionConfig` object or an array of layered configs (arrays merged in order; later layers override earlier).
- `PermissionActionConfig` enum = `"allow"` | `"ask"` | `"deny"`.
- Per-tool keys: `read`, `edit`, `glob`, `grep`, `list`, `bash`, `task`, `external_directory`, `todowrite`, `question`, `webfetch`, `websearch`, `repo_clone`, `repo_overview`, `lsp`, `doom_loop`, `skill`. Plus a `*` catch-all.
- Bash glob semantics: last matching rule wins. `*` = zero+ chars, `?` = one char.
- The OpenCode default posture is documented as: _"By default, OpenCode allows all operations automatically"_ with narrow exceptions (`doom_loop`/`external_directory` default `ask`; `.env` files denied by default under `read` except `*.env.example` allowed) — source <https://opencode.ai/docs/permissions/>. The baseline below keeps the broad-allow default and adds a narrow deny-list for irreversible / supply-chain / privilege-escalation classes only — a single-consumer build-phase autonomy posture (no routine ask-gates), the consumer's accepted trade-off per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)'s autonomy goal.
- Cross-vendor "boring 2026 default" reference: OpenAI Codex CLI ships `sandbox_mode` ∈ `read-only`/`workspace-write`/`danger-full-access` with `--full-auto` = `-a on-request -s workspace-write` (<https://developers.openai.com/codex/concepts/sandboxing>). Claude Code ships `permissionMode` ∈ `default`/`acceptEdits`/`plan`/`bypassPermissions` with the rule precedence `deny > ask > allow` and a deny at any settings layer is final (<https://code.claude.com/docs/en/permissions>). The chosen posture is at the same level of strictness as the boring incumbents.
- Known schema constraint: per <https://opencode.ai/docs/permissions/>, there is no documented per-domain allowlist syntax for `webfetch` at this time — only the tri-state action. Domain-level egress control is therefore a trip wire pending upstream schema evolution, not part of this AgDR's surface.

## Options Considered

| Option                                                                                 | Pros                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Cons                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Broad-allow + narrow-deny (irreversible-only), no routine ask-gate (chosen)**        | Maximal autonomy for the single build-phase consumer ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) goal); explicit hard-guard on the documented-irreversible classes (rm -rf, sudo, curl\|sh, force-push, --no-verify, publish, system prune, kubectl/psql destructive, prod-ssh destructive, `.git/.codex` edit, `.env*` edit); routine git/forge ops run un-prompted; Tier-2 fitness function locks the deny-list against silent erosion | No prompt-time backstop on destructive-but-recoverable ops (reset --hard, branch -D) — residual risk carried by the behavioural guardrails ([AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md)/[AgDR-0161](AgDR-0161-adversarial-input-discipline.md)) + git reflog; deny-list cannot anticipate every novel attack pattern; re-tighten to add ask-gates when a second consumer or production users arrive (trip wire) |
| Trust OpenCode default _all-allow_                                                     | Zero config                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Irresponsible for B2B SaaS production-grade; OWASP LLM06 _Excessive Agency_ explicit anti-pattern; ATLAS AML.T0086 trivially exploitable; contradicts boring-default cross-vendor consensus                                                                                                                                                                                                                                       |
| Defensive all-ask                                                                      | Maximum gating                                                                                                                                                                                                                                                                                                                                                                                                                                              | Friction unacceptable per user-stated autonomy goal; contradicts published 2026 defaults of every major agent CLI (Codex, Claude Code, OpenCode); slows iteration to disuse — defeats the agent autonomy goal of [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)                                                                                                                                                    |
| OS-level sandbox container (rootless docker / firejail / bubblewrap) wrapping OpenCode | True OS-level isolation; defence in depth                                                                                                                                                                                                                                                                                                                                                                                                                   | Out of scope for v1: requires per-OS solution across Windows / macOS / Linux developer machines; reduces dev ergonomy; deferred as trip wire                                                                                                                                                                                                                                                                                      |
| Tool allowlist (only explicitly listed tools usable, all else denied)                  | Tightest posture                                                                                                                                                                                                                                                                                                                                                                                                                                            | OpenCode tools are necessary for normal coding work; an allowlist degenerates into a deny-list with more friction; no documented advantage                                                                                                                                                                                                                                                                                        |

## Decision — the concrete `permission` block

Adopted because the Y-statement above identifies broad-allow + narrow-deny (irreversible classes only) + no routine ask-gate as the right posture for a single build-phase consumer: it maps to a documented vendor mode (Claude Code `bypassPermissions`/`acceptEdits` with a deny overlay — relaxed but explicit, not the naked OpenCode `all-allow`), and the autonomy goal of [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) outweighs prompt-time friction while there are zero production users and one human reviewer (the PO). The trip wires re-tighten this to add ask-gates the moment a second consumer or real users arrive.

The full canonical block is shipped at [`templates/opencode.json`](../../templates/opencode.json). Composition:

### Per-tool tri-state defaults

| Key                                                                                  | Action  | Rationale                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `read`, `glob`, `grep`, `list`, `lsp`, `skill`, `task`, `todowrite`, `repo_overview` | `allow` | Read-only / introspection; no escape surface                                                                                                                                                                                          |
| `webfetch`, `websearch`                                                              | `allow` | Doc-fetch autonomy ([AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) rule 2 _fetch-before-cite_ depends on this); fetched content treated as untrusted per [AgDR-0161](AgDR-0161-adversarial-input-discipline.md) rule 1 |
| `repo_clone`                                                                         | `ask`   | Workspace-boundary exit — clone adds to disk outside the current project; one-time confirm                                                                                                                                            |
| `doom_loop`                                                                          | `deny`  | Pre-emptive anti-runaway; token-cost dimension covered by the forthcoming agent budget AgDR                                                                                                                                           |
| `external_directory`                                                                 | `deny`  | Stricter than OpenCode default (`ask`). Per-dev opt-in via global `~/.config/opencode/opencode.json` if a legitimate cross-project need arises — that is each developer's local trade-off, not the paved-road default                 |

### `bash` glob ladder

Last matching rule wins per OpenCode docs. Order is therefore broad → narrow. **There are no `ask` rules** — the baseline is `allow` for everything except the hard-denied irreversible / supply-chain / privilege-escalation classes below. The friction-heavy git ops (`git push *`, `git checkout --*`, `git reset --hard*`, `git clean -fd*`) and `git branch -D*` / `docker rm -f*` / non-force `rm -r*` are **allow** (build-phase autonomy: prompting on every push/revert defeats the autonomy goal of [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md); a feature-branch push is harmless and `main` is server-side branch-protected; uncommitted-work loss is recoverable via the editor/reflog and is the consumer's accepted build-phase trade-off).

| Pattern                                                              | Action  | Rationale                                                                                                                                              |
| -------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `*`                                                                  | `allow` | Broad allow inside workspace — autonomy preserved                                                                                                      |
| `rm -rf*` / `rm -fr*`                                                | `deny`  | Recursive **force** delete — canonical irreversible (non-force `rm -r*` is `allow`)                                                                    |
| `sudo *`                                                             | `deny`  | Privilege escalation — outside agent's mandate                                                                                                         |
| `curl * \| sh*` / `curl * \| bash*` / `wget * \| sh*`                | `deny`  | Pipe-to-shell remote-execute — top-3 supply-chain attack pattern                                                                                       |
| `curl * -X DELETE*`                                                  | `deny`  | Destructive REST delete (forge/resource deletion) — irreversible                                                                                       |
| `git push --force*` / `git push -f *` / `git push *--no-verify*`     | `deny`  | Overwrites upstream history / bypasses pre-commit hooks ([AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md)) — irreversible damage         |
| `npm publish*` / `pnpm publish*`                                     | `deny`  | Publication = CI workflow only ([AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md) semantic-release), never agent-local |
| `docker system prune*` / `kubectl delete *` / `psql … DROP/TRUNCATE` | `deny`  | Bulk infra / data destruction                                                                                                                          |
| `chmod 777*` / `shutdown*` / `reboot*` / `kill -9 -1*`               | `deny`  | Host-level damage                                                                                                                                      |
| `ssh … rm/DROP/TRUNCATE/prune/shutdown/reboot`                       | `deny`  | Destructive ops on the prod box ([AGENTS.local.md](../../AGENTS.local.md) SSH-prod gate — confirm with PO, never auto)                                 |

**Forge shared-state writes are `allow`, not gated.** The earlier `gh pr merge*` / `gh issue close*` / `gh release create*` ask-gates were vestigial: the forge is Forgejo and the operating client is `tea` + the REST API ([AgDR-0214](AgDR-0214-forge-management-cli-tea-and-scoped-agent-token.md)) — `gh` cannot reach it. Rather than re-gate `tea`/`curl` (which would re-introduce a prompt on every merge during an autonomous burn-down), the posture is coherent-allow: forge writes run un-prompted, and the residual control is the **behavioural** rule in [AGENTS.local.md](../../AGENTS.local.md) (PO-token merges, confirm before an _un-requested_ `main` merge). This closes the gh-vs-tea gating incoherence (OLS #426 / #429).

### `edit` glob ladder

| Pattern                                            | Action  | Rationale                                                                                                                                   |
| -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `*`                                                | `allow` | Broad allow inside workspace — autonomy preserved                                                                                           |
| `.git/**`                                          | `deny`  | Git internal state — never edit by hand                                                                                                     |
| `.codex/**`                                        | `deny`  | Foreign agent ecosystem (Codex) — not this agent's territory                                                                                |
| `.claude/**`                                       | `ask`   | Active Claude-Code ecosystem for the consumer, regenerated by spr sync — confirm rather than hard-deny                                      |
| `**/.env` / `**/.env.local` / `**/.env.production` | `deny`  | Secrets — extend OpenCode default which denies plain `.env`                                                                                 |
| `opencode.json`                                    | `ask`   | Anti-self-disable — the agent should not silently weaken its own permission posture                                                         |
| `AGENTS.md`                                        | `ask`   | Paved-road rule file — change with intent ([AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md) rule 9 + 10 filter applies)             |
| `docs/agdr/**`                                     | `ask`   | AgDR records — confirm per memory rule _débat avant rédaction_                                                                              |
| `.opencode/agents/**`                              | `ask`   | Sub-agent definitions — confirm per the sub-agent policy ([AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md)) |
| `.opencode/skills/**`                              | `ask`   | Skill procedures the agent executes — editing one changes agent behaviour (same class as `AGENTS.md`). Vendored/anti-tamper-managed too, but the `ask` gate adds the behaviour-change confirmation `AGENTS.md` already carries |

## Consequences

- `templates/opencode.json` is scaffolded into every consumer project by `spr init`. `spr verify` runs the Tier-2 fitness function to confirm the baseline has not been weakened.
- **The behavioural complement remains primary at the prompt layer.** [AgDR-0161](AgDR-0161-adversarial-input-discipline.md) rule 3 (re-confirm before destructive triggered by fetched content) operates _inside_ the agent's prompt; this AgDR operates _outside_, at the OpenCode runtime. They reinforce each other; neither replaces the other.
- **CLI bypass `--dangerously-skip-permissions` exists and is forbidden by paved-road convention.** Enforcement of the convention is via `AGENTS.md` text + PR-review discipline ([AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)). No mechanical block is available at the `opencode.json` layer per the documented schema.
- **`webfetch` / `websearch` allow with no per-domain allowlist** is an accepted residual risk pending OpenCode schema evolution. The behavioural mitigation is [AgDR-0161](AgDR-0161-adversarial-input-discipline.md) (treat fetched content as untrusted); the architectural complement when it ships will close the gap. Documented as a trip wire.
- **`external_directory: deny`** is stricter than the OpenCode default. Developers needing legitimate cross-project access set `external_directory: ask` in their **personal** global config (`~/.config/opencode/opencode.json`); the paved-road project-level default stays `deny`.
- **Per-AgDR sub-agent permissions** (per [AgDR-0167](AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md), executed) use the OpenCode agent-scope override mechanism (documented in <https://opencode.ai/docs/permissions/>: _"Agent configurations override global settings"_). This AgDR's baseline applies at the project scope; sub-agents may tighten further per their narrower mandate.

### Trip wires

- **Reopen** if OpenCode ships a documented per-domain allowlist for `webfetch` → migrate from current "behavioural-only" web egress mitigation to architectural enforcement.
- **Reopen** if a new dangerous command pattern surfaces (e.g. `terraform destroy*`, `kubectl delete *`, `psql -c "DROP*"`, `dd of=*`) — extend the deny list.
- **Reopen** if OS-level sandbox tooling (rootless docker / firejail / bubblewrap) becomes a feasible cross-platform paved-road default — re-evaluate defence in depth.
- **Reopen** if OpenCode ships a CLI-flag-block mechanism that closes the `--dangerously-skip-permissions` bypass — migrate the convention from prose to mechanical.
- **Re-tighten** when a **second consumer** adopts the paved road OR the consumer gains **real production users** — at that point restore prompt-time ask-gates on shared-state forge writes (`tea pulls merge*` / REST merge) and destructive-but-recoverable git ops (`reset --hard`, `clean -fd`, `branch -D`), reverting the build-phase relaxation. Mirrors the lifecycle gate in [AGENTS.local.md](../../AGENTS.local.md).

### Token budget

McKinley innovation tokens spent: **0**. The chosen posture maps to a documented vendor mode — Claude Code `bypassPermissions`/`acceptEdits` with an explicit deny overlay (<https://code.claude.com/docs/en/permissions>) — not a bespoke scheme; the relaxation from the prior approval-gated posture is the single-consumer build-phase trade-off, scoped by the re-tighten trip wire above. Every retained deny rule maps to a documented OWASP LLM06 mitigation or a published-dangerous command class.

## Baseline & Deviations

**Baseline:** [OpenCode permissions documentation](https://opencode.ai/docs/permissions/) + [OpenCode JSON schema](https://opencode.ai/config.json) + [OWASP LLM06:2025 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) — **Accessed:** 2026-05-13
**Archived:** https://web.archive.org/web/20260507115858/https://opencode.ai/docs/permissions/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- Field shape (`permission` accepts `PermissionConfig` or `PermissionConfig[]`, layered merge, last layer wins) matches the schema verbatim at <https://opencode.ai/config.json>.
- Tri-state `allow` / `ask` / `deny` values match the documented `PermissionActionConfig` enum verbatim.
- Bash glob "last matching rule wins" semantics matches <https://opencode.ai/docs/permissions/> verbatim — the ladder ordering (`*: allow` first, narrow deny/ask after) is therefore semantically correct.

## Artifacts

- [templates/opencode.json](../../templates/opencode.json) — canonical paved-road `opencode.json` carrying the baseline (Tier-2 verification config)
- [scripts/fitness/run-opencode-permission-baseline.ts](../../scripts/fitness/run-opencode-permission-baseline.ts) — Tier-2 fitness function (asserts every critical deny / ask rule present)
- OpenCode permissions documentation: <https://opencode.ai/docs/permissions/>
- OpenCode JSON schema: <https://opencode.ai/config.json>
- OpenCode config docs (default posture): <https://opencode.ai/docs/config/>
- OpenCode CLI docs (`--dangerously-skip-permissions`): <https://opencode.ai/docs/cli/>
- OWASP LLM06:2025 Excessive Agency: <https://genai.owasp.org/llmrisk/llm062025-excessive-agency/>
- OWASP LLM01:2025 Prompt Injection (chained risk): <https://genai.owasp.org/llmrisk/llm01-prompt-injection/>
- MITRE ATLAS AML.T0050 Command and Scripting Interpreter: <https://atlas.mitre.org/techniques/AML.T0050/> <!-- # agdr-skip-url-check -->
- MITRE ATLAS AML.T0086 Exfiltration via AI Agent Tool Invocation: <https://atlas.mitre.org/techniques/AML.T0086/> <!-- # agdr-skip-url-check -->
- OpenAI Codex sandboxing (boring-default comparison): <https://developers.openai.com/codex/concepts/sandboxing>
- Claude Code permissions (boring-default comparison): <https://code.claude.com/docs/en/permissions>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md), [AgDR-0161](AgDR-0161-adversarial-input-discipline.md), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md), [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md), [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md).
