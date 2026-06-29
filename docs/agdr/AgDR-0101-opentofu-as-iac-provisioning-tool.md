---
id: AgDR-0101
timestamp: 2026-05-05T22:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MPL-2.0
license_osi: true
cost_model: free-self-host
boring_choice: forced-move
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/tofu/main.tf
    sha256: c28c4855238aa9d4d3987b287cfb30049a558136f58a570f2ed7a2626abf156a
---

# OpenTofu as the IaC provisioning tool

> In the context of a self-hosted OVH paved-road needing IaC provisioning, where OpenTofu is the OSS Terraform fork governed by the Linux Foundation post-HashiCorp BSL drama, I decided OpenTofu as the IaC provisioning tool, to achieve Terraform-syntax compatibility + free-OSS + community governance, accepting one McKinley forced-move token.

## Context

- The self-hosted posture is fixed (no Cloudflare end-to-end per earlier session decision); the paved road runs on a VPS provider (OVH) with Docker Compose orchestrating the application stack.
- **OLS has no IaC currently** — every infrastructure decision (VPS sizing, DNS records, firewall rules, backup buckets, monitoring containers) lives in someone's head or in ad-hoc SSH-edited config. This is the gap this AgDR closes for the paved road.
- **Terraform license change (Aug 2023)**: HashiCorp moved Terraform to BSL (Business Source License), restricting commercial competitive use. The community responded by forking Terraform into **OpenTofu**, now under the **Linux Foundation (CNCF sandbox project, April 2025)**, MPL-2.0 license, with named adopters including Boeing and Capital One. In 2026, OpenTofu is the canonical "modern Terraform" for new projects.
- **OVH provider** for OpenTofu (`ovh/ovh` — the official OVHcloud-maintained provider, MPL-2.0) is mature, documented, and OVHcloud-supported; it manages Public Cloud instances, DNS, networks, load balancers and more via the OVHcloud API. The canonical 1-instance-Docker-Compose-on-OVH OpenTofu boilerplate is ~50 lines of HCL (Public Cloud instance + DNS + network/firewall + cloud-init `user_data`).
- **The reliability dividend arrives early, not late**:
 - **DR time**: kill VPS, `tofu apply` → minutes to restore. Without IaC: hours of "what did I install? what was the firewall rule?"
 - **Audit trail**: every infra change goes through a Git PR with reviewable HCL diff — directly maps to RGPD record-keeping and ISO27001 / SOC2 audit controls.
 - **Drift detection**: state tracking surfaces "someone SSH'd in and changed nginx.conf" via `tofu plan`.
 - **Multi-environment**: `tofu workspace new staging` versus duplicating ad-hoc bash and watching it diverge.
- **Cloud-init covers the in-VPS bootstrap** (install Docker, ufw, fail2ban, create users) via the `user_data` field passed by OpenTofu — no separate config-management tool needed at the 1-VPS scale.
- **Ansible** owns post-boot configuration management per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md) (executed): OpenTofu provisions infrastructure, cloud-init does a minimal bootstrap, and Ansible takes over from there — see Consequences for the split.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **OpenTofu** | Open source MPL-2.0, CNCF-sandboxed (Apr 2025); same `ovh/ovh` provider as Terraform; named adopters Boeing / Capital One; canonical 50-line OVH boilerplate; full ecosystem of Terraform providers (4,800+); audit-trail-friendly | Requires learning HCL (modest investment); state file is itself a single point of failure if mishandled (mitigated by remote state backend) |
| Terraform (HashiCorp) | Same syntax, larger historical mindshare | **BSL license** since Aug 2023 restricts commercial competitive use; community has converged on OpenTofu for new projects |
| Pulumi | TypeScript-native (matches our TS-everywhere stack per [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)); great DX | Smaller provider ecosystem (~1,800 vs Terraform's 4,800); smaller community; less AI-agent training data; would diverge from the dominant ecosystem |
| Bash scripts + cloud-init only | No new tool, copy-pasteable | No state, no drift detection, no audit trail (or weak via git); painful disaster recovery; multi-env diverges immediately; no real reproducibility |
| Ansible (alone) for both provisioning + config | Single tool, idempotent | Provisioning via Ansible cloud modules is awkward; loses Terraform/OpenTofu state-tracking advantages; "wrong tool for provisioning" per industry consensus |
| NixOS (declarative OS) | Radical reproducibility; atomic rollback; everything is declared once | Steep learning curve; outside the team's TypeScript / NestJS comfort zone; small ecosystem for OVH workflows |
| Manual via UI provider | Zero new tool | No reproducibility, no DR story, no audit trail — disqualifying for a paved road meant to seed multiple SaaS |

## Decision

Chosen: **OpenTofu** as the canonical IaC tool, adopted from day 1, because (1) **the reliability dividend arrives early, not at scale**: even on a single VPS, the audit-trail / DR / drift-detection benefits compound versus bash+SSH; (2) **the upfront cost is mostly imagined**: the canonical OVH 1-VPS boilerplate is ~50 lines of HCL, freely available from community templates — the fear of "Terraform learning curve" is calibrated for enterprise scale, not a Docker Compose + OVH setup; (3) **OpenTofu is the canonical modern choice in 2026**: CNCF-sandboxed since April 2025, MPL-2.0, Boeing / Capital One adopters, full Terraform provider compatibility (including the mature, OVHcloud-official `ovh/ovh` provider) — "Terraform" is now legacy under BSL; (4) **audit-trail asymmetry**: a paved road targeting RGPD now and possibly SOC2 later cannot retrofit IaC cheaply, but it can *graduate into compliance* cheaply if IaC is in place from day 1; (5) **multi-environment quasi-free**: `tofu workspace new staging` is essential for the multiple SaaS the paved road is meant to seed; (6) **cloud-init covers the in-VPS bootstrap** today, so we do not need to also adopt Ansible immediately — the scope of this AgDR is intentionally provisioning-only.

This AgDR fixes the **tool**. The detailed configuration (state backend, provider version pin, module structure, variable conventions, workspace strategy, secrets handling) is intentionally not hardcoded here — it follows the **official OpenTofu and OVH provider documentation** at implementation time, project by project.

## Consequences

- All paved-road infrastructure resources (VPS, DNS records, floating IPs, firewall rules, backup buckets, monitoring stack provisioning) are declared in OpenTofu HCL, versioned in Git.
- **Cloud-init via `user_data`** (passed by OpenTofu to the OVH provider) handles in-VPS bootstrap: install Docker + Docker Compose, configure ufw, fail2ban, unattended-upgrades, create non-root SSH user. The cloud-init YAML is part of the OpenTofu code base.
- **State backend** is remote (OVH Object Storage S3-compatible recommended) per official guidance — the local-only state file is treated as a development convenience, not a production setup.
- **Multi-environment** via OpenTofu **workspaces** (`staging`, `prod`) — the paved-road default; per-project deviations possible.
- **Detailed configuration** (provider versions, module structure, variable conventions, state backend setup, secrets handling, cloud-init contents, workspace conventions) follows the **official OpenTofu and OVH provider documentation** at implementation time. Not hardcoded in this AgDR.
- **Ansible owns post-boot configuration management** per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md): cloud-init `user_data` stays minimal (create user, install python3, enable SSH) and Ansible takes over the rest. The split is justified once any of these holds (all true on the paved road):
 - The cloud-init `user_data` would exceed ~150 lines of YAML
 - The paved road provisions a 3rd VPS that needs the same configuration
 - Ongoing configuration drift needs re-apply semantics beyond "boot once"
 - A paved-road project requires complex orchestration across multiple hosts
