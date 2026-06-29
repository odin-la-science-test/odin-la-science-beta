---
id: AgDR-0214
timestamp: 2026-05-30T19:30:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-30
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/forge-management-cli-tea.md
---

# Forge management CLI — `tea` + scoped agent token for programmatic Forgejo operations

> In the context of agents and humans needing to operate the Forgejo forge (issues, PRs, releases, labels) the way `gh` operates GitHub, I decided `tea` (the official Gitea CLI, Forgejo-API-compatible) plus the forge REST API, authenticated by a least-privilege scoped token on a dedicated bot account, to achieve scriptable forge management, accepting a token distinct from the git-push credential.

## Context

- **The gap**: AgDR-0012 picks Forgejo as the forge and AgDR-0107 picks Forgejo Actions for CI, but **nothing governs how an agent or human programmatically operates the forge** — list/create/close issues, open/review/merge PRs, manage labels/milestones/releases. On GitHub this is `gh`; the paved road had no Forgejo equivalent decided, so agents could `git push` but not file an issue.
- **Concrete trigger**: the git credential used for `git push` is **scoped to repository operations only** — calling the Forgejo REST API with it returns `token does not have at least one of required scope(s): [read:issue]`. So the push-credential cannot read or manage issues; a **separate, issue-scoped token** is required.
- **Forgejo's API is Gitea-compatible**: Forgejo forked from Gitea and maintains REST-API compatibility (AgDR-0012 already relies on this for `@saithodev/semantic-release-gitea` via "Gitea 1.22 API"). So Gitea-ecosystem clients work against Forgejo.
- **2026 signals**: `tea` (gitea.com/gitea/tea, MIT) is the official Gitea CLI — a single Go binary covering issues, pulls, releases, repos, labels, milestones, times, orgs, comments, webhooks across any number of instances; its own docs frame it as "a safe, scoped interface for LLM-powered agents to triage issues and orchestrate multi-repo changes". `gh` (GitHub CLI) targets the GitHub API and does **not** speak the Gitea/Forgejo API. The `forgejo`/`gitea` server binaries provide `admin`-side CLI (user/token creation on the host) but are **not** a client issue/PR tool.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`tea` (Gitea CLI) + scoped token** (chosen) | Official Gitea CLI, MIT, single binary; full issue/PR/release/label/milestone management; multi-instance; explicitly agent-friendly (scoped, scriptable); works against Forgejo's Gitea-compatible API; usable in CI (Gitea/Forgejo Actions) and interactively | Gitea-targeted (Forgejo compat is high but not a Forgejo-native guarantee); needs a token provisioned out-of-band |
| Raw Forgejo REST API (curl / scripts) | Zero extra binary; full coverage; what `tea` wraps | Reinvents CLI ergonomics (pagination, auth, output formatting) per script; higher error surface for routine ops |
| `gh` (GitHub CLI) against Forgejo | Familiar UX | Targets the GitHub API; does not speak the Gitea/Forgejo API — wrong tool |
| `forgejo`/`gitea` server binary | Already on the host; can mint tokens | Server-admin CLI, not a client issue/PR/review tool |

## Decision

Adopt **`tea` (the official Gitea CLI) as the canonical forge-management client for Forgejo, backed by the Forgejo REST API**, **because** it is the boring official Gitea-ecosystem tool, Forgejo-API-compatible, and explicitly designed for both interactive use and scoped agent automation — giving agents and humans the `gh`-equivalent capability the paved road lacked:

1. **Client**: `tea` for interactive + scripted forge ops (`tea issues list/create`, `tea pulls checkout/merge`, `tea release`, `tea labels`, …). The **REST API** is the substrate for fine-grained automation where `tea` lacks a verb.
2. **Auth = a dedicated bot account + least-privilege scoped token**, NOT the git-push credential (which is repository-scoped and cannot touch issues). A bot account (`<project>-agent`) keeps agent actions attributable and separately revocable from a human's account.
3. **Least-privilege scopes**: grant only what the agent's mandate needs. Map the mandate to scopes per the [Forgejo token-scope docs](https://forgejo.org/docs/latest/user/token-scope/):
   - **Issue/triage mandate** (file/close/label/comment issues — what `paved-road-issue-from-finding` / `/sweep` / `/autofix` actually do): `read:user`, `read:repository`, `write:issue`. `write:issue` covers issue **and PR** *comments, labels, milestones* (PRs are issues), but **NOT** opening or merging a PR.
   - **PR mandate** (open / merge pull requests): per the Forgejo docs, *creating pull requests* and *merging a pull request* are **repository** operations → require **`write:repository`** (which subsumes `write:issue`-style PR commenting). `write:issue` alone is insufficient — minting it for a PR mandate is the bug this AgDR's runbook originally shipped.
   - **Do NOT** grant `admin`/`sudo` scopes. Scopes are immutable per token — widening means minting a new token.
   - **Merging to a protected branch is a separate gate**: even a `write:repository` token cannot bypass branch protection ([AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md)) or the PR-review requirement ([AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md)). An agent **opens** PRs for review; it does **not** self-merge to `main` — that stays a human/required-approval + green-CI action by design (trunk-based, [AgDR-0016](AgDR-0016-trunk-based-mainline-as-branching-strategy.md)).
