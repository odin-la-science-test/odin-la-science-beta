---
id: AgDR-0098
timestamp: 2026-05-12T18:30:00Z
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
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/sms-as-default-communication-channel-rejected.md
---

# SMS as default communication channel — REJECTED

> In the context of a B2B SaaS paved-road evaluating user-communication channels where SMS would cost ~€0.05/msg and add Twilio/Brevo SaaS dependency, I decided to REJECT SMS as a default channel, to achieve free email-first communication and reduced vendor lock-in, accepting SMS unavailable for time-critical alerts.

## Context

- B2B SaaS projects routinely default to SMS for: (a) MFA second-factor, (b) urgent ops/oncall paging, (c) transactional notifications (order updates, appointment reminders), (d) marketing — without weighing the actual cost/compliance trade-offs.
- The paved road already has stronger primitives for each: email (AgDR-0093), in-app real-time (AgDR-0096), TOTP via `otplib` (already in OLS stack), WebAuthn/passkeys (browser-native), browser/mobile push (out of scope of this AgDR but available).
- Critically, **OWASP ASVS V2.7.1** (mandatory per AgDR-0131) reads verbatim: *"Verify that clear text out of band (NIST 'restricted') authenticators, such as SMS or PSTN, are not offered by default, and stronger alternatives such as push notifications are offered first."* This applies at L1, L2, AND L3 — there is no ASVS tier at which SMS-default MFA is conformant.
- **NIST SP 800-63B-4** introduced the "restricted authenticator" category specifically to flag SMS/PSTN OTP; this requires a written migration plan + active risk mitigation forever after adoption.
- **EU regulation**: GDPR Art. 7(3) + ePrivacy require timestamped opt-in proof and per-message STOP keyword honoring for SMS marketing; **US regulation**: A2P 10DLC carrier registration regime (since 2023) imposes monthly fees + brand/campaign approval lag for any 10+ SMS/day to US numbers.
- **Cost**: Twilio EU SMS ~$0.08/msg (May 2026), no self-host alternative — clash with AgDR-0003 free-self-host bias.
- **Adopter signal at our tier**: public engineering blogs / docs of Linear, Notion, Vercel, Supabase, Cal.com, PlanetScale show no SMS to end users (MFA via TOTP/passkey, alerting via Grafana OnCall / PagerDuty / email).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **REJECT SMS as default with documented trip-wires (chosen)** | Mechanical alignment with ASVS V2.7.1 already adopted (AgDR-0131); NIST/CISA aligned; zero ongoing compliance cost; zero per-message cost; matches every B2B SaaS adopter at our tier; trip-wires preserve narrow legitimate use | Requires a per-project AgDR + cost transfer to the requesting customer when a trip-wire fires |
| Adopt SMS as a first-class channel (Twilio) | Familiarity ("everyone offers SMS MFA") | Violates AgDR-0131 ASVS V2.7.1 baseline; NIST-restricted authenticator with permanent mitigation obligation; ~$0.08/msg EU + A2P 10DLC US fees; GDPR + ePrivacy + TCPA compliance burden; weaker security than TOTP/passkey; phishing-non-resistant per CISA; SIM-swap attack surface |
| Adopt SMS for narrow use cases only (e.g., MFA fallback) | Limited scope | Still tripts ASVS V2.7.1 (SMS-as-default forbidden even at L1); slippery slope to broader adoption; no clear boundary between "narrow" and "default"; better expressed as a per-project AgDR when a real trigger fires |
| Stay silent (no AgDR) | Zero docs effort | Future project will spin up Twilio ad-hoc unaware of conflict with AgDR-0131 — the gap surfaced by Phase I.D OLS audit is precisely this kind of implicit-policy hole |

## Decision

Chosen: **REJECT SMS / PSTN as a default communication channel** for paved-road projects (MFA, notifications, marketing, alerting), with documented trip-wires under §"Trip-wires for narrow adoption" below, **because** (1) **adopting SMS-default would mechanically violate AgDR-0131** — OWASP ASVS V2.7.1 forbids SMS-default at L1/L2/L3 (verbatim text); we are already committed to L2 conformance and the conflict would have to be resolved by either superseding AgDR-0131 (unacceptable: ASVS is the industry baseline at our tier) or carving an exception (anti-pattern); (2) **NIST SP 800-63B-4 classifies SMS as a "restricted authenticator"** — adoption requires a permanent migration plan and active risk mitigation obligation that the paved road would have to enforce forever; (3) **CISA phishing-resistant MFA guidance** explicitly excludes SMS — and the paved-road target tier is enterprise-conscious customers who increasingly require phishing-resistant MFA in vendor due diligence; (4) **the paved road already has stronger primitives** for every legitimate SMS use case: email (AgDR-0093) for async, Socket.io + SSE (AgDR-0096) for in-app real-time, TOTP via `otplib` for MFA primary factor, WebAuthn/passkeys for phishing-resistant MFA — adopting SMS adds a redundant channel that is weaker on every dimension that matters; (5) **cost** — Twilio ~$0.08/msg EU + A2P 10DLC fees clash with AgDR-0003 free-self-host model with no business value offset; (6) **adopter consensus** — Linear, Notion, Vercel, Supabase, Cal.com, PlanetScale (all our tier) do not send SMS to end users (verified public docs/engineering posts); (7) **regulatory burden** — GDPR Art. 7(3) + ePrivacy Art. 13 (EU) + A2P 10DLC + TCPA (US) impose ongoing legal/operational overhead that buys no compensating value over our existing channels. 0 McKinley innovation tokens spent on a channel we have explicitly decided not to adopt.

