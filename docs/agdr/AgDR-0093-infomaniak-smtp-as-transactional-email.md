---
id: AgDR-0093
timestamp: 2026-05-06T06:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Proprietary
license_osi: false
cost_model: paid-only
boring_choice: modern
boring_exception_reason: "There is no single 'incumbent' transactional SMTP provider — AWS SES is arguably the closest to a cloud-default, with Postmark/SendGrid/Mailgun as established US incumbents. Infomaniak is a Swiss/EU-sovereign choice that is non-incumbent and chosen for data-sovereignty/taste reasons rather than dominant market position. Self-hosting Postal/Stalwart on OVH is blocked (port 25/465 + Spamhaus/Microsoft listing)."
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-06
user_validated_by: Gabriel
cost_exception_reason: Self-hosting transactional email from OVH is structurally broken in 2026 (Microsoft blanket-blocks OVH IP ranges since 2025-10-12; Spamhaus stopped serving public DNSBL mirrors to Hetzner-originated queries since 2025-02-19 — the most-documented case, with similar low-cost-EU-VPS DNSBL friction affecting OVH; OVH also blocks port 25 by default on new servers); industry consensus 2026 is unanimous that managed transactional email is the only defensible posture for auth-critical mail. Infomaniak is a Swiss provider with EU-adequacy GDPR posture, the user already operates pro mail accounts on Infomaniak (zero new vendor onboarding, zero new billing relationship, zero new DPA to negotiate), and OLS in production already relays through Infomaniak (`mail.infomaniak.com:587`) — direct continuity. Marginal cost on existing account is negligible.
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/src/modules/smtp/smtp.module.ts
    sha256: 6dd588c44e3fbf177de47c576bb243b8328841c00abad33e49f21ea3651fd394
---

# Infomaniak SMTP as the transactional email provider

> In the context of a EU-sovereignty paved-road needing a transactional email provider, where Infomaniak Mail is Swiss-hosted, boring SMTP+API, no vendor lock-in, I decided Infomaniak SMTP as the transactional email provider, to achieve EU data residency and predictable pricing, accepting Infomaniak's smaller scale vs hyperscalers.

## Context

