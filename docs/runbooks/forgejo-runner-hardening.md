---
title: 'Forgejo CI runner hardening'
description: 'Hardening surfaces for the self-hosted Forgejo Actions runners, per AgDR-0107.'
last_updated: '2026-06-18'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0107', 'AgDR-0132']
---

# Forgejo CI runner hardening

OLS runs self-hosted Forgejo Actions runners (AgDR-0107) on the single OVH host.
Hardening surfaces (under `deploy/`):

- **fail2ban** — `deploy/fail2ban/jail.local` bans brute-force / abuse against the
  exposed services.
- **Host baseline** — `deploy/host-baseline/` applies the CIS hardening posture
  (AgDR-0132).
- **Scoped registry token** — push uses a narrow `write:package` PAT
  (`PACKAGES_TOKEN`), not a broad token.

## Operating notes

- Runners execute PR-supplied code; keep them in the dedicated CI network context
  and grant a job only the secrets it needs.
- `[PO/ops]` Confirm the runner isolation model (ephemeral vs persistent, egress
  limits) against the AgDR-0107 hardening checklist before widening who can open PRs.

## Resource limits (co-tenant single-host)

The runners share the single OVH VPS (12 vCPU / 45 GiB) with prod, staging, the Forgejo
forge and the observability stack. Per AgDR-0107 §"Runner resource governance", every
runner that can pick up a heavy job declares a per-job ceiling so a CI burst can never
monopolise the box:

- **KEDA `ScaledJob` pods** (`forgejo-runners` ns) — `resources.limits` = `cpu: 1,
memory: 1Gi`, `maxReplicaCount: 4` → pool aggregate ceiling 4 vCPU / 4 GiB.
- **`:host` daemon runner** (`/home/debian/.forgejo-runner/config.yml`, the docker-socket
  variant for testcontainers / build jobs) — `container.options: "--cpus=6 --memory=12g
--memory-swap=12g"`. 6 vCPU hard ceiling; 12 GiB RAM (double the documented ESLint
  `--max-old-space-size=6144` ceiling so green CI does not OOM); **swap disabled** for the
  job (`--memory-swap == --memory`) so a runaway job cannot exhaust the host's 4 GiB swap.
- **Worst-case burst** = 6 (host) + 4 (KEDA) = 10 of 12 vCPU → ≥2 vCPU stay reserved for
  prod / forge / staging. CI elasticity yields to prod availability.

Applied 2026-06-18 (load-37 / swap-exhaustion incident). The host config is **not**
Ansible-managed (see drift note), so the edit is in-place; backup at `config.yml.bak-runner-cap`.
Verify a live job is actually capped:

```sh
# while a FORGEJO-ACTIONS-TASK container runs on the :host runner:
docker inspect "$(docker ps --format '{{.Names}}' | grep FORGEJO-ACTIONS-TASK | head -1)" \
  --format '{{.HostConfig.NanoCpus}} {{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}'
# expect: 6000000000  12884901888  12884901888
```

## Realization drift (2026-06, `[align-paved]` vs AgDR-0107)

- **KEDA-on-k3s is live and AgDR-0107-compliant** — `forgejo-runners` ns runs ephemeral
  one-job pods; KEDA operator + Forgejo scaler present. ✅
- **No Ansible role / OpenTofu module** — AgDR-0107 Artifacts list
  `deploy/ansible/roles/forgejo-runner/` and `deploy/forgejo/runners.tf`; **neither exists**
  in OLS or upstream spr. The `:host` runner and KEDA manifests are hand-installed. Closing
  this to Ansible/OpenTofu provisioning (AgDR-0101/0102) is open follow-up — until then the
  resource cap above is hand-applied on prod and MUST be re-applied if the host is rebuilt.
- **Two legacy GitHub.com runners** — `actions.runner.Odin-La-Science.ols-prod-runner{,-2}`
  (systemd, under `/home/github-runner/`) registered to `github.com/Odin-La-Science`, **0 jobs
  in 30 days**, idle-listening. GitHub VCS/Actions are rejected by AgDR-0012/0107 and no AgDR
  justifies a GitHub mirror. **Decommission candidate — pending PO confirmation** of why the
  mirror exists before removal.