### Trip-wires for narrow adoption

A future paved-road project MAY adopt SMS only if **all** of the following conditions are met, captured in a per-project AgDR:

1. **Enterprise contract explicitly requires SMS** (e.g., regulated industry compliance call alerting, contractual customer mandate)
2. **Customer pays for the SMS provider directly** (own Twilio account, own A2P 10DLC registration) — paved-road project does not absorb the per-message cost
3. **Use case is transactional, NOT MFA-default** (alerting, urgent ops, ephemeral OTP secondary factor — but MFA primary factor remains TOTP/passkey)
4. **Opt-in proof is captured in the data model** — timestamped, source-attributed, revocable per GDPR Art. 7(3) + ePrivacy Art. 13, with per-message STOP keyword honoring
5. **SMS integration is isolated behind an adapter port** (Hexagonal pattern) so the channel can be disabled per-tenant without touching business logic
6. **Ops paging is routed through a vendor-managed escalation layer** (Grafana OnCall, PagerDuty, OpsGenie — covered by AgDR-0124 trip-wire), NEVER direct from app code to Twilio
7. **A sunset plan is committed** in the adoption AgDR per NIST SP 800-63B-4 § 3.2.9 (e.g., "remove SMS MFA fallback when X% of users have a passkey")

## Consequences

- All paved-road projects ship MFA via **TOTP** (`otplib`, already in OLS stack) and optionally **WebAuthn / passkeys** — never SMS-default.
- Critical ops alerting routes through Grafana OnCall (per AgDR-0124 trip-wire) or email + in-app push, never direct SMS.
- User-facing notifications use email (AgDR-0093) + in-app SSE/Socket.io (AgDR-0096); push to mobile/browser deferred to a future AgDR when a real mobile-app surface emerges.
- Renovate (AgDR-0110) MUST NOT auto-suggest `twilio` or any SMS-provider SDK as a paved-road default dependency.
- A project that triggers a trip-wire writes its own AgDR documenting **all 7 conditions** as verified — without that AgDR, SMS adoption is rejected at PR review (AgDR-0155 process).

### Anti-patterns explicitly forbidden

- SMS-default MFA (violates AgDR-0131 ASVS V2.7.1)
- Twilio (or any SMS SDK) added to paved-road `package.json` defaults
- "Just SMS notifications for urgent stuff" without the 7 trip-wire conditions documented
- Marketing SMS without timestamped opt-in proof and STOP keyword automation
- Direct app-to-Twilio integration bypassing a vendor-managed paging layer for ops alerting

## Baseline & Deviations

**Baseline:** [OWASP ASVS V2 Authentication (V2.7.1 verbatim) + NIST SP 800-63B-4 § 3.1.3.3 (restricted authenticator)](https://github.com/OWASP/ASVS/blob/master/4.0/en/0x11-V2-Authentication.md) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260224194557/https://github.com/OWASP/ASVS/blob/master/4.0/en/0x11-V2-Authentication.md
**SourceTier:** community-repo
**Alignment:** Full

**Verified aspects:**
- ASVS V2.7.1 mandate "SMS or PSTN are not offered by default" enforced at L1/L2/L3 (per [OWASP ASVS V2 source file, verified line](https://github.com/OWASP/ASVS/blob/master/4.0/en/0x11-V2-Authentication.md))
- NIST SP 800-63B-4 "restricted authenticator" classification of SMS/PSTN OTP respected (per [NIST PDF § 3.1.3.3](https://pages.nist.gov/800-63-4/sp800-63b.html))
- CISA phishing-resistant MFA guidance excluding SMS respected (per [CISA cybersecurity advisory](https://www.cisa.gov/news-events/cybersecurity-advisories/aa22-074a))

## Artifacts

- [OWASP ASVS V2 Authentication source (V2.7.1 verbatim)](https://github.com/OWASP/ASVS/blob/master/4.0/en/0x11-V2-Authentication.md)
- [NIST SP 800-63B-4 — Digital Identity Guidelines (Authentication)](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [CISA — Implementing Phishing-Resistant MFA](https://www.cisa.gov/news-events/cybersecurity-advisories/aa22-074a)
- [Twilio Programmable Messaging pricing index](https://www.twilio.com/en-us/pricing/messaging)
- [Twilio A2P 10DLC US registration overview](https://www.twilio.com/docs/messaging/compliance/a2p-10dlc)
- [GDPR Art. 7(3) — Conditions for consent](https://gdpr-info.eu/art-7-gdpr/)
- [ePrivacy Directive Art. 13 — Unsolicited communications](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32002L0058)
- Sister AgDR: [AgDR-0131 OWASP ASVS L2 application security baseline](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) — the AgDR this REJECT mechanically aligns with
- Sister AgDR (primary async channel): [AgDR-0093 Infomaniak SMTP](AgDR-0093-infomaniak-smtp-as-transactional-email.md)
- Sister AgDR (in-app real-time): [AgDR-0096 Socket.io + SSE](AgDR-0096-socketio-sse-as-realtime-stack.md)
- Sister AgDR (cost model rationale): [AgDR-0003 license + cost + web-sources conformance extension](AgDR-0003-license-cost-sources-conformance-extension.md)
- Sister AgDR (ops paging trip-wire): [AgDR-0124 Grafana as dashboards and alerting](AgDR-0124-grafana-as-dashboards-and-alerting.md)
- Sister AgDR (PR review enforcement): [AgDR-0155 pull request review process](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md)
- OLS reference: "Auth, Payments, Email, Notifications" section — OLS uses no SMS (confirms tier-consistent posture)
