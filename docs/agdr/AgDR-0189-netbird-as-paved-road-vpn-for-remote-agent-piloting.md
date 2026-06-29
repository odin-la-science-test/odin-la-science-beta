---
id: AgDR-0189
timestamp: 2026-05-16T18:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: BSD-3-Clause
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-30
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/netbird-as-paved-road-vpn.md
---

# Remote infrastructure access posture — hardened SSH by default, VPN / zero-trust overlay at scale

> In the context of remote access to self-hosted SaaS infra, I decided **hardened SSH as the single-server default and a mesh-VPN / zero-trust overlay (NetBird reference pick) as a scale trip-wire**, to achieve attack-surface reduction matched to maturity, accepting a public SSH port until the trip-wire fires.

## Context

- **The decision is the access posture, not a single tool.** Earlier this AgDR pinned NetBird outright; that over-prescribed a scale-up control for a single-server consumer. Secure remote access to self-hosted infrastructure is a generic SaaS concern, but the *right mechanism is maturity-dependent*: hardened SSH covers a single VPS with one or a few operators; a mesh VPN / zero-trust overlay earns its operational cost once you have several nodes, a growing team, or a compliance driver.
- **Direction comes from zero-trust, grounded in NIST SP 800-207**: *"Zero trust assumes there is no implicit trust granted to assets or user accounts based solely on their physical or network location"* (NIST SP 800-207, Aug 2020). The end state removes implicit network-location trust, defaults access policies to deny, and enforces least privilege near the resource. A public-internet SSH port and a private-network VPN are *both* transitional mechanisms toward that end state — the posture says which one fits the current scale.
- **SSH-hardened default is already paved-road-supported**: CIS Benchmarks ([AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md)) cover SSH hardening (key-only auth, no root login, no password auth) and `fail2ban` ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)) blunts brute-force on the exposed port. So the single-server default reuses existing decisions with zero new infrastructure.
- **Self-host / sovereignty posture** per [AgDR-0089](AgDR-0089-restic-ovh-object-storage-as-host-level-backup.md) + [AgDR-0100](AgDR-0100-docker-compose-as-container-orchestration.md) + free-self-host cost model ([AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md)) constrains the *VPN* pick (when adopted) to a free, OSS, self-hostable, non-US-relay-dependent option.
- **2026 ecosystem signals for the VPN-overlay tier** (independent verification via vendor docs + GitHub):
 - **NetBird** v0.71.2 (2026-05-16) — 25.3k stars, BSD-3 core + AGPLv3 on `management/`/`signal/`/`relay/`. Self-host quickstart generates a production docker-compose with bundled Dex identity (no external IdP), Caddy as built-in default reverse proxy, self-contained STUN/Coturn-TURN (no US-relay soft-dep). Sources: [docs.netbird.io/selfhosted-quickstart](https://docs.netbird.io/selfhosted/selfhosted-quickstart) + [docs.netbird.io/selfhosted-guide](https://docs.netbird.io/selfhosted/selfhosted-guide) + [github.com/netbirdio/netbird](https://github.com/netbirdio/netbird).
 - **Headscale** v0.28.0 (2026-02-04) — 38.4k stars, BSD-3, OSS Tailscale control plane; README states *"we do not support nor encourage the use of reverse proxies and container to run Headscale"* — operationally hostile to the AgDR-0100 compose pattern; default NAT-traversal fallback uses Tailscale's US-hosted DERP relays unless an extra DERP is self-hosted.
 - **Cloudflare Access (Zero Trust)** — free tier, but traffic transits the Cloudflare US edge (Schrems exposure) and it is a Zero-Trust HTTP proxy rather than an L4 VPN; valid for HTTP resources, misaligned with the OVH self-host sovereignty posture for general private-network reach.
 - **WireGuard raw** — GPLv2 kernel building block; zero NAT-traversal helpers, zero control plane, manual key distribution; the substrate every mesh-VPN above wraps.
 - **Tailscale Free Personal** — ToS prohibits business use (3 users / 100 devices); paid *Starter* (~$6/user/mo) fails the `free` constraint.
 - **ZeroTier Free** — BSL (not OSS-purist), 25-node free tier. **Nebula (Slack)** — MIT OSS, small community, lighthouse-based discovery less mainstream than WireGuard-mesh.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Hardened SSH default + VPN/zero-trust trip-wire** (chosen posture) | Zero new infra at single-server scale (reuses CIS 0132 + fail2ban 0137); access mechanism scales *with* the org instead of paying VPN operational cost upfront; tool-agnostic at the VPN tier (NetBird/Tailscale/Headscale/Cloudflare Access all remain valid picks); aligned with NIST 800-207 end state | Public SSH port remains exposed at v1 (mitigated: key-only + fail2ban + firewall); requires discipline to actually cross the trip-wire when the scale signal arrives |
| Mandate a VPN/zero-trust overlay from v1 (the prior NetBird-only stance) | Smallest attack surface from day one; no public SSH | Over-engineered for a single VPS / solo operator; 5-container VPN stack + identity provider to run for one user; the prior consumer (OLS) shipped on plain SSH and never needed it |
| Public SSH only, no posture / no trip-wire | Simplest | Leaves the access posture undecided — no documented path to the zero-trust end state as the org scales; a security audit would flag the gap with no answer on file |

### VPN / zero-trust overlay options (evaluated for the trip-wire tier)

| Option | Pros | Cons |
|--------|------|------|
| **NetBird self-hosted** (reference pick when the VPN trip-wire fires) | BSD-3 core; active (v0.71.2, 2026-05-16); bundled Dex identity (no external IdP v1); Caddy built-in default reverse proxy (AgDR-0103); self-contained STUN/TURN (no US-relay soft-dep — sovereignty-clean); native iOS/Android in-core; Docker-Compose quickstart (AgDR-0100) | 5 services to run; AGPLv3 on mgmt/signal/relay (no obligation if unmodified) |
| Headscale | 38.4k stars; official Tailscale OSS mobile clients (top UX); single Go binary; BSD-3 | Upstream anti-container/anti-reverse-proxy stance vs AgDR-0100; default DERP relay is US-hosted unless self-hosted |
| Cloudflare Access (Zero Trust Free) | Nothing to run (managed); free tier; WARP mobile client | Cloudflare US edge (Schrems); HTTP-proxy not L4 VPN; Cloudflare identity lock-in |
| WireGuard raw | GPLv2; minimal footprint | No control plane / NAT-traversal / mobile UX; manual key rotation |
| Tailscale Paid (Starter ~$6/user/mo) | Best-in-class managed UX | Paid — fails `free` |
| Tailscale Free Personal | Same UX | ToS prohibits business use |
| ZeroTier Free / Nebula | Established / Slack-proven | BSL + 25-node limit / smaller community + niche discovery model |

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Posture grounded in NIST zero-trust; free + OSS WireGuard-mesh / zero-trust candidates evaluated for the overlay tier:

- **NIST SP 800-207 Zero Trust Architecture** (<https://csrc.nist.gov/pubs/sp/800/207/final>) — access-posture authority (no implicit network-location trust, deny-default, least privilege near the resource).
- **NetBird** (<https://github.com/netbirdio/netbird>) — BSD-3 + AGPLv3, WireGuard + Coturn, bundled Dex, native mobile, fully self-host; **reference VPN pick**.
- **Headscale** (<https://github.com/juanfont/headscale>) — BSD-3 Tailscale control plane; **rejected** on Docker-friendliness + DERP US-soft-dep.
- **Tailscale** (<https://tailscale.com/>) — proprietary control plane; **rejected** on free-tier-business-prohibition / paid fails `free`.
- **Cloudflare Access** (<https://www.cloudflare.com/plans/zero-trust-services/>) — SaaS Zero Trust; **rejected** for general reach on Schrems / non-VPN mechanism / lock-in.
- **WireGuard** raw (<https://www.wireguard.com/>) — GPLv2 substrate; **rejected** as a direct pick on operational toil.
- **ZeroTier** (<https://github.com/zerotier/ZeroTierOne>) — BSL; **Nebula** (<https://github.com/slackhq/nebula>) — MIT, small community; both **rejected** on license/community posture.

Verdict: the **posture** (hardened SSH default → VPN/zero-trust at scale) is the generalizable decision; **NetBird** is the only overlay candidate that simultaneously satisfies Docker-Compose deployment (AgDR-0100), self-contained NAT traversal (no US-relay soft-dep), native mobile, free + OSS, and active 2026 maintenance — so it is the reference pick *when the trip-wire fires*, not a v1 mandate.

## Decision

Adopt a **maturity-staged remote-access posture**, **because** a single tool cannot fit both a one-VPS solo deployment and a multi-node team without over- or under-securing one of them — the right mechanism follows operational maturity toward the NIST 800-207 end state:

1. **Default (single-server / solo–small-team): hardened SSH.** Key-only authentication, root login disabled, password auth disabled, host firewall restricting the SSH port, `fail2ban` ([AgDR-0137](AgDR-0137-fail2ban-as-host-level-intrusion-prevention.md)) on it, per CIS Benchmarks ([AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md)). This is the sanctioned access mechanism and requires no new infrastructure. [AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md) agent piloting runs over SSH port-forwarding at this tier.
2. **Trip-wire to a VPN / zero-trust overlay** when any of: more than one node to reach; team grows past a couple of operators; a compliance driver (e.g. SOC 2) or a security audit flags public-SSH exposure; or internal dashboards need private-network gating instead of RFC1918 / Caddy ACLs. Crossing it moves toward the NIST 800-207 end state (deny-default, identity-based, least-privilege near the resource).
3. **Reference VPN pick (tool-agnostic decision): NetBird self-hosted** — free, OSS, self-contained NAT traversal, bundled Dex identity, Caddy-fronted, native mobile, Docker-Compose-aligned. Tailscale / Headscale / Cloudflare Access remain legitimate alternatives chosen against the same constraints (free, sovereign, Docker-friendly) at adoption time. NetBird's concrete stack (management / signal / relay / coturn / dashboard + Dex, install-script bootstrap, shared Caddy block) is documented in the runbook for when the trip-wire fires.

McKinley innovation tokens spent: **0** — the default reuses SSH + CIS + fail2ban (all paved-road); the overlay tier, when reached, adopts NetBird per its own upstream docs with bundled Dex eliminating an external-IdP boundary token.

## Consequences

- **Single-server consumers are conformant on hardened SSH** with no VPN stack to run — the access posture is decided and documented, not absent.
- **SSH hardening is the enforced control at the default tier**: key-only + no-root + no-password (CIS 0132) + fail2ban (0137) + firewalled port. The public SSH port is the accepted residual at this tier; the trip-wire is the documented path to closing it.
- **When the VPN trip-wire fires** (NetBird reference path): ~5 containers + Caddy block + Dex on the host (~100–200 MB RAM idle); `netbird.{{DOMAIN}}` Caddy routing; Coturn UDP/TCP 3478 (+5349 TLS) opened on the firewall; secrets under the paved-road secret manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)) at `secret/netbird/admin` + `secret/netbird/devs/<username>`. Then SSH is rebound to the VPN interface and dashboard ACLs move to tailnet-only.
- **[AgDR-0171](AgDR-0171-opencode-serve-remote-piloting-runbook.md)**: the deferred-VPN-choice slot references this AgDR — SSH port-forwarding is the default piloting transport; the VPN overlay is the trip-wire upgrade.

### Trip wires

- **Adopt the VPN/zero-trust overlay** when: >1 node to reach, OR team grows past ~2–3 operators, OR a compliance/audit driver flags public SSH, OR internal dashboards (Grafana / Forgejo / secret-manager UI) need private-network gating beyond RFC1918 ACLs. Conversion (NetBird path): replace Caddy RFC1918 ACLs with tailnet-only ACLs; bind `sshd ListenAddress` to the VPN interface; close the public SSH port.
- **External OIDC** (Keycloak / Zitadel / Google Workspace) when the team adopts centralized SSO/MFA — replaces bundled Dex via NetBird's generic-OIDC integration.
- **Managed control plane** (Tailscale Paid / NetBird Cloud) if self-host operational burden outweighs a per-user paid plan (rough breakeven ~20 devs at ~$6/user/mo) — re-evaluate via the [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md) methodology trigger.

## Baseline & Deviations

**Baseline:** [NIST SP 800-207 — Zero Trust Architecture](https://csrc.nist.gov/pubs/sp/800/207/final) (Rose, Borchert, Mitchell, Connelly) — **Accessed:** 2026-05-30
**Archived:** https://web.archive.org/web/20260525090453/https://csrc.nist.gov/pubs/sp/800/207/final
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Default access mechanism | Zero-trust end state removes implicit network-location trust; deny-default, identity-based access near the resource | Hardened SSH (public port, key-only + CIS + fail2ban) as the single-server default | 800-207 is the *target architecture*; for a single VPS / solo operator, a full ZTA/VPN overlay is disproportionate. SSH-hardened is the pragmatic transitional mechanism; the trip-wire is the documented path to the 800-207 end state as the org scales. |
| Implementation specificity | 800-207 is technology-agnostic (no VPN/SSH guidance) | We name a concrete reference VPN pick (NetBird) + concrete SSH hardening controls | The standard intentionally omits product guidance; the paved road must pick concrete, free, sovereign, OSS tools, evaluated in Options Considered. |

## Artifacts

- Operational runbook: [`fragments/runbooks/netbird-as-paved-road-vpn.md`](../../fragments/runbooks/netbird-as-paved-road-vpn.md) — SSH-hardened default posture + VPN-overlay (NetBird) bootstrap when the trip-wire fires: install-script, dashboard admin setup, per-dev onboarding, phone QR flow, revoke, SSH-rebind expansion.
- Caddy snippet block (in [`templates/deploy/caddy/Caddyfile`](../../templates/deploy/caddy/Caddyfile)) — `netbird.{{DOMAIN}}` routing for projects that cross the VPN trip-wire and share a single Caddy instance.
- Just recipes (in [`templates/monorepo-base/justfile`](../../templates/monorepo-base/justfile)): `netbird-mint-setup-key`, `netbird-revoke-setup-key`, `netbird-list-peers`.

External sources:

- [NIST SP 800-207 — Zero Trust Architecture](https://csrc.nist.gov/pubs/sp/800/207/final)
- [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks) (SSH hardening — see AgDR-0132)
- [OpenSSH](https://www.openssh.com/)
- [NetBird GitHub](https://github.com/netbirdio/netbird)
- [NetBird self-host quickstart](https://docs.netbird.io/selfhosted/selfhosted-quickstart)
- [NetBird self-host guide](https://docs.netbird.io/selfhosted/selfhosted-guide)
- [Headscale](https://github.com/juanfont/headscale)
- [Tailscale](https://tailscale.com/)
- [Cloudflare Zero Trust](https://www.cloudflare.com/plans/zero-trust-services/)
- [WireGuard](https://www.wireguard.com/)
