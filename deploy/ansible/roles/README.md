# Ansible roles — OLS paved-road VPS configuration (AgDR-0102)

These roles implement the canonical AgDR-0102 layout. The names match
`../playbook.yml` exactly (`common`, `docker`, `app`).

| Role     | Responsibility                                                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `common` | SSH hardening, UFW firewall, fail2ban, unattended-upgrades + host-baseline audit crons (Lynis AgDR-0180, docker-bench AgDR-0132). |
| `docker` | Docker Engine + Compose v2 plugin from the official Docker apt repo (AgDR-0099 / AgDR-0100).                                      |
| `app`    | Checkout the repo, render `.env`, registry login, `docker compose up -d` into `/opt/ols` (AgDR-0100).                             |

## Running

```bash
cd deploy/ansible
ansible-galaxy collection install -r requirements.yml
ansible-playbook playbook.yml            # converge
ansible-playbook playbook.yml --check --diff   # drift detection (AgDR-0181)
```

## Drift-detection discipline (AgDR-0181)

Tasks avoid `register`-then-`when:` flows so `--check --diff` stays reliable.
Read-only verification tasks (e.g. `docker compose version`) carry
`check_mode: false` + `changed_when: false`. Secret values are never committed:
inject `app_env` / registry credentials via Ansible Vault or `-e` at run time
(AgDR-0105 runtime secrets, AgDR-0163 no inlined secrets).
