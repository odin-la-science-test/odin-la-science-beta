---
id: AgDR-0137
timestamp: 2026-05-06T14:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-2.0-or-later
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/fail2ban/jail.local
    sha256: d0f44250945eb5fa80b7d35ea4f649ecf2ddf5aee7726311c71512f9cedec978
---

# fail2ban as the host-level intrusion prevention and IP-blocking layer

> In the context of a self-hosted OVH VPS paved-road needing host-level intrusion prevention, I decided fail2ban as the host-level IPS, to achieve log-based automatic IP blocking, accepting fail2ban's local-only scope.

## Context

- **Three-layer rate-limiting strategy** (defense in depth — this AgDR is the **first / host firewall layer**):
 - **Layer 1 — Host firewall (this AgDR)**: fail2ban parses sshd + Caddy logs, identifies brute-force / scanner / scraper patterns, blocks malicious IPs at iptables/nftables level **before** they reach Caddy/NestJS
 - **Layer 2 — Auth endpoints**: Passport.js + custom throttling for login / password reset / MFA per [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)
 - **Layer 3 — App business endpoints**: `@nestjs/throttler` + Valkey ([AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md))
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **fail2ban = the textbook boring incumbent**: 20+ years in production (since 2004), GPL-2.0-or-later, ships in **every Linux distro by default**, actively maintained ([fail2ban GitHub](https://github.com/fail2ban/fail2ban))
 - **CrowdSec = modern challenger**: founded ~2020, ~6 years old, crowdsourced intel as differentiator
 - **2026 sources explicitly recommend fail2ban for low-traffic single-VPS** ([didi-thesysadmin 2026](https://didi-thesysadmin.com/2026/01/06/fail2ban-vs-crowdsec-which-should-you-use-in-production/), [onidel 2025](https://onidel.com/blog/fail2ban-vs-crowdsec-vps-2025), [DoHost 2026 agentic shift](https://dohost.us/index.php/2026/03/05/the-agentic-shift-comparing-fail2ban-with-crowdsec-and-wazuh-in-2026/)): *"with low traffic, mostly brute-force threats, and limited resources (e.g., cheap VPS), fail2ban is the best pick because it's simple, light, and handles basic attacks without fuss"*
 - **No documented fail2ban failure** at B2B SaaS / single-VPS / pre-launch scale that CrowdSec specifically solves
- **fail2ban architecture** :
 - Python daemon parsing log files (sshd, Caddy access log, etc.)
 - Configurable filter patterns per service ("jail")
 - Action: ban IP via iptables/nftables (firewall-level blocking)
 - Standard jails ship with the package: sshd, apache-auth, nginx-http-auth, postfix, dovecot, etc.
 - Caddy filter requires custom regex but is well-documented
- **AI tooling alignment**: Claude/v0/ChatGPT output fail2ban configs by default for SSH/HTTP brute-force questions (massive training data, 20+ years of forum posts/tutorials)
- 2026 ecosystem signals (cross-checked):
 - **fail2ban v1.x stable**, ~13.6k GitHub stars, GPL-2.0-or-later, actively maintained
 - **`f2b-caddy` filter** community-maintained for Caddy log parsing
 - **Default ships in Debian, Ubuntu, Fedora, RHEL, Arch, Alpine** — zero new package surface
- **OLS reference**: OLS does not yet have host-level IPS deployed — paved road introduces fail2ban as canonical first-line defense. OLS migration optional and out of scope.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **fail2ban** | 20+ years production (since 2004); ships in every Linux distro by default (zero new package surface); GPL-2.0-or-later/OSI; standard jails (sshd, Caddy, nginx, postfix) ship with package; AI tooling default; 2026 sources explicitly recommend for low-traffic single-VPS; zero innovation token (McKinley boring) | No community-curated threat intel (CrowdSec's main differentiator); Python daemon (slightly heavier than Go alternatives but negligible at our scale); regex-based filter authoring requires care |
| CrowdSec | Crowdsourced threat intel via blocklists; behavior scenarios; Go binary (lightweight); modern bouncer architecture for Caddy | **Modern McKinley token spend** without documented fail2ban failure at B2B SaaS scale; key differentiator (crowd intel) primarily benefits **public-facing services at scale**, not pre-launch B2B SaaS startup pro; ~6 years old vs fail2ban 20+; AI tooling defaults to fail2ban |
| ModSecurity / OWASP CRS | Mature WAF with comprehensive rule set | Heavy (multi-component, hard to tune); designed for nginx/Apache primarily; high false-positive rate without aggressive tuning; wrong scope for IPS |
| Cloudflare WAF | Managed, global edge | SaaS posture conflict + GDPR sub-processor + outage coupling; not needed at our scale |
| Caddy `caddy-ratelimit` plugin only | Simple edge rate limiting | Community plugin (own README admits "unfinished"); no firewall-level blocking; no log-based IP banning; **wrong tool category** (rate limit ≠ IPS) |
| Do nothing (no host-level IPS) | Zero ops | SOC2 CC6.6 audit gap; SSH brute-force exposure; **disqualified** for B2B SaaS |

## Decision

Chosen: **fail2ban** (Python, GPL-2.0-or-later/OSI) as the canonical paved-road host-level intrusion prevention tool, because (1) **Choose Boring Technology framework rigorously applied** — fail2ban is the textbook boring incumbent for host-level IPS on Linux: 20+ years in production (since 2004), GPL-2.0-or-later-licensed, ships in **every Linux distro by default** (Debian, Ubuntu, Fedora, RHEL, Arch, Alpine), actively maintained with ~13.6k GitHub stars; (2) **2026 sources explicitly recommend fail2ban for our context** — [didi-thesysadmin 2026](https://didi-thesysadmin.com/2026/01/06/fail2ban-vs-crowdsec-which-should-you-use-in-production/) literally states *"with low traffic, mostly brute-force threats, and limited resources (e.g., cheap VPS), fail2ban is the best pick because it's simple, light, and handles basic attacks without fuss"* — exactly our profile (solo-dev pre-launch B2B SaaS on OVH VPS); (3) **No documented fail2ban failure** at our scale that CrowdSec specifically solves — SSH + HTTP brute-force from individual attackers is the dominant threat at our scale, fully covered by fail2ban's standard sshd + Caddy jails; (4) **AI tooling alignment** — Claude/v0/ChatGPT output fail2ban configs by default for SSH/HTTP brute-force questions (20+ years of forum posts/tutorials in training data), AI agents developing the paved road hit fewer hallucinations on stack they already understand (Brethorst 2025); (5) **Zero new package surface** — fail2ban ships in every Linux distro, no new repository / installer / package management to add; (6) **Zero McKinley innovation token spent** — strict boring choice; (7) **CrowdSec eliminated** — modern token spend whose key differentiator (community-curated threat intel) primarily benefits public-facing services at scale, not a pre-launch B2B SaaS startup; documented as **supersede target post-PMF** when public-facing exposure justifies the feature; (8) **ModSecurity eliminated** by complexity + false-positive rate + wrong scope; **Cloudflare WAF eliminated** by SaaS posture; **Caddy plugin eliminated** by community-plugin status + wrong tool category; **do-nothing eliminated** by SOC2 audit gap; (9) **trade-offs accepted**: no crowdsourced intel (mitigatable by standard jails + Caddy edge rate-limit at app layer per [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md)).

## Consequences

- All paved-road projects deploy **fail2ban** (current stable v1.x line) as the canonical host-level IPS, installed via OS package manager (`apt install fail2ban` / `dnf install fail2ban` / etc. — already in distro repos).
- **Default jails enabled** (paved-road baseline):
 - `[sshd]` — SSH brute-force protection (always)
 - `[caddy-auth]` — custom filter for Caddy 401/403 patterns (login attempts, admin endpoints)
 - `[caddy-scan]` — custom filter for HTTP scan patterns (`/wp-admin`, `/.env`, `/.git`, etc.)
 - `[postgres-bf]` — Postgres brute-force protection (if Postgres exposed beyond Docker network — usually not, but ship the jail)
- **Default ban policies** (paved-road baseline):
 - SSH: 3 failures in 10 min → 1 hour ban (escalating to permanent at 10+ violations)
 - Caddy auth: 5 failures in 10 min → 1 hour ban
 - Caddy scan: 1 hit on known-bad path → 24 hour ban
- **Configuration in code**: `/etc/fail2ban/jail.d/paved-road.conf` versioned in git per project, deployed via Ansible ([AgDR-0102](AgDR-0102-ansible-as-configuration-management.md))
- **Allowlist**: operator office IPs, partner IPs, monitoring probes added to `ignoreip` in `jail.local`
- **Caddy log integration**: Caddy configured with JSON access logs, fail2ban filter parses JSON via `failregex` matching status + path patterns
- **Monitoring**: `fail2ban-client status <jail>` exposed via Prometheus textfile collector or `node_exporter` custom collector. Grafana panels: bans per jail, top blocked IPs, ban duration distribution. Alerts on (a) sudden ban rate spike (potential attack in progress), (b) zero bans over 24h on `[sshd]` jail (likely fail2ban down — sanity check). Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
- **False-positive workflow**: when a real user is mistakenly banned, operator runs `fail2ban-client unban <IP>` and adds to `ignoreip` if recurring.
- **Re-evaluation triggers** for moving to CrowdSec:
 - Paved-road projects reach **post-PMF public-facing scale** where crowdsourced intel adds material value (1000+ daily unique attackers detected)
 - fail2ban maintenance stalls (no release in >18 months)
 - A specific attack pattern emerges that fail2ban's regex-based filtering can't address efficiently
- **Migration path** if superseded: fail2ban → CrowdSec = parse same logs but with CrowdSec scenarios + Caddy bouncer plugin. Bounded migration, days.

## Baseline & Deviations

**Baseline:** [fail2ban wiki + manual](https://github.com/fail2ban/fail2ban/wiki) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515100236/https://github.com/fail2ban/fail2ban/wiki
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Jails enabled | fail2ban ships `[sshd]` and a wide set of optional jails (apache, nginx, postfix, dovecot, etc.); none active by default in `jail.conf` | `[sshd]`, `[caddy-auth]`, `[caddy-scan]`, `[postgres-bf]` enabled in `jail.d/paved-road.conf` | Paved-road services are Caddy + Postgres (not Apache/nginx); we ship custom jails for our actual log sources |
| Ban policy | fail2ban defaults: `findtime=10m`, `maxretry=5`, `bantime=10m` | SSH: 3 failures / 10 min → 1h ban (escalating to permanent at 10+ violations); Caddy auth: 5 / 10 min → 1h; scan: 1 hit → 24h | Stricter than upstream default for SSH (the highest-value brute-force target); permanent escalation is a paved-road extension |
| Config location | fail2ban docs recommend editing `/etc/fail2ban/jail.local` directly | Versioned in git as `/etc/fail2ban/jail.d/paved-road.conf`, deployed via Ansible | Configuration-as-code requirement; vendor allows either pattern |
| Caddy integration | fail2ban does NOT ship a Caddy filter out of the box | Custom JSON-aware Caddy filter (community recipe issue #2693) | Caddy is the paved-road edge ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)); vendor leaves the filter to operator |
| Monitoring | fail2ban exposes status via `fail2ban-client status` only | Prometheus textfile collector exposing per-jail ban counts + Grafana panels + alerts | SOC2 CC6.6 evidence + sanity-check alert on zero-ban (likely fail2ban down); vendor leaves observability to operator |
| Allowlist | fail2ban default `ignoreip = 127.0.0.1/8 ::1` | Extend with operator office IPs, partner IPs, monitoring probes | Prevents legitimate ops from being self-banned; vendor leaves this to operator |

## Artifacts

- This AgDR
- fail2ban official site: <https://www.fail2ban.org>
- fail2ban GitHub (GPL-2.0-or-later, ~13.6k stars): <https://github.com/fail2ban/fail2ban>
- fail2ban documentation: <https://github.com/fail2ban/fail2ban/wiki>
- didi-thesysadmin 2026 — fail2ban vs CrowdSec for production: <https://didi-thesysadmin.com/2026/01/06/fail2ban-vs-crowdsec-which-should-you-use-in-production/>
- onidel 2025 — fail2ban vs CrowdSec on VPS: <https://onidel.com/blog/fail2ban-vs-crowdsec-vps-2025>
- DoHost 2026 — Agentic shift comparison: <https://dohost.us/index.php/2026/03/05/the-agentic-shift-comparing-fail2ban-with-crowdsec-and-wazuh-in-2026/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- CrowdSec (eliminated alternative — supersede target post-PMF): <https://www.crowdsec.net>
- Caddy fail2ban filter community recipe: <https://github.com/fail2ban/fail2ban/issues/2693>
- Related decisions: [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy log source), [AgDR-0102](AgDR-0102-ansible-as-configuration-management.md) (Ansible deploys fail2ban config), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting on fail2ban metrics), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) (app-layer rate limiting — companion layer 3), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework)
- OLS reference: OLS — OLS does not yet have host-level IPS deployed. Paved road introduces fail2ban as canonical first-line defense; OLS adoption optional and out of scope.