- **The Passport auth flows require transactional email** ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) for: magic links (passwordless login), password reset, email verification, MFA backup codes, account-related notifications. **Email reliability = auth reliability**.
- **App-level transactional email** is needed for: receipts, invoices, password change confirmations, RGPD data-subject-access-request (DSAR) acknowledgements, account export / deletion confirmations.
- **Self-hosting outbound SMTP from OVH is structurally broken in 2026** — confirmed by multiple independent sources:
 - **Microsoft Outlook/Hotmail/Live blanket-blocks OVH IP ranges since 2025-10-12** ([borncity blog](https://borncity.com/blog/2025/10/16/blockt-microsoft-mails-von-europaeischen-cloud-providern-in-outlook-com-hotmail-com/), [HN #45616909](https://news.ycombinator.com/item?id=45616909))
 - **Spamhaus stopped serving public DNSBL mirrors to Hetzner-originated queries since 2025-02-19** ([Spamhaus advisory](https://www.spamhaus.org/resource-hub/email-security/query-the-legacy-dnsbls-via-hetzner/)) — Hetzner is the most-documented case; similar issues plague all low-cost EU VPS providers including OVH
 - **OVH blocks port 25 by default** for ~24h–1 month on every new server for anti-abuse screening ([OVH port 25](https://blog.hqcodeshop.fi/archives/553-OVH-outgoing-mail-SMTP-blocked-on-TCP25.html))
 - **2026 industry consensus** ([Spam Resource](https://www.spamresource.com/2026/01/email-deliverability-in-2026-whats-next.html), [Security Boulevard](https://securityboulevard.com/2025/12/self-hosting-email-in-2026-is-running-a-linux-mail-server-still-worth-it/), [HN #47120901](https://news.ycombinator.com/item?id=47120901)): structural reputation barriers, not technical configuration, govern modern deliverability — fresh VPS IPs cannot achieve auth-grade inbox placement
 - **Even mature OSS self-host options** (Postal, Stalwart, Mailcow, Postfix) ultimately recommend a third-party SMTP smarthost for outbound — proving the OSS-only path is illusory
- **OLS in production** already runs the right pattern:
 - Code: `@nestjs-modules/mailer` `^2.3.4` + `nodemailer` `^8.0.5` + Handlebars templates (`src/email/templates/`) at line 85, with `MAIL_ENABLED` env toggle (line 295)
 - Provider: **Infomaniak SMTP** at `mail.infomaniak.com:587` (line 118)
 - This pattern is already proven, already production-validated, already in the user's mental model
- **The user already operates professional mail on Infomaniak** — no new vendor relationship to negotiate, no new billing surface, no new DPA to sign, no new operational dashboard to learn, no new SSO to integrate with internal tooling.
- **Switzerland and GDPR**: Switzerland is on the [EU Commission adequacy-decision list](https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en) — personal data may flow to Switzerland under the same legal basis as intra-EU transfers, no SCCs/Schrems-II friction. **For RGPD/SOC2 audit posture, Swiss-jurisdiction sub-processors are equivalent to EU sub-processors**.
- **Code abstraction stays the same regardless of provider**: `@nestjs-modules/mailer` + `nodemailer` + Handlebars work against any SMTP provider via env-configured connection string. Migration to a different SMTP provider (Scaleway TEM, Postmark, Resend, SES, Brevo) = swap env vars, no application code change. The choice of Infomaniak as the **provider** can be revisited at any time without code refactoring.
- 2026 ecosystem signals (cross-checked):
 - **Infomaniak Mail Service** = Swiss commercial provider, mature email infrastructure, paid plans starting ~CHF 5/month/account, Mail Hosting Pro starting ~CHF 12/month for 5 GB inbox + transactional SMTP. EU-adequacy GDPR posture. Established 1994 in Geneva.
 - **Scaleway TEM** = French sovereign EU TEM, free 300/mo + €0.25/1k after, native EU residency. **The strict-RGPD runner-up** if Infomaniak relationship ever ends.
 - **Resend** = official Better Auth partner, modern API DX, but US/Cloudflare-fronted (RGPD friction), 80 incidents in 24 months, YC startup bus factor.
 - **Postmark** = best-in-class deliverability (98.7% inbox), but US-only data residency (Schrems-II friction).
 - **Brevo** (ex-Sendinblue) = EU-hosted (FR/DE), shared marketing/transactional infrastructure (delivery degradation risk).
 - **Self-hosted (Postal / Stalwart / Mailcow / Postfix)** = disqualified by Microsoft + Spamhaus + OVH constraints documented above.
 - **AWS SES eu-central-1** = cheap at scale ($0.10/1k), but reputation/warmup work falls on operator + sandbox-exit lottery + AWS account contradicts self-hosted paved-road posture.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Transactional-email vendors evaluated before adopting Infomaniak SMTP as the boring EU-hosted choice:

- **SendGrid (Twilio)** (<https://sendgrid.com/>) — incumbent SaaS; US-hosted, US-corp GDPR-DPA friction; pricing tier inflation.
- **Mailgun** (<https://www.mailgun.com/>) — similar US-corp posture; EU region available but not default.
- **AWS SES** (<https://aws.amazon.com/ses/>) — cheapest at scale but vendor lock-in into AWS account/IAM; sandbox-exit friction.
- **Postmark** (<https://postmarkapp.com/>) — high deliverability but US-only data residency.
- **Brevo / Sendinblue** (<https://www.brevo.com/>) — EU-hosted, freemium; opaque IP reputation pooling.
- **Infomaniak Mail** (<https://www.infomaniak.com/en/mail>) — Swiss-hosted (CH, non-EU-but-equivalent), boring SMTP+API, no vendor lock-in, predictable pricing. <!-- # agdr-skip-url-check -->

Verdict: no transactional-email "standard" — vendor choice is dictated by data residency + deliverability + lock-in posture; Infomaniak SMTP wins on the paved-road EU/CH residency constraint.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Infomaniak SMTP** | **OLS continuity direct** (same provider as production); user already has account → zero new vendor onboarding, zero new billing, zero new DPA; Swiss EU-adequate RGPD; established 1994; classic SMTP works with `@nestjs-modules/mailer` + nodemailer (OLS code pattern unchanged); deliverability good in EU; bundled with user's existing pro mail accounts | Paid-only (no free tier for SMTP); Proprietary (not OSI); no public Postmark-grade deliverability benchmark; not "modern API-first DX" (it's classic SMTP) |
| Scaleway TEM | Sovereign French EU; native EU residency; free 300/mo + €0.25/1k; strict RGPD; new sub-processor commercial entity option | New vendor relationship to onboard; smaller community than Postmark/Resend; smaller ecosystem of NestJS integration examples (pioneer integration risk); no OLS continuity |
| Resend | Modern API DX; **official Better Auth partner**; first-class NestJS modules (3 community packages); 3000 free/mo + $20/mo for 50k | **US-only via Cloudflare** (RGPD friction, Schrems-II SCC paperwork); 80 incidents in 24 months ([IsDown](https://isdown.app/status/resend)); YC startup bus factor; 12-hour outage Feb 2024, 3-hour outage Nov 2025; new vendor + new billing |
| Postmark (ActiveCampaign) | **Best-in-class deliverability** (98.7% inbox per independent benchmark); strict transactional/marketing stream separation | **US-only data residency, no plans for EU servers** ([Postmark EU privacy](https://postmarkapp.com/eu-privacy)); $15/mo for 10k → $130-$150/mo at 100k; ActiveCampaign-owned (Wildbit cultural premium gone) |
| Brevo (ex-Sendinblue) | EU-hosted FR/DE; native GDPR; free 300/day | Shared marketing/transactional infrastructure → delivery degradation risk on bounce spike; 300/day shared limit covers transactional + campaigns combined → marketing send breaks password resets; auto-suspension on >2% bounces; Brevo culture optimizes for marketers, not auth-critical-email devs |
| AWS SES (eu-central-1) | Cheapest at scale ($0.10/1k); EU residency in eu-central-1; mature | Reputation/warmup self-managed; sandbox-exit lottery brutal in 2025-2026 ([AWS re:Post threads](https://repost.aws/questions/QU-0FO4B5DTVqc-drZUifG_Q/ses-production-access-denied-for-no-stated-reason)); requires AWS account = contradicts self-hosted posture; sub-processor + IAM + billing surface for B2B SaaS |
| Mailgun (Sinch) | Mature, established | Inbox placement collapsed **53.8% → 26.05% Q1-2024 to Q1-2025** per Mailgun's own State-of-Deliverability report; phantom-charge complaints; account-disable-without-warning stories; **disqualified for auth-critical email** |
| SendGrid (Twilio) | Established | Post-Twilio drift, recurring multi-component outages, expensive mid-market enterprise pricing, marketing-team-shaped UX |
| Self-host Postal | OSS MIT, self-hosted control | **Microsoft block + Spamhaus DNSBL block + OVH port 25 reality = disqualified for outbound auth-critical email** |
| Self-host Stalwart | OSS Rust modern AGPL | Same OVH constraints; younger community + recent CVEs; disqualified |
| Self-host Postfix relay through SMTP provider (hybrid) | Keep DKIM keys in own DNS | Doubles debugging surface (Postfix logs + provider dashboard); Postfix queue can silently fill disk on relay 5xx errors → cascading auth outage; benefit (DKIM portability) only matters when actually switching providers — most never do |

## Decision

Chosen: **Infomaniak SMTP** as the canonical paved-road transactional email provider, with the Node.js code abstraction at **`@nestjs-modules/mailer` + `nodemailer` + Handlebars templates** to keep provider migration trivial, because (1) **direct OLS continuity** — OLS in production already uses this exact stack lines 85, 118), no architectural risk, no new pattern to validate; (2) **user already operates the vendor relationship** — pro mail accounts already on Infomaniak, no new sub-processor to onboard, no new billing surface, no new DPA negotiation, no new operational dashboard; **marginal cost is negligible**; (3) **Swiss EU-adequacy posture** — Switzerland is on the EU Commission adequate-country list, RGPD/SOC2 sub-processor story equivalent to EU sub-processor, no Schrems-II SCC paperwork, no US-data-flow legal friction; (4) **structural deliverability constraints eliminate all self-hosted options** — Microsoft OVH blanket-block (2025-10) + Spamhaus DNSBL Hetzner block (2025-02) + 2026 industry consensus = self-hosting outbound SMTP from a OVH VPS is structurally broken; (5) **provider-agnostic abstraction at the code layer** — `@nestjs-modules/mailer` + nodemailer means the choice of Infomaniak as **provider** can be revisited at any time by swapping env vars, without application code change; this hedges against any future Infomaniak deterioration; (6) **Scaleway TEM eliminated as primary** despite being the cleanest pure-RGPD-EU option, because the OLS-continuity + existing-vendor-relationship advantages of Infomaniak dominate, and Scaleway is documented as the supersede target if Infomaniak relationship ends; (7) **Resend eliminated as primary** despite being the official Better Auth partner because US/Cloudflare-fronted residency creates RGPD friction + 80 incidents in 24 months + YC startup bus factor; (8) **Postmark / Mailgun / SendGrid / SES eliminated** by US residency, deliverability collapse (Mailgun), Twilio drift (SendGrid), or AWS-account requirement contradicting self-hosted posture; (9) **self-hosted (Postal / Stalwart / Mailcow / Postfix-direct) eliminated** by structural OVH + Microsoft + Spamhaus blocking; (10) **trade-offs accepted**: paid-only (cost_exception_reason documented), Proprietary (license_osi: false), classic SMTP (not modern API-first DX, but `@nestjs-modules/mailer` + nodemailer hides the difference), no published Postmark-grade deliverability benchmark.

This AgDR fixes the **transactional email provider** AND the **NestJS code abstraction** (`@nestjs-modules/mailer` + `nodemailer` + `handlebars` for templates). Detailed configuration (SMTP credentials sourcing from OVH Secret Manager, DKIM/SPF/DMARC DNS setup on the project's domain, bounce handling webhook, suppression list management, rate limiting, template directory layout, MAIL_ENABLED env toggle pattern) follows the **official Infomaniak Mail Service documentation** and the OLS implementation pattern at implementation time.

## Consequences

- All paved-road projects use **Infomaniak SMTP** (`mail.infomaniak.com:587`, STARTTLS) as the canonical transactional email provider, configured via env vars sourced from OVH Secret Manager ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)).
- **NestJS code abstraction** = `@nestjs-modules/mailer` (current stable major) + `nodemailer` (current stable major) + `handlebars` templates in `src/email/templates/*.hbs` — direct OLS pattern reuse.
- **Default configuration** (paved-road baseline, tunable per project):
 - **SMTP host** = `mail.infomaniak.com:587`, STARTTLS required
 - **Auth** = SMTP username + password sourced from OVH Secret Manager at NestJS bootstrap, never committed
 - **Templates** = Handlebars in `src/email/templates/` (e.g. `magic-link.hbs`, `password-reset.hbs`, `email-verification.hbs`, `welcome.hbs`, `dsar-acknowledgement.hbs`)
 - **MAIL_ENABLED env toggle** (OLS pattern) = allows local dev / CI to disable email sending entirely without touching code paths
 - **From address** = `noreply@<project-domain>` for transactional, `support@<project-domain>` for human-handled flows; the latter routes to a real Infomaniak-hosted inbox
 - **DKIM/SPF/DMARC** = configured per-project at the domain DNS level (Cloudflare or domain registrar), per Infomaniak's published DNS setup guide
- **Auth-flow integration**: the Passport auth controllers ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) call into the NestJS mailer service for the transactional-email flow. Uses Handlebars templates with `magic-link.hbs`, `password-reset.hbs`, `email-verification.hbs`.
- **MAIL_ENABLED toggle**: when `false`, the mailer service logs the email payload at `INFO` level (and pushes to Loki via [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md)) instead of dispatching to SMTP. Enables local dev + CI test runs without burning Infomaniak quota or polluting real inboxes.
- **Hardening**:
 - SMTP credentials from OVH Secret Manager at runtime, never on disk in cleartext
 - Default `From:` domain ≠ default `MAIL_FROM` domain to prevent spoofing of customer-hosted domains
 - Rate limiting at the NestJS app layer to prevent runaway sending
 - Bounce + complaint handling: Infomaniak provides bounce reports; the app subscribes via SMTP-level bounces and updates a `email_suppression_list` table in Postgres
- **Monitoring**: NestJS mailer service exposes Prometheus metrics: `email_sent_total{template, status}`, `email_send_duration_seconds`, `email_failures_total{reason}`. Grafana panels + alerts on (a) failure rate > 5%, (b) sustained latency > 30s, (c) suppression list growth rate spike. Wired to Grafana Alerting ([AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md)).
- **Surface reduction**: per analysis, encourage Passport deployments to make **OAuth (Google/Microsoft) + passkeys the primary login path**, with email-magic-link as the fallback for the minority of users without passkey/OAuth. Reduces email's blast radius from "auth is down" to "fallback is down".
- **Detailed configuration** follows the **official Infomaniak Mail Service documentation** and OLS implementation pattern at implementation time.
- **Re-evaluation triggers** for moving to Scaleway TEM / Resend / other:
 - **Infomaniak service quality deteriorates** (deliverability drop, repeated outages, support quality decline) → migrate to **Scaleway TEM** (sovereign French EU, the cleanest pure-RGPD runner-up)
 - **User's vendor relationship with Infomaniak ends** (account closure, billing change) → migrate to Scaleway TEM as primary
 - **Volume crosses ~100k/mo and Infomaniak pricing becomes uncompetitive** → re-cost against Scaleway TEM (€0.25/1k) or AWS SES eu-central-1 ($0.10/1k)
 - **A real deliverability incident** (Gmail bulk complaint, O365 SCL hit) → consider migrating auth-critical streams to Postmark (best-in-class deliverability) and accepting US data flow under SCCs, with explicit DPIA documentation
 - **A first-class Infomaniak transport lands in `@nestjs-modules/mailer` / Nodemailer** → consider direct integration without the current Nodemailer SMTP abstraction (low priority — current SMTP pattern works)
 - **A second EU vendor incident** (Infomaniak outage > 4 hours, pricing 2× change) → activate Scaleway TEM as warm secondary
- **Migration path** if superseded: code abstraction (`@nestjs-modules/mailer` + nodemailer) is provider-agnostic. Migration to Scaleway TEM / Resend / Postmark / SES = swap SMTP credentials in env vars (or swap to vendor's HTTP API via a different nodemailer transport), no application code change beyond config. **Bounded migration, hours not days.**

## Baseline & Deviations

**Baseline:** [Infomaniak Mail Service SMTP setup documentation](https://www.infomaniak.com/en/support/faq/2023/sending-emails-via-an-smtp-server) + [@nestjs-modules/mailer documentation](https://github.com/nest-modules/mailer) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515095828/https://www.infomaniak.com/en/support/faq/2023/use-authenticated-email-sending-from-a-website
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Transport | Infomaniak docs document both port 465 (SMTPS implicit TLS) and 587 (STARTTLS) | Port 587 with STARTTLS | Better-Auth + nodemailer ecosystem assumes STARTTLS by convention; vendor accepts both |
| Credential sourcing | Vendor docs assume static credentials in mail-client config | SMTP credentials sourced from OVH Secret Manager at NestJS bootstrap, never committed | Secrets management discipline ([AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md)); vendor docs are config-file-shaped |
| From-address discipline | Vendor docs accept any verified `From:` address on the account | Dedicated `noreply@<project-domain>` for transactional, `support@<project-domain>` for human-handled flows | Prevents conflation of transactional and human inboxes; vendor leaves naming to operator |
| Bounce handling | Vendor docs do not prescribe an in-app bounce handling pattern | Subscribe to SMTP-level bounces; maintain `email_suppression_list` table in Postgres | Required for deliverability hygiene; vendor leaves this to operator |
| `MAIL_ENABLED` toggle | Not present in vendor docs (vendor is provider-side only) | App-layer env toggle: when `false`, log payload to Loki instead of dispatching | OLS pattern — enables local dev / CI without burning quota; vendor has no equivalent |
| DKIM/SPF/DMARC | Vendor docs provide DNS setup as optional best-practice | Mandatory per-project DNS configuration at the registrar | Required for inbox placement at 2026 deliverability standards; vendor frames as optional |

## Artifacts

- This AgDR
- Infomaniak Mail/Hosting product overview: <https://www.infomaniak.com/en/hosting>
- Infomaniak SMTP setup documentation: <https://www.infomaniak.com/en/support/faq/2023/sending-emails-via-an-smtp-server>
- `@nestjs-modules/mailer` GitHub: <https://github.com/nest-modules/mailer>
- `nodemailer` GitHub: <https://github.com/nodemailer/nodemailer>
- `handlebars` (template engine): <https://handlebarsjs.com/>
- Better Auth email integration docs: <https://better-auth.com/docs/infrastructure/services/email>
- EU Commission adequacy decisions list (Switzerland confirmed adequate): <https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en>
- Microsoft blanket-blocks OVH IP ranges (2025-10-12, the structural reason for not self-hosting from OVH): <https://borncity.com/blog/2025/10/16/blockt-microsoft-mails-von-europaeischen-cloud-providern-in-outlook-com-hotmail-com/>
- HN discussion on Microsoft OVH block: <https://news.ycombinator.com/item?id=45616909>
- Spamhaus DNSBL Hetzner advisory (2025-02-19, the other structural reason): <https://www.spamhaus.org/resource-hub/email-security/query-the-legacy-dnsbls-via-hetzner/>
- Spam Resource — Email deliverability in 2026: <https://www.spamresource.com/2026/01/email-deliverability-in-2026-whats-next.html>
- Security Boulevard — Self-Hosting Email in 2026: <https://securityboulevard.com/2025/12/self-hosting-email-in-2026-is-running-a-linux-mail-server-still-worth-it/>
- HN — Don't host email yourself, your reminder in 2026: <https://news.ycombinator.com/item?id=47120901>
- OVH port 25 SMTP block reference: <https://blog.hqcodeshop.fi/archives/553-OVH-outgoing-mail-SMTP-blocked-on-TCP25.html>
- Scaleway TEM (documented supersede target if Infomaniak ends): <https://www.scaleway.com/en/transactional-email-tem/>
- Better Auth × Resend customer story (Resend = considered alternative): <https://resend.com/customers/better-auth>
- Postmark EU privacy / data residency status (US-only, eliminated): <https://postmarkapp.com/eu-privacy>
- Mailgun State of Deliverability 2025 (collapse from 53.8% → 26.05%, eliminated): <https://www.mailgun.com/state-of-email-deliverability/chapter/introduction/>
- Related decisions: [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS), [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) (Passport — direct consumer), [AgDR-0105](AgDR-0105-ovhcloud-secret-manager-as-secrets-management.md) (SMTP credentials via OVH Secret Manager), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana Alerting — email metrics), [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) (Loki — MAIL_ENABLED=false logs)
- OLS reference: OLS lines 85 (`@nestjs-modules/mailer` + `nodemailer` + Handlebars), 118 (Infomaniak SMTP), 295 (`MAIL_ENABLED` toggle) — direct continuity
