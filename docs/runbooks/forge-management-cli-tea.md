---
title: 'Forge management — tea CLI + scoped agent token'
description: 'Operate the self-hosted Forgejo (issues, PRs, releases, labels) with tea + the Forgejo REST API, per AgDR-0214.'
last_updated: '2026-06-02'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0214', 'AgDR-0012']
---

# Forge management — `tea` CLI + scoped agent token

How an agent or human drives the self-hosted Forgejo forge
(`https://forgejo.odinlascience.fr`, repo `Odin-La-Science/OLS`) the way `gh`
drives GitHub. `tea` (the official Gitea CLI, Forgejo-API-compatible) is the
canonical client; the Forgejo REST API is the substrate for anything `tea` can't
do — or, on this dev box, the simplest path from bash (see the Windows caveat).

The `git push` credential is **repository-scoped** and cannot touch issues/PRs
(`token does not have at least one of required scope(s): [read:issue]`). A
separate, issue-scoped token on the dedicated bot account is required.

## Bot account + token

A dedicated non-admin bot account **`ols-agent`** exists on the forge (keeps
agent actions attributable and separately revocable). Mint a least-privilege
token for it. Forgejo runs as the `ols-forgejo` Docker container on the prod host
`137.74.16.99`; the `forgejo` binary refuses to run as root, so exec as `git`:

```bash
ssh debian@137.74.16.99 "docker exec -u git ols-forgejo forgejo admin user \
  generate-access-token --username ols-agent --token-name <unique-name> \
  --scopes 'read:repository,read:user,write:issue' --raw"
```

- Scopes (per AgDR-0214 §3): map to the mandate. Per the
  [Forgejo token-scope docs](https://forgejo.org/docs/latest/user/token-scope/),
  `write:issue` covers issue **and PR** _comments / labels / milestones_ (PRs are
  issues) — but **opening or merging a PR is a repository operation requiring
  `write:repository`**, NOT `write:issue` (the earlier "issue scope covers PRs"
  claim here was wrong). So:
  - **Issue-triage mandate** (`/sweep`, `paved-road-issue-from-finding`,
    `/autofix` filing): `read:repository`, `read:user`, `write:issue` —
    least-privilege.
  - **PR open/merge mandate**: add `write:repository`. Per AgDR-0214 merging to a
    protected `main` is NOT a default agent action — it is a human/required-approval
    - green-CI gate (AgDR-0018 / AgDR-0155). On **this dev box** an explicit local
      override (`AGENTS.local.md` → "Override gate : forge") authorises the agent to
      use a `write:repository` token to open AND merge PRs on the PO's behalf, exactly
      like the SSH-prod override; mint with
      `--scopes 'write:repository,read:repository,read:user,write:issue'`.
  - **Never** request `admin`/`sudo`. Scopes are immutable per token — widening
    means minting a new one.
- **`read:user` is mandatory for `tea login add`** — it fetches the account on
  add; without it you get `token does not have required scope(s): [read:user]`.
  (A token for REST-only issue work can drop `read:user`.)
- Capture `--raw` output straight to a `chmod 600` file; never echo or inline it
  (AgDR-0163). Storage follows the consumer: tea's own login config, or a local
  `chmod 600` file — not the central secret manager (that's for app-runtime
  secrets, AgDR-0105).

## Using `tea`

```bash
tea login add --name ols --url https://forgejo.odinlascience.fr --token <TOKEN>
tea issues list  --login ols --repo Odin-La-Science/OLS --state open
tea issues create --login ols --repo Odin-La-Science/OLS --title "…" --description "…"
```

`tea login add` stores the token in tea's config; subsequent commands just need
`--login ols` (or rely on the default login).

### Windows / MSYS caveat (this dev box)

**`tea` hangs forever when launched through MSYS/Git-bash** (the bash pipe breaks
its TTY/stdin detection — even `tea --version` never returns). The binary is
fine: launched **natively via PowerShell** it returns instantly. So on Windows,
invoke it from a PowerShell script, e.g.:

```powershell
# run-tea.ps1  →  powershell -NoProfile -ExecutionPolicy Bypass -File run-tea.ps1
$exe = 'C:\Users\<you>\scoop\apps\tea\current\tea.exe'
& $exe issues list --login ols --repo Odin-La-Science/OLS --state open
```

Use a `.ps1` file rather than `-Command "…$var…"` — bash eats `$`-variables
before PowerShell sees them. Unrelated gotcha if you shell out to cmd:
`MSYS_NO_PATHCONV=1 cmd.exe /c '…'` (a bare `cmd /c` mangles the `/c` flag into a
path and drops into an interactive prompt). When you'd rather stay in bash, use
the REST API below instead.

## Using the REST API (bash-friendly substrate)

```bash
API=https://forgejo.odinlascience.fr/api/v1 ; REPO=Odin-La-Science/OLS
TOK=$(cat /path/to/chmod600-token-file)
curl -s -H "Authorization: token $TOK" "$API/repos/$REPO/issues?state=open"
curl -s -X POST -H "Authorization: token $TOK" -H 'Content-Type: application/json' \
  -d '{"title":"…","body":"…"}' "$API/repos/$REPO/issues"
```

Note: the issue-create API attaches **labels by numeric ID, not name** — resolve
them first with `GET $API/repos/$REPO/labels`.

## Label taxonomy

The paved-road label taxonomy that `paved-road-issue-from-finding` / `/sweep` /
`/autofix` consume as a contract now exists on the repo: `api-test`,
`browser-test`, `audit`, `autofix`, `pentest` (source), `bug`, `enhancement`
(kind), `critique`, `majeur`, `mineur` (severity), and `needs-po-review`
(critical-path → blocks merge to main). Alongside the pre-existing `chore`,
`documentation`, `needs-po`, `security`, `ux`. Creating/editing labels needs a
token with `write:repository`; applying labels to an issue needs `write:issue`
(`POST /repos/$REPO/issues/{index}/labels` with numeric label IDs).

## Rotation / revocation

- Rotate the agent token on the AgDR-0163 cadence or on suspected exposure.
- Revoke a token at the bot account: Forgejo UI → `ols-agent` → Settings →
  Applications → delete the token. Multiple stale tokens on `ols-agent` are
  harmless if least-privilege, but prune them to avoid sprawl.
- Broaden scopes only for a new mandate (e.g. release automation needs
  `write:repository`); mint a fresh least-privilege token, never a blanket admin.