4. **Token storage follows the consumer (boring standard)** — an **interactive agent token** is a personal credential like `gh`/`tea`/`ssh`/`aws-cli` use, so it lives in the **tool's own login config or a local `chmod 600` file** (`tea login add` → `~/.config/tea/config.yml`), **not** a central secret manager. **CI** uses a Forgejo Actions secret. The central secret manager (AgDR-0105) is reserved for **app-runtime** secrets the service fetches at boot — overkill for an interactive single-host agent credential. Never inlined (AgDR-0163).

McKinley innovation tokens spent: **0** — `tea` is the official Gitea CLI used per its own docs; the REST API and scoped tokens are native Forgejo features; the local-credential storage (tool login config) and bot-attribution patterns are the boring incumbents (gh/tea/ssh/aws-cli).

## Consequences

- **Setup (one-time, per operator/agent)**: create the bot account + scoped token in the Forgejo UI (Settings → Applications → Generate Token) or via `forgejo admin user generate-access-token` on the host; `tea login add --url https://<forge> --token <token>`; thereafter `tea` operates against the configured instance.
- **Agent capability**: an agent with the token can triage/file/close issues and comment/label/review PRs within the granted scopes. **Opening or merging a PR needs `write:repository`** (not `write:issue` — see Decision §3); and **merging to a protected branch is never an autonomous agent action** — it is gated by branch protection + PR review ([AgDR-0018](AgDR-0018-codeowners-and-branch-protection-as-iac-on-forgejo.md) / [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md)). So the surface is `gh`-*like* for issues/PR-management, but **not** "agent self-merges to `main`".
- **Attribution**: bot-account actions are distinct from human actions in the audit trail; the agent's commit trailer (AgDR-0166) and its forge actions are both traceable to the `<project>-agent` identity.
- **CI use**: `tea` (or API calls) in Forgejo Actions authenticate with the same scoped token as a workflow secret, enabling automated issue/PR housekeeping.
- **Distinct from the git credential**: the repository-scoped push credential is unchanged; this token is additive and issue/PR-capable.
- **Agent runtime-awareness**: the consumer's `AGENTS.md` (AgDR-0158) carries a pointer so the agent *knows* it holds a forge token and reaches for `tea`/the API — not the push credential — for issue/PR work. Without it the capability exists but goes unused.

### Trip wires

- **Broaden scopes** only when a new agent mandate requires it (e.g. release automation needs `write:repository`); mint a new least-privilege token, never a blanket `admin` token.
- **Rotate** the agent token on the AgDR-0163 cadence or on suspected exposure; revoke at the bot account.
- **Forgejo-native client** if Forgejo ever diverges from Gitea-API compatibility enough to break `tea` — re-evaluate against a Forgejo-native CLI at that point (low probability; compatibility is a stated Forgejo goal).

## Baseline & Deviations

**Baseline:** [tea — the official Gitea CLI](https://gitea.com/gitea/tea) — **Accessed:** 2026-05-30
**Archived:** https://web.archive.org/web/20260513091358/https://gitea.com/gitea/tea
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- `tea` is the official Gitea CLI managing issues, pull requests, releases, labels, milestones across any number of instances — verified per [gitea.com/gitea/tea](https://gitea.com/gitea/tea).
- `tea` is positioned as a scoped, scriptable interface usable by LLM-powered agents to triage issues and orchestrate multi-repo changes — verified per the [tea product page](https://about.gitea.com/products/tea).
- Forgejo's REST API is Gitea-compatible (the live instance reports `9.0.3+gitea-1.22.0`) — verified empirically: the forge accepted a Gitea-style `Authorization: token` request.
- The `git push` credential is repository-scoped and cannot manage issues — verified empirically: the live API returned `token does not have at least one of required scope(s): [read:issue]`.

## Artifacts

- Operational runbook: [`fragments/runbooks/forge-management-cli-tea.md`](../../fragments/runbooks/forge-management-cli-tea.md) — bot-account + scoped-token creation, `tea login add`, common issue/PR/release recipes, CI secret wiring, rotation/revocation.

External sources:

- [tea — official Gitea CLI (MIT)](https://gitea.com/gitea/tea)
- [tea CLI command reference](https://gitea.com/gitea/tea/src/branch/main/docs/CLI.md)
- [tea product page](https://about.gitea.com/products/tea)
- [Forgejo documentation](https://forgejo.org/docs/latest/)
- [Gitea API (Swagger, Forgejo-compatible)](https://gitea.com/api/swagger)
