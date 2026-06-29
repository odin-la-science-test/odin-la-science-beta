---
id: AgDR-0205
timestamp: 2026-05-29T03:00:00Z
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
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/chat-data-model-conversation-member-message-reaction-edit-mention.md
---

# Chat data model — `Conversation` + `Member` + `Message` + (separate) `Reaction` + `Edit` history + `Mention` + soft-delete (Slack / Matrix / Discord convergence)

> In the context of multi-domain SaaS with chat as a sub-feature, facing the chat-schema choice, I decided Conversation/Member/Message/Reaction/Edit/Mention as separate tables with soft-delete (Slack/Matrix/Discord pattern), accepting per-domain join queries.

## Context

- Many SaaS embed chat as a sub-feature (LIMS, project management, customer support, education). The data model is **not the same** as the messaging *transport* (websocket, SSE, REST) covered by [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md). The transport is *how* messages flow; the schema is *what* they look like at rest.
- Industry convergence on the chat-schema shape over 20 years (IRC → Jabber/XMPP → Slack → Matrix → Discord → Mattermost):
  - **Conversation/Channel/Room** — top-level grouping (1:1, group, public channel, thread).
  - **Member** — per-(conversation, user) join table with role + join/leave state.
  - **Message** — the actual content (sender, body, timestamp).
  - **Reaction** — separate table `(messageId, userId, emoji)` to support N reactions × M users efficiently.
  - **Edit history** — track edits (Slack's `edited.user` + `edited.ts` model; Matrix's m.room.message replacements; Discord's edited_timestamp).
  - **Mention** — denormalised pointer (`messageId`, `mentionedUserId`) for fast notification routing.
  - **Soft delete vs redaction** — Slack soft-deletes; Matrix "redacts" (replaces content with redaction event preserving history); Discord soft-deletes with admin audit log.
- **Matrix protocol** ([Wikipedia](https://en.wikipedia.org/wiki/Matrix_%28protocol%29)) — *"federated real-time communication"*, *"full conversation history, with no single points of control or failure"*, with optional E2EE since 2020.
- The paved road has the realtime transport ([AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) Socket.io + SSE) but no chat data-model AgDR. Confirmed gap.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Separate tables (`Conversation`, `Member`, `Message`, `Reaction`, `MessageEdit`, `Mention`, `Attachment`) with soft-delete + Slack-style edit history (chosen)** | Mirrors 20+ years industry convergence (Slack/Matrix/Discord/Mattermost); separate `Reaction` table = O(1) reactions per message (vs JSON field); separate `Edit` table = full history without losing current value; separate `Mention` = O(1) notification routing; soft-delete preserves audit (admin can recover) while feeling "deleted" to users; composes with [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) transport | 6+ tables to maintain; per-conversation queries hit ≥ 3 joins (conversation + members + messages); indexes per (conversationId, createdAt) on Message; mentions denormalised — must update when message edited |
| B — Single `Message` row with JSON columns for reactions/edits/mentions | Few tables | JSON columns lose query power (cannot index "messages with 👍 reaction by user X"); reaction counts require scanning the JSON; race conditions on concurrent reaction toggles |
| C — Event-sourced log (every action = event row, project current state) | Maximum audit, replay capability | Complex projections; cache invalidation; Slack and Discord rejected this for relational projection over event log |
| D — External chat service (Stream, SendBird, Mattermost embed) | Vendor-managed | SaaS lock-in; doesn't fit the unified-platform pitch of self-hosted SaaS; data egress concerns |
| E — IRC-style flat message log only (no reactions, no edits) | Simplest | Loses 20+ years of UX (reactions / edits are user expectations); regression from any modern peer |

## Decision

Chosen: **Option A — separate tables for Conversation / Member / Message / Reaction / Edit / Mention / Attachment with soft-delete + Slack-style edit history**, because:

1. **20-year industry convergence**: Slack, Matrix, Discord, Mattermost, IRCv3 all converge on this shape. The boring choice has accumulated enormous design evidence.

2. **Separate `Reaction` table** is the load-bearing design: `(messageId, userId, emoji) @@unique` makes reactions O(1) add/remove and aggregable via group-by. JSON column (Option B) cannot do this at scale.

3. **Separate `MessageEdit` history table**: preserves the audit trail (regulated/compliance use cases) while showing current value as the latest. Slack's `edited.user/ts` model is the canonical version; Matrix's redaction adds privacy-deletion semantics on top.

4. **Soft-delete** (`deletedAt` on Message): users see "[deleted]" UX; admin can recover; audit preserved; aligns with [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) immutable audit. Matrix-style "redaction" is the upgrade path for E2EE / right-to-be-forgotten compliance (trip-wire b).

5. **Composes with [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) transport**: schema is at-rest; Socket.io pushes the delta events ("message.created", "reaction.added", "message.edited", "message.deleted"). Consumers update their UI optimistically.

6. **External chat services rejected** (Option D): SaaS lock-in + sovereignty (self-hosted positioning) + data egress concerns. Self-hosted schema is the path.

7. **Boring choice (0 McKinley innovation tokens)**: 20-year industry-validated schema. Zero invention.

8. **`standard-adoption` synthesis kind**: this AgDR adopts the Slack/Matrix/Discord convergent schema verbatim.

## Consequences

### Canonical contract (tier 3 checklist)

A checklist (`fragments/checklists/chat-data-model-conversation-member-message-reaction-edit-mention.md`) enumerates the per-table conformance items + indexing + soft-delete semantics.

### Schema shape

```prisma
enum ConversationType {
  DIRECT       // 1:1
  GROUP        // small group, named
  CHANNEL      // public/named channel
  THREAD       // reply thread to a parent message
}

enum ConversationRole {
  OWNER
  ADMIN
  MEMBER
  GUEST
}

model Conversation {
  id          BigInt           @id @default(autoincrement())
  type        ConversationType
  name        String?          // null for DIRECT
  parentId    BigInt?          // for THREAD type
  parent      Conversation?    @relation("Threads", fields: [parentId], references: [id])
  threads     Conversation[]   @relation("Threads")
  createdById BigInt
  deletedAt   DateTime?
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  members  ConversationMember[]
  messages Message[]

  @@index([type])
  @@index([parentId])
}

model ConversationMember {
  id             BigInt           @id @default(autoincrement())
  conversationId BigInt
  userId         BigInt
  role           ConversationRole @default(MEMBER)
  joinedAt       DateTime         @default(now())
  leftAt         DateTime?
  lastReadAt     DateTime?         // unread count = messages after this timestamp

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@unique([conversationId, userId])
  @@index([userId])
}

model Message {
  id             BigInt    @id @default(autoincrement())
  conversationId BigInt
  senderId       BigInt
  body           String    @db.Text
  replyToId      BigInt?
  deletedAt      DateTime?
  createdAt      DateTime  @default(now())
  // edited boolean is derived from MessageEdit existence

  conversation Conversation     @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  replyTo      Message?         @relation("Replies", fields: [replyToId], references: [id])
  replies      Message[]        @relation("Replies")
  reactions    Reaction[]
  edits        MessageEdit[]
  mentions     Mention[]
  attachments  MessageAttachment[]

  @@index([conversationId, createdAt])
  @@index([senderId])
}

model Reaction {
  id        BigInt   @id @default(autoincrement())
  messageId BigInt
  userId    BigInt
  emoji     String   @db.VarChar(50)  // e.g. ":+1:" or unicode codepoint
  createdAt DateTime @default(now())

  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)

  @@unique([messageId, userId, emoji])
  @@index([messageId])
}

model MessageEdit {
  id          BigInt   @id @default(autoincrement())
  messageId   BigInt
  previousBody String  @db.Text
  editedBy    BigInt
  editedAt    DateTime @default(now())

  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)

  @@index([messageId])
}

model Mention {
  id              BigInt @id @default(autoincrement())
  messageId       BigInt
  mentionedUserId BigInt

  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)

  @@unique([messageId, mentionedUserId])
  @@index([mentionedUserId])
}

model MessageAttachment {
  id           BigInt @id @default(autoincrement())
  messageId    BigInt
  fileName     String
  storedKey    String  // FileStorageSPI key
  mimeType     String
  size         BigInt
  createdAt    DateTime @default(now())

  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)

  @@index([messageId])
}
```

### Delta events (transport per AgDR-0096)

Socket.io emits:
- `message.created` `{ messageId, conversationId, ... }`
- `message.edited` `{ messageId, newBody }`
- `message.deleted` `{ messageId }`
- `reaction.added` `{ messageId, userId, emoji }`
- `reaction.removed` `{ messageId, userId, emoji }`
- `member.joined` / `member.left` / `member.read` (lastReadAt update)

### Soft-delete UX

Deleted messages render as "[Message deleted]" with the original `createdAt` retained; reactions / replies stay visible to preserve thread coherence (matches Slack's behaviour).

### Trip-wires

- **(a) Per-conversation message volume**: when a Conversation has >1M messages, queries on `(conversationId, createdAt)` index slow down. Partition Message by `createdAt` time-bucket (monthly) or migrate to specialised store.
- **(b) E2EE / right-to-be-forgotten**: add a Matrix-style redaction event (replace body with `[redacted]` permanent vs soft-delete recoverable). Required when GDPR-compliance demands true deletion.
- **(c) Mention denormalisation drift**: when Message body is edited, Mention rows must be updated (add/remove). Implement via a transaction on edit.
- **(d) Reaction emoji vocabulary**: today `emoji: String` accepts anything. If only a fixed set is allowed, add CWA enum per [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) (CWA labels).
- **(e) Thread depth**: `Conversation.parentId` allows arbitrary nesting; cap depth at 1 (Slack pattern: messages can have threads, but threads can't have threads).
- **(f) Per-conversation retention policies**: regulated domains may require N-day retention. Add `Conversation.retentionDays: Int?` + scheduled purge job.
- **(g) Attachments encryption at rest**: storage policy is a consumer convention (consumers record it in their own LOCAL AgDR); for E2EE pair with content-key envelope.

## Baseline & Deviations

**Baseline:** [Wikipedia — Matrix (protocol)](https://en.wikipedia.org/wiki/Matrix_%28protocol%29) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260610083013/https://en.wikipedia.org/wiki/Matrix_%28protocol%29
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Federation | Matrix: federated, "no single points of control or failure" | Paved-road: single-tenant (SaaS per deployment) | Federation is Matrix's USP; SaaS consumers serve a single product, not an interoperating federation. Trip-wire for export to Matrix-compatible events if interop is ever a requirement |
| Deletion semantics | Matrix: redaction event preserves history immutably | Paved-road: soft-delete (`deletedAt`) recoverable; redaction is trip-wire (b) for compliance | Most SaaS need admin recovery + audit; immutable redaction is regulated-pharma / GDPR-strict territory |
| E2EE | Matrix: optional per-room via Olm + Double Ratchet | Paved-road: no E2EE default | E2EE is a major architectural commitment (key management, search, backup); reserve for explicit consumer decision |
| Event sourcing | Matrix: every action is an event in the room's DAG | Paved-road: relational projection (Conversation/Message/Reaction/...) | Event sourcing (Option C) considered + rejected — Slack/Discord projection is the boring choice |

## Artifacts

- This AgDR
- [Wikipedia — Matrix (protocol)](https://en.wikipedia.org/wiki/Matrix_%28protocol%29) — community-repo SourceTier — primary baseline
- [Slack API — Message object reference](https://docs.slack.dev/) — vendor-docs SourceTier — Slack data-model peer
- [Discord — Developer Portal](https://discord.com/developers/docs) — vendor-docs SourceTier — Discord schema peer
- [Mattermost — Architecture](https://docs.mattermost.com/) — vendor-docs SourceTier — open-source peer
- [IRCv3 specification](https://ircv3.net/) — community-repo SourceTier — modern IRC reference
- Related AgDRs:
  - [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) — Prisma ORM
  - [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) — Socket.io transport (delta events)
  - [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) — audit log (soft-delete preserves it)
  - [AgDR-0204](AgDR-0204-labels-vs-prisma-enums-open-world-closed-world-classification.md) — emoji vocabulary CWA/OWA decision (trip-wire d)
