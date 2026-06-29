---
id: AgDR-0102
timestamp: 2026-05-05T23:10:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-3.0-or-later
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/ansible/playbook.yml
    sha256: 975bac2c95ad57d1f70b5a5371f52790fdf1b8630802210b744893cb9504fcf6
---

# Ansible as the configuration management tool

> In the context of a ~4 OVH VPS paved-road needing reproducible host configuration, I decided Ansible as the configuration management tool, to achieve declarative idempotent host provisioning + SSH-only agentless operation, accepting Ansible YAML verbosity.

## Context

- The infra stack is provisioning-via-OpenTofu ([AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md)) + runtime-via-Docker ([AgDR-0099](AgDR-0099-docker-as-container-runtime.md)) + orchestration-via-Compose ([AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md)). The remaining gap is **in-VPS configuration**: install Docker / ufw / fail2ban / SSH hardening / unattended-upgrades, then keep them in spec as the system evolves.
- **Cloud-init alone is not sufficient for ongoing config management**: Canonical's own documentation warns *"If you rerun the cloud-init process, you might lose data and overwrite credentials such as SSH keys and passwords... avoid rerunning cloud-init in a production environment"*. Cloud-init is designed for **first boot only**; modules use a frequency model (PER_INSTANCE / PER_BOOT), not idempotency. Drift correction post-boot is fundamentally outside its scope.
- Compliance angle: SOC2 / ISO27001 audit guidance lists *"Salt, Ansible, Terraform, Chef, Puppet, or CloudFormation"* as expected reproducible-infra evidence — config management tooling is part of the answer to "show how this server is configured and kept that way over time". Cloud-init is not on that list.
- Patching/hardening drift is a real ops surface even at 1 VPS over 12 months: unattended-upgrades + fail2ban + SSH policies + new CVE responses evolve, and "ssh in and edit" is the canonical source of "I broke my server fixing X".
- The upfront cost objection is largely imagined: **ready-made templates** (`jstet/docker_compose_host_hetzner` Copier template that scaffolds OpenTofu + Ansible + Docker Compose together — Hetzner-targeted, adapted to the OVH provider here; `nickjj/ansible-docker` for the Docker install role) collapse a working baseline to ~1 day for someone already fluent in YAML (which is everyone using Docker Compose).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Ansible** | Idempotent re-applicable playbooks (the killer feature cloud-init lacks); huge community + Galaxy roles; SSH agentless (no agent on target); `nickjj/ansible-docker` and similar templates collapse setup cost; SOC2/ISO27001 mapping (1 role ↔ control); battle-tested for VPS bootstrap + ongoing config | Debugging UX is a known pain point; YAML can grow into spaghetti without discipline; slower than pyinfra at scale |
| Cloud-init **alone** (defer Ansible) | Simplest possible setup; no new tool; integrated to provider | **Not idempotent and not safe to re-run in production** (Canonical's own docs); can only do bootstrap, not drift correction; SOC2 absent from acceptable evidence list; falls back to ssh+bash for any post-boot change |
| Bash scripts via SSH | Zero learning curve | No idempotency, no audit trail (or weak via git), no inventory abstraction, no roles — exactly the failure mode the paved road exists to prevent |
| pyinfra | Python instead of YAML; ~10× faster execution; agentless; idempotent | Smaller community; smaller ecosystem of pre-built roles; less AI-agent training data; would diverge from the dominant config-mgmt ecosystem |
| Salt / Chef / Puppet | Mature config management | Agent-based or heavier setup; smaller relevance to solo / B2B SaaS Docker Compose stacks in 2026 |
| NixOS (full declarative OS) | Atomic config + rollback; truly reproducible | Steep learning curve; outside the team's comfort zone; would force re-deciding many earlier AgDRs |

## Decision

Chosen: **Ansible**, because (1) **cloud-init's non-idempotency disqualifies the "skip Ansible" path**: Canonical's own docs explicitly warn against re-running cloud-init in production, meaning a paved road relying on cloud-init alone has *no safe drift-correction mechanism* — the fallback is ssh+bash, exactly what we want to avoid; (2) **the audit-trail asymmetry compounds with [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md)**: OpenTofu gives us audit-able infra changes, Ansible gives us audit-able in-VPS config changes — together they make the SOC2 / ISO27001 trajectory cheap to graduate into; (3) **upfront cost is mostly imagined**: `jstet/docker_compose_host_hetzner` (Copier template scaffolding OpenTofu + Ansible + Docker Compose — Hetzner-targeted, adapted to OVH here) and `nickjj/ansible-docker` collapse the day-1 setup to ~1 day for anyone fluent in YAML; (4) **ongoing patching / hardening drift** is real even at 1 VPS — Ansible re-applies in seconds, while drift on a hand-tuned VPS is the #1 source of "I broke my server fixing X"; (5) **Ansible is the dominant ecosystem** for SSH-agentless config management — maximum AI-agent training data, maximum third-party role availability, smallest hiring/onboarding gap.

This AgDR fixes the **tool**. Detailed playbook structure, role granularity, inventory layout, vault / secrets handling, CI integration, and re-apply cadence are intentionally not hardcoded here — they follow the **official Ansible documentation** and the chosen template's conventions at implementation time.

## Consequences

- All paved-road VPS configuration (in-VPS bootstrap + ongoing drift correction) flows through **Ansible playbooks**, versioned in Git alongside the OpenTofu code.
- **Cloud-init via OpenTofu `user_data`** is reduced to its safe scope: minimal first-boot setup that gets the box reachable by Ansible (typically: create the non-root SSH user with the right key, install python3, enable SSH). Everything else (Docker install, ufw, fail2ban, hardening, app deploy hooks) is Ansible's job.
- **Canonical role layout** to start (per templates referenced):
 - `base` role: SSH hardening, ufw, fail2ban, unattended-upgrades, non-root user
 - `docker` role: install Docker + Docker Compose CLI plugin (using `nickjj/ansible-docker` or equivalent)
 - `app` role: render `.env`, `git pull`, `docker compose up -d` (per project)
- **Inventory**: typically a single host group per environment (`staging`, `prod`); structured per project. Detailed conventions follow the chosen template.
- **Re-apply cadence**: at minimum on every infra/config change PR; ideally weekly via CI as a drift check.
- **Ansible Vault** for secrets that must live in Git encrypted; OVH / Caddy / app secrets can also live in OpenTofu state (per the cloud-provider provisioning AgDR).
- **Re-evaluation triggers** for switching the config-management tool:
 - Ansible debugging UX becomes a measurable productivity blocker for the team
 - A specific paved-road project hits a complexity ceiling that pyinfra / NixOS would solve more cleanly
 - The Ansible governance model (post-Red Hat / IBM acquisition) shifts in ways that compromise the open-source posture
- **Migration path** if superseded: Ansible playbooks → pyinfra is structurally similar (same conceptual model, Python instead of YAML); → NixOS is a full rewrite of the OS-level layer.

## Baseline & Deviations

**Baseline:** [Ansible official documentation](https://docs.ansible.com/ansible/latest/index.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20251102124903/https://docs.ansible.com/ansible/latest/index.html
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Bootstrap split | Ansible can manage everything from first boot if given SSH access | Cloud-init handles minimal first-boot (user + SSH + python3); Ansible owns everything from then on | OpenTofu `user_data` is the only mechanism available pre-SSH; minimum cloud-init keeps drift surface in Ansible |
| Role sourcing | Vendor allows any role authorship | `nickjj/ansible-docker` for the Docker role and `jstet/docker_compose_host_hetzner` Copier template (Hetzner-targeted, adapted to OVH) as starting points | Collapses day-1 setup; community-validated for the OpenTofu + Ansible + Docker Compose shape |
| Re-apply cadence | Vendor docs do not prescribe a cadence | At minimum on every infra/config-change PR; ideally weekly via CI as drift check | Drift correction is the load-bearing reason for adopting Ansible at this scale |
| Secrets handling | Ansible Vault is one option among many (env vars, integrations) | Ansible Vault for Git-encrypted secrets that travel with playbooks; OVHcloud Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) for runtime secrets — Ansible Vault no longer carries any self-hosted-secrets-daemon unseal/Shamir material (the managed store removes that custody burden) | Two-layer separation aligns with the paved-road secrets-management decision |

## Artifacts

- This AgDR
- Ansible official site: <https://www.ansible.com>
- Ansible documentation: <https://docs.ansible.com>
- `jstet/docker_compose_host_hetzner` (Hetzner-targeted OpenTofu + Ansible + Docker Compose template; structural starting point adapted to the OVH provider): <https://github.com/jstet/docker_compose_host_hetzner>
- `nickjj/ansible-docker` (Docker install role): <https://github.com/nickjj/ansible-docker>
- Cloud-init not safe to re-run (decisive): <https://docs.cloud-init.io/en/latest/howto/rerun_cloud_init.html>
- SOC2 valid evidence guide: <https://www.thesoc2.com/post/what-counts-as-valid-evidence-in-soc2-type-ii-audits>
- HN AWS→OVH ISO 27001 with Ansible: <https://news.ycombinator.com/item?id=44335920>
- Future supersede landing target (lighter alternative): <https://pyinfra.com>
- Companion decisions: [AgDR-0101](AgDR-0101-opentofu-as-iac-provisioning-tool.md) (provisioning), [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) (runtime), [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) (orchestration)