- **Pulumi remains the natural supersede target** if a future paved-road project values TypeScript-native IaC enough to justify the smaller provider ecosystem.
- **No vendor lock-in**: OpenTofu is MPL-2.0 + CNCF-governed; even if HashiCorp's Terraform diverges further, OpenTofu maintains independent governance.
- **Migration path** if superseded later: OpenTofu code → Terraform = drop-in (same syntax); → Pulumi = full rewrite in TypeScript; → bash = regression.

## Baseline & Deviations

**Baseline:** [OpenTofu official documentation](https://opentofu.org/docs/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260416043926/https://opentofu.org/docs/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| State backend | OpenTofu defaults to local state file for newcomers; remote backends are recommended for any team/production use | Remote S3-compatible state on OVH Object Storage from day 1, even at 1-VPS scale | Single-point-of-failure mitigation; collaboration readiness; audit-trail compatibility (SOC2/RGPD) |
| Multi-environment strategy | Vendor docs show both workspaces and per-env directories; no strong opinion | Workspaces (`tofu workspace new staging/prod`) as paved-road default | Simpler for our single-host topology; per-project deviations allowed |
| In-VPS bootstrap | OpenTofu does not prescribe in-VPS configuration; user_data is provider-agnostic | Cloud-init `user_data` is reduced to minimum (create user, install python3, enable SSH); rest delegated to Ansible per [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md) | Cloud-init non-idempotency makes it unsafe for ongoing drift correction; Ansible owns post-boot config |
| Provider | OpenTofu supports any of 4,800+ providers | Pinned to OVH provider (paved-road VPS provider per project memory) | Matches the paved-road infrastructure choice; locks the canonical surface |

## Artifacts

- This AgDR
- OpenTofu official site: <https://opentofu.org>
- OVHcloud official Terraform/OpenTofu provider (`ovh/ovh`): <https://search.opentofu.org/provider/ovh/ovh/latest>
- OpenTofu CNCF sandbox status: <https://www.cncf.io/projects/opentofu/>
- OpenTofu Getting Started (official docs — provisioning walkthrough): <https://opentofu.org/docs/intro/>
- OpenTofu S3-compatible backend configuration (used with OVH Object Storage): <https://opentofu.org/docs/language/settings/backends/s3/>
- OVH cloud-init / Public Cloud knowledge base: <https://help.ovhcloud.com/csm/en-public-cloud-compute-cloud-init?id=kb_browse_cat&kb_id=8a4baa6cdba30150e0b3779e0b96190a>
- OVHcloud provider source + per-resource examples: <https://github.com/ovh/terraform-provider-ovh>
- OVHcloud Public Cloud + Terraform/OpenTofu official guide: <https://www.ovhcloud.com/en/public-cloud/terraform/>
- 2026 OpenTofu vs Terraform analysis: <https://www.turbogeek.co.uk/opentofu-vs-terraform-2026/>
- Future supersede landing target (TypeScript-native IaC if needed): <https://www.pulumi.com>
