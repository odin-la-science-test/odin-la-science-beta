---
id: AgDR-LOCAL-0020
timestamp: 2026-05-29T00:00:10Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-05-29
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
---

# Internal mail module — walled-garden academic correspondence (in-product Gmail-style) alongside chat + notifications, with per-recipient state and `ols-mail` attachment bucket

> In the context of OLS facing the walled-garden-vs-ecosystem-interop positioning choice for lab correspondence, I decided ship an internal mail module (in-product Gmail-style) for academic privacy-by-default, alongside chat ([LOCAL-0014](AgDR-LOCAL-0014-real-time-communication-stack.md)) + notifications ([LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md)), accepting the parallel correspondence stack.

## Context

- This AgDR's **scope is narrow**: ONLY the OLS-specific positioning decision (ship internal mail vs rely on external email) + the academic-lab privacy implications. **Generic email engineering** (thread/message/recipient/attachment data model, reply-chain pattern, attachment storage) is paved-road material or composes with [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) `ols-mail` bucket.
- OLS positioning ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §1, §technique) commits to **unified-platform** (apprentissage + LIMS + tooling) + **self-hosted sovereignty** (no data egress to vendor cloud). Internal mail is the academic-correspondence axis of the unified platform — alongside chat (realtime informal) and notifications (system events).
- Current OLS implementation ([`apps/api/prisma/schema.prisma:1710-1769`](../../../apps/api/prisma/schema.prisma)):
  - `InternalMailThread` (subject + timestamps + mails)
  - `InternalMail` (senderId + body + `replyToId` reply chain + senderDeletedAt + recipients + attachments)
  - `InternalMailRecipient` (per-recipient `readAt` + `deletedAt` — per-recipient state distinct from external email)
  - `InternalMailAttachment` (filename + size + mimeType — stored in `ols-mail` MinIO bucket per [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md))
- Industry baseline (fetched — Basecamp HEY positioning):
  - **HEY** ([HEY way](https://www.hey.com/the-hey-way/)) — *"HEY isn't an app that sits on top of Gmail, Outlook, iCloud, Yahoo, etc. It's a full email service provider. It's its own platform, and it's all you'll need."* Permission-based inbox: *"No one lands in your Inbox until you've explicitly granted them permission."* Privacy: *"HEY blocks nearly all attempts to track your email behavior."* *"Pay with money, not privacy."*
  - OLS internal mail is the **academic-lab equivalent** of HEY's walled-garden — but scoped to *within-OLS* correspondence (not a full email-service-provider for external mail). Lab members email each other through OLS; no SMTP exposure; no tracker pixels; no data egress.
- Three positioning axes interact in OLS messaging:
  - **Chat** (`messaging` module per [LOCAL-0014](AgDR-LOCAL-0014-real-time-communication-stack.md)) — realtime informal, ephemeral-feeling, thread-of-presence.
  - **Notifications** (`notification` module per [LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md)) — system events, action-required signals.
  - **Internal mail** (this AgDR) — formal asynchronous correspondence (long-form, durable, audit-trail, with attachments).
- The paved road has no AgDR on internal-mail positioning — non-generalisable. Confirmed gap.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Ship internal mail module (in-product Gmail-style) with InternalMailThread + InternalMail + per-recipient state (readAt/deletedAt) + attachments via `ols-mail` bucket — walled-garden academic positioning (chosen — current implementation, formalised)** | Walled-garden academic privacy: lab correspondence stays inside OLS (no SMTP exposure, no tracker pixels, no data egress to Google/Microsoft); aligns sovereignty positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique); per-recipient state captures the formal-correspondence semantics chat can't (read receipts per recipient, archive per recipient); composes with [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) (`ols-mail` bucket already provisioned); distinguishes correspondence (mail) from realtime (chat per [LOCAL-0014](AgDR-LOCAL-0014-real-time-communication-stack.md)) — both UX modes covered without conflating | Maintenance cost (mail UI + threading + recipient state); duplicates external email if users also email each other via Gmail; doesn't replace external email entirely (users will still use external for cross-institution correspondence) |
| B — No internal mail (rely on external email + chat only) | Simplest; users already have email | Loses walled-garden privacy positioning; lab correspondence leaks to external providers (Gmail, Outlook, Yahoo) including academic-sensitive content; loses the unified-platform pitch |
| C — Full SMTP email-service-provider (like HEY) | Maximum capability | Massive scope (SMTP infrastructure, deliverability, spam filtering, DMARC, ...); academic labs don't need to *be* an email provider; out of scope for OLS focus |
| D — Mail as a special "chat conversation type" (collapse mail into chat module) | Schema reuse | Conflates correspondence semantics (formal, durable, per-recipient state) with chat (realtime, ephemeral-feeling); loses the UX clarity; chat presence model doesn't fit asynchronous mail |
| E — External email integration (forward to user's external email + display reply chain inline) | Ecosystem-interop | Reverses the walled-garden positioning; SMTP outbound = the data exits OLS the moment a mail is sent; sovereignty broken |

## Decision

Chosen: **Option A — ship internal mail module (in-product Gmail-style) with walled-garden academic positioning**, because:

1. **Walled-garden academic privacy**: lab correspondence often contains sensitive research-in-progress, biosample identifiers, patient data references, draft results. Routing through external providers (Gmail / Outlook) exposes this to vendor scanning + tracker pixels. OLS internal mail keeps it inside the self-hosted OLS instance — direct sovereignty alignment ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique). HEY-style positioning, OLS-scoped.

2. **Formal-correspondence semantics distinct from chat**: `InternalMailRecipient.readAt` + `deletedAt` per-recipient capture the durable read-receipt + archive-per-recipient that chat doesn't (chat = ephemeral-feeling, shared-state-of-conversation; mail = asynchronous, per-recipient state). Both UX modes are needed (Option D rejected — collapse loses this distinction).

3. **Composes with [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) storage layout**: `ols-mail` bucket is already provisioned with indefinite retention + versioning (correspondence audit). [`InternalMailAttachment`](../../../apps/api/prisma/schema.prisma) stores file metadata; the binary lives in `ols-mail` via [`FileStorageSPI`](../../../apps/api/src/modules/file-storage). One coherent storage strategy.

4. **Avoids the HEY trap** (Option C rejected): HEY's full email-service-provider includes SMTP outbound + spam filtering + deliverability + DMARC + IMAP. OLS doesn't need to be an email provider — only an internal-correspondence platform within the OLS tenant. The walled-garden positioning is scoped: *within-OLS* mail, not *replaces-your-real-email*.

5. **Override mechanism**: paved-road has no decision on internal-mail positioning (non-generalisable). This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The academic-lab walled-garden correspondence is OLS-positioning-specific.

6. **Boring choice (0 McKinley innovation tokens)**: in-product mail is a textbook unified-platform pattern (Basecamp Hey, Microsoft 365 Outlook-inside-Teams, Slack-with-channels). OLS adopts the convention for the academic-lab context.

7. **`meta-policy` synthesis kind**: this AgDR is an internal product-positioning policy (ship internal mail vs not). No transverse standard prescribes this. R44 user-validation gate fires accordingly.

## Consequences

### Canonical config

[`apps/api/prisma/schema.prisma:1710-1769`](../../../apps/api/prisma/schema.prisma) (verification_config) — 4 models implementing the walled-garden mail:
- `InternalMailThread` — subject + threading.
- `InternalMail` — sender + body + reply chain + senderDeletedAt + recipients + attachments.
- `InternalMailRecipient` — per-recipient `readAt` + `deletedAt` (the load-bearing walled-garden semantic).
- `InternalMailAttachment` — file metadata; binary in `ols-mail` bucket per [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md).

### Mail vs Chat vs Notifications boundary

| Surface | Use case | Module | Key AgDR |
|---|---|---|---|
| **Notifications** | System events, action signals (you've been added to org, your validation was approved) | `notification` | [LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md) |
| **Chat** | Realtime informal conversation (quick question, presence-of-conversation) | `messaging` | [LOCAL-0014](AgDR-LOCAL-0014-real-time-communication-stack.md) |
| **Internal mail** | Formal asynchronous correspondence (draft results review, supervisor sign-off requests, structured updates) | `mail` (this AgDR) | LOCAL-0020 |

Editorial rule: when in doubt, prefer chat for short / realtime, mail for long-form / formal / audit-trail-required. Notifications are system-generated only (not user-composed).

### Walled-garden behavioural rules

- **No SMTP outbound**: OLS does NOT send email to external addresses from internal mail. Mail stays inside the OLS tenant.
- **No tracker pixels**: outgoing mails strip any HTML img/pixel patterns (rendered server-side).
- **Per-recipient state**: `readAt` + `deletedAt` are per `InternalMailRecipient` row — different recipients can independently read / archive without affecting each other or the sender's `senderDeletedAt`.
- **Audit trail**: SIGNED states survive recipient `deletedAt` (soft-delete only) for the indefinite retention policy (composes with [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md)).

### Generic SaaS bits (NOT in this AgDR)

- Thread/message/recipient/attachment data-model patterns (generic email schema).
- Reply-chain via `replyToId` (generic email pattern).
- Attachment storage (covered by [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) `ols-mail` bucket).
- Threading UI patterns (paved-road sweep candidate if cross-OLS standardisation is needed).

### Trip-wires (OLS-specific only)

- **(a) External email integration request**: when a user demands cross-institution email (e.g. "I want to email a researcher at another university from inside OLS"), evaluate adding controlled SMTP outbound — but maintain inbound restriction (no external-to-OLS email arrivals, to preserve walled-garden inbox). Resist if the use case is rare; users can already email from their existing accounts.
- **(b) GDPR cascading delete**: when a user is GDPR-deleted, their `InternalMail.senderId` + `InternalMailRecipient.recipientId` rows must cascade ([AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) `UserDataSPI`). Test the cascade across the 4 models.
- **(c) Attachment virus scanning**: today no AV scan on attachments. For pharma / regulated labs, add ClamAV / VirusTotal scan on upload. Activate when regulated customers onboard.
- **(d) Encryption at rest of attachment binaries**: covered by [LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) `ols-mail` bucket policies. Trip-wire if per-thread end-to-end encryption is requested (E2EE mail like ProtonMail — major scope).
- **(e) Per-org mail quota**: today no quota. If storage costs grow, add per-org `mail-storage-MB` quota gated on [LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) tier.
- **(f) Mail-as-task / mail-as-validation routing**: if mail body should trigger workflow ("approve this notebook entry"), add `relatedEntityType + relatedEntityId` opaque ref ([LOCAL-0008](AgDR-LOCAL-0008-cross-module-user-metadata-layer.md) pattern) on `InternalMail` to link mail to source entity. Already partial via `relatedEntityType` patterns elsewhere — extend if mail-driven workflow grows.
- **(g) Search across mail body**: today no full-text mail search. When users complain about finding old correspondence, add PG full-text on `InternalMail.body` (paved-road covers Postgres FT).
- **(h) Mail-driven notification deduplication**: if a system event also generates a mail (e.g. supervisor receives both a notification and a mail for "your student's notebook signed"), dedupe at notification-routing layer. Trip-wire if telemetry shows noise.

## Baseline & Deviations

**Baseline:** [Basecamp HEY — The HEY way (walled-garden email positioning)](https://www.hey.com/the-hey-way/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://www.hey.com/the-hey-way/
**SourceTier:** vendor-blog
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Scope | HEY: full email service provider with SMTP / IMAP / DMARC | OLS: walled-garden *internal-only* mail (no SMTP, no external in/out) | OLS doesn't replace user's external email; we model *within-OLS* correspondence only. Scope choice avoids the email-infrastructure burden |
| Tracker blocking | HEY: actively blocks tracker pixels | OLS: tracker pixels can't reach lab data because no SMTP outbound (defence by absence) | OLS doesn't need active blocking — internal mail never traverses external networks where trackers would phone home |
| Permission-based inbox | HEY: "no one lands in your Inbox without explicit permission" | OLS: any OLS-tenant user can email any other OLS-tenant user | OLS is single-tenant per deployment + per-org membership ([LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md)) gates membership. Permission is implicit via OLS membership. Trip-wire if per-user block lists are needed |
| Threading semantics | HEY: free-form thread merging + renaming | OLS: standard reply-chain via `replyToId` | Sufficient for academic lab correspondence; merge/rename are HEY UI sophistication unjustified at OLS scale |
| Monetisation | HEY: $99/year flat fee | OLS: bundled in the per-seat tier ([LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)) | OLS internal mail is a module within the LIMS+apprentissage bundle, not a standalone product |

## Artifacts

- This AgDR
- [Basecamp HEY — The HEY way](https://www.hey.com/the-hey-way/) — vendor-blog SourceTier — primary baseline for walled-garden email positioning
- [Slack — Synchronous vs. asynchronous work](https://slack.com/blog/collaboration/synchronous-vs-asynchronous) — vendor-blog SourceTier — modes-of-correspondence taxonomy (sync vs async)
- [Mattermost — open-source team messaging](https://mattermost.com/) — vendor-docs SourceTier — open-source peer reference
- Code surface this AgDR governs:
  - [`apps/api/prisma/schema.prisma:1710-1769`](../../../apps/api/prisma/schema.prisma) — canonical config (verification_config); 4 mail models
  - [`apps/api/src/modules/mail/`](../../../apps/api/src/modules/mail) — backend service
  - [`apps/web/src/features/mail/`](../../../apps/web/src/features/mail) — frontend module
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0136](../AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) — audit trail for mail correspondence retention
  - [AgDR-0133](../AgDR-0133-privacy-gdpr-data-lifecycle-umbrella.md) — GDPR cascade for mail (trip-wire b)
  - [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) — mail bundled in per-seat tier
  - [AgDR-LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md) — notifications (distinct from mail per editorial rule)
  - [AgDR-LOCAL-0014](AgDR-LOCAL-0014-real-time-communication-stack.md) — chat (distinct from mail per editorial rule)
  - [AgDR-LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) — `ols-mail` attachment bucket