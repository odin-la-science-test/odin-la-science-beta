---
id: AgDR-LOCAL-0013
timestamp: 2026-05-29T00:00:03Z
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
    mechanism: hash-pin
    invocation: automated
    config: apps/web/src/lib/module-registry/types.ts
---

# Notification provider per-module pattern — `ModuleDefinition.notificationProvider: { useUnreadCount, useStream }` consumed by `GlobalStreamOrchestrator` + `ActivityBarBadgeSync` (VS Code badge pattern + SSE / WebSocket push)

> In the context of OLS 10+ modules emitting notifications, facing the choice between centralised feed vs per-module providers, I decided per-module `notificationProvider` SPI on `ModuleDefinition` consumed by global orchestrator + badge-sync, accepting one-component-per-module overhead.

## Context

- OLS ships 10+ modules that emit notifications (chat, video-call, support, organization, quickshare, mail, meeting, notification itself, …). Each module owns the *source* of its notifications (chat owns conversation membership counts, mail owns inbox unread, video-call owns incoming-call state, …). Centralising in a single backend "notification feed" would force every module to push to + query the central feed — coupling explosion + premature normalization.
- Current OLS pattern leverages [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) `ModuleDefinition`:
  - **`notificationProvider: { useUnreadCount, useStream }`** — per-module SPI (TypeScript object with two React hooks). `useUnreadCount` returns `{ data?: { count: number }; isLoading: boolean }`; `useStream` opens the realtime channel (WebSocket / SSE / polling — implementation-specific per module). Example: [chat](../../../apps/web/src/features/chat/definition.ts) provides `useUnreadCount: useUnreadCount` (TanStack Query-backed) + `useStream: useChatStream` (WebSocket subscription).
  - **`GlobalStreamOrchestrator`** ([`apps/web/src/components/common/app-shell.tsx:58-76`](../../../apps/web/src/components/common/app-shell.tsx)) mounts a tiny `ModuleStream` component per module with a `notificationProvider.useStream` — calls the hook unconditionally (Rules of Hooks compliant). Mounted at `AppShell` root → streams stay open across route changes.
  - **`ActivityBarBadgeSync`** ([`apps/web/src/hooks/use-activity-bar-badge-sync.tsx`](../../../apps/web/src/hooks/use-activity-bar-badge-sync.tsx)) renders an invisible `BadgeSyncItem` per module with `activityPanel.useBadgeCount` — calls the hook + syncs count to `useActivityBarStore`. Fully reactive, no polling at the orchestrator layer (each module decides its own polling vs push).
  - **Activity panel badge UI**: the activity bar renders the per-module icon with the badge count from the store — matches the VS Code activity-bar badge pattern formalised in [LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) §industry pattern convergence (VS Code `viewsContainers.activitybar` with badge).
- Industry baseline patterns:
  - **VS Code activity bar badge** — extension contributes a view container + sets `TreeView.badge` value → VS Code renders the count. Per-extension provider pattern (OLS adopts at module grain).
  - **Server-Sent Events (SSE) / WebSocket** — *"a server push technology enabling a client to receive automatic updates from a server via an HTTP connection"* ([Wikipedia: SSE](https://en.wikipedia.org/wiki/Server-sent_events)) for streams. Each module picks the appropriate transport (chat uses WebSocket via [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) Socket.io; one-shot notifications use SSE; periodic refreshes use TanStack Query polling).
  - **Mattermost / Slack badge models** — per-channel unread counts aggregated into a global app badge. OLS aggregates per-module unread counts into the activity bar.
- The paved road has [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) on Socket.io+SSE as the realtime stack but does not prescribe a per-module notification provider pattern at the SaaS shell level. Confirmed gap via `grep -i "notificationProvider|badge|globalStream|activityBar" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Per-module `notificationProvider: { useUnreadCount, useStream }` SPI on `ModuleDefinition` + `GlobalStreamOrchestrator` mounts streams unconditionally + `ActivityBarBadgeSync` mounts per-module badge components (chosen — current implementation, formalised)** | Each module owns its notification source (no central feed coupling); React-hook-based SPI is type-safe + composable with TanStack Query / Zustand / WebSocket / SSE per module's choice; mounting unconditionally at `AppShell` keeps streams alive across routes (chat notifications arrive even when user is on `/atlas/bacteriology`); fully reactive (no orchestrator-level polling); matches VS Code per-extension badge model; aggregates with [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry pattern (notification provider IS a contribution point); [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) transport choice (Socket.io / SSE / polling) stays per-module | One `ModuleStream` + one `BadgeSyncItem` component mounted per provider module — tiny but multiplied (8-10 today); rules-of-hooks compliance requires unconditional mounting (no conditional render based on `if (user has access)`); streams stay open even when user isn't actively viewing that module (intentional, for incoming-call etc.) |
| B — Centralised backend notification feed (single WebSocket channel; backend aggregates all module events; frontend has one subscription) | Single WebSocket → single connection overhead; backend can throttle/deduplicate centrally | Backend coupling explosion (every module pushes to central feed); central feed becomes a bottleneck; per-module unread counts must still be queried separately for badges → loses the simplicity; doesn't compose with [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry pattern — module-decoupling rule fondamentale broken |
| C — Polling-based (no streams; periodic `useUnreadCount` re-queries) | Simplest; no WebSocket/SSE infrastructure | Latency (10-30s typical poll interval); battery / bandwidth waste; incoming chat / call notifications delayed; loses the marketing "temps réel natif" pitch ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §6) |
| D — Web Push API (Push API + Service Worker, OS-level notifications) | Notifications even when tab closed; OS-native UX | Requires HTTPS + Service Worker plumbing; user must grant Notification permission; doesn't replace in-app badge counts (still need Option A for those); orthogonal — trip-wire (g) adds Web Push *on top of* Option A when desktop/mobile notifications become a product asset |
| E — One stream per module page (`useStream` mounted only when user is on that module's route) | Closes connections when not viewing; minimal idle connections | Notifications for *non-active* modules never arrive (chat message arrives while on `/atlas` → user misses it); defeats the purpose of cross-module activity-bar badges; doesn't match the VS Code pattern (activity bar shows badges for all extensions, not just active) |

## Decision

Chosen: **Option A — per-module `notificationProvider` SPI on `ModuleDefinition` + `GlobalStreamOrchestrator` + `ActivityBarBadgeSync`**, because:

1. **Aligned with [LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) registry pattern**: `notificationProvider` is a contribution point on `ModuleDefinition` — modules contribute the provider, the shell consumes uniformly. Adding a 36th notifying module = 0 shell-side change.

2. **Module owns its notification source**: chat owns conversation membership; mail owns inbox state; video-call owns incoming-call signaling. Centralising would force every module to push events upstream to a feed — coupling explosion. Per-module provider preserves the bounded-context principle from [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md).

3. **VS Code parallel**: VS Code activity bar uses per-extension provider pattern for badge counts (`TreeView.badge`). OLS adopts at the module grain — the same "extension contributes, shell renders" inversion.

4. **Transport flexibility per module**: chat uses WebSocket (Socket.io per [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)); short-lived notifications (`ShareCreatedEvent`) can use SSE; simple counts (mail inbox) can use TanStack Query polling. Each module picks the cheapest fit — the SPI doesn't dictate.

5. **Reactive without polling at the orchestrator**: `useUnreadCount` is a React hook (typically TanStack Query-backed). It refetches on stream events (via cache invalidation) — the orchestrator never polls. Option C's polling everywhere is the lazy version.

6. **Cross-module badge consolidation**: the activity-bar store aggregates all per-module counts into one rendered icon-with-badge per module. Composition with [LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) shell modes — both Classic and IDE shells render the same badge state.

7. **Streams stay open at shell level** (Option E rejected): `GlobalStreamOrchestrator` is mounted in `AppShell`, never unmounted across route changes. Notifications arrive regardless of which module the user is viewing — matches the "temps réel natif" marketing pitch.

8. **Override mechanism**: paved-road has no decision on shell-level notification orchestration. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). Generic B2B SaaS in spr's audience may have one notification channel; OLS scale (40 modules / 10+ notifying) makes the per-module pattern necessary.

9. **Boring choice (0 McKinley innovation tokens)**: per-extension/per-module badge provider is the textbook VS Code / Slack / Mattermost pattern. SSE + WebSocket are W3C/IETF standards.

10. **`standard-adoption` synthesis kind**: this AgDR adopts the VS Code activity-bar pattern + SSE/WebSocket push verbatim.

## Consequences

### Canonical config

[`apps/web/src/lib/module-registry/types.ts:282-289`](../../../apps/web/src/lib/module-registry/types.ts) — `ModuleDefinition.notificationProvider`:

```typescript
notificationProvider?: {
  useUnreadCount: () => { data?: { count: number }; isLoading: boolean };
  useStream: () => void;
};
```

`useBadgeCount` lives separately on `ModuleDefinition.activityPanel.useBadgeCount: () => number` so a module can have an activity panel with a badge without exposing a full notification provider (e.g. progress badge from `UserProgress`).

### Orchestrator + sync components

- [`apps/web/src/components/common/app-shell.tsx:58-76`](../../../apps/web/src/components/common/app-shell.tsx) `GlobalStreamOrchestrator` — iterates `registry.getAll().filter(m => !!m.notificationProvider?.useStream)`, renders one `<ModuleStream useStream={...} />` per provider module. Mounted at AppShell root; unmounts on logout only.
- [`apps/web/src/hooks/use-activity-bar-badge-sync.tsx`](../../../apps/web/src/hooks/use-activity-bar-badge-sync.tsx) `ActivityBarBadgeSync` — iterates `registry.getActivityPanels().filter(({ panel }) => !!panel.useBadgeCount)`, renders one `<BadgeSyncItem />` per activity-panel-with-badge module. Syncs to `useActivityBarStore.setBadge(panelId, count)`.

### Provider implementation per module

A notifying module's `definition.ts` typically:

```typescript
import { useUnreadCount } from './hooks';
import { useChatStream } from './hooks/use-chat-stream';

export const chatModule: ModuleDefinition = {
  // ...
  activityPanel: {
    useBadgeCount: () => {
      const { data } = useUnreadCount();
      return data?.count ?? 0;
    },
    // ...
  },
  notificationProvider: {
    useUnreadCount,
    useStream: useChatStream,
  },
};
```

The same `useUnreadCount` hook feeds both the activity-bar badge (via `useBadgeCount`) and any provider-level downstream consumer.

### Transport per module

| Module | Transport | Notes |
|---|---|---|
| chat | WebSocket (Socket.io — [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)) | Bidirectional; presence + typing indicators piggyback |
| video-call | WebSocket + WebRTC signaling | Incoming-call signal is WebSocket-pushed; media via WebRTC mesh |
| notifications (the module) | SSE (`@Sse('stream')`) | **Interim: keep-alive only** (trip-wire i). The endpoint emits a 30s keep-alive and multiplexes `presence` events; it does **not** yet push notification rows — the bell refreshes via TanStack Query invalidation. Real per-row push is deferred. |
| mail | TanStack Query polling (e.g. 60s) | Inbox count is acceptable at minute granularity |
| support | TanStack Query polling | Same — ticket counts don't need sub-second freshness |

Each module's `useStream` implementation is the integration point with its chosen transport. [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) governs which transport is appropriate.

### Trip-wires (must re-evaluate before / when these change)

- **(a) Module count + idle stream cost**: today 3 modules have `useStream` (chat, video-call, notifications) — `presence` is **multiplexed inside the notifications SSE stream** (parsed from `presence`-typed events into `useOnlineUsersStore`), not a separate provider. If 10+ modules open streams, the idle WebSocket / SSE connection cost adds up server-side. Move passive notification streams (mail, support) to a multiplexed shared connection at the notification-module level — single SSE channel with module-id-tagged events.
- **(b) Per-module-store badge fragmentation**: today the activity-bar store holds a flat `Record<panelId, number>` for all module badges. If badge semantics diverge (some modules want `'!'` dot instead of count; some want priority colors), evolve the store value to `{ count?: number; severity?: 'info' | 'warning' | 'critical' }`.
- **(c) Push-on-tab-closed (Web Push)**: today notifications arrive only while the OLS tab is open. For mobile / desktop notifications when the tab is closed, add Web Push API + Service Worker. Activates when desktop/mobile notifications become a product asset.
- **(d) Stream lifecycle granularity**: today `GlobalStreamOrchestrator` mounts streams once at AppShell mount, never unmounts during the session. For long-running sessions with role changes (e.g. user removed from an org → chat conversation revoked → stream should close), add a per-module `useStream` cleanup signal driven by access changes.
- **(e) Module-access-gated streams**: today `GlobalStreamOrchestrator` mounts streams for ALL registered modules — including modules the user can't access (per [LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) `effectiveAccessTier`). The streams' backend handlers fail-closed (no data sent to unauthorised users), but the connection is opened. Filter by module access before mounting.
- **(f) Snooze / Do Not Disturb**: today there's no global notification mute. If users demand DnD mode, add a `useNotificationStore` with a `dndUntil: DateTime?` field; `BadgeSyncItem` reads it and zeros the count during DnD; sound/visual alerts are suppressed.
- **(g) Cross-device notification sync**: today badge counts are per-tab (local Zustand store). If the user has OLS open in two tabs, marking a chat read in tab A doesn't update tab B until the WebSocket pushes the update. Acceptable for now; sync via BroadcastChannel API if cross-tab consistency becomes complaint-worthy.
- **(h) Stream backpressure**: today no backpressure on incoming events. If a high-volume module (e.g. lab-equipment telemetry) emits thousands of events per minute, throttle at the module's `useStream` level (per-module concern, not orchestrator concern).
- **(i) Wire real notification push** (the deferred half of the SSE transport): the `notifications` `@Sse('stream')` endpoint is **keep-alive-only** today — it multiplexes `presence` events but pushes no notification rows; the bell refreshes via TanStack Query invalidation. This was an accepted **build-phase interim** (zero users, a single emitter — `mail` — and an already-reactive bell). **Trigger now firing (PO-validated 2026-06-16, #109):** the under-notification gap is being closed deliberately — domain emitters are being added (#626: share-received, OOS alert, quality validation, @-mention, calendar reminder), which is exactly the "second emitter" condition, so the real push is now scheduled. Faithful wiring is **not** in-process `EventEmitter2` alone: [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) makes **Last-Event-ID replay mandatory** for SSE, which in-process `EventEmitter2` cannot satisfy (events lost across reconnects). Wire `EventEmitter2` as the in-process trigger **plus** a durable, replayable outbox (a Valkey stream carrying the `Last-Event-ID`; fan-out infra per [AgDR-0094](../AgDR-0094-bullmq-as-background-jobs.md)). Until then, the in-code stub must **point to this trip-wire**, not claim imminent wiring — the interim is a documented state, not silent drift ([AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md)).
- **(j) Route the `Notification` write path through a service on a second emitter**: today `mail.service.ts:441` is the **sole writer** of the `Notification` table, via a direct `prisma.notification.createMany(...)` — `NotificationService` exposes `findByRecipient` / `countUnread` / `markAsRead` / `markAllAsRead` / `delete` but **no `create`**. For a single emitter this direct write is acceptable and is consistent with this AgDR's *module-owns-its-source* thesis (mail owns its inbox notifications), so it is **not** a contradiction. **Trigger now firing (PO-validated 2026-06-16, #626):** a second emitter is being added deliberately (share-received, OOS alert, quality validation, @-mention, calendar reminder), so the `Notification` table becomes a genuinely shared sink: add `NotificationService.create()` and route **all** writers through it (per the [AgDR-0067](../AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) service-layer pattern — a feature should not write another module's table from outside its owning service), share-the-table chosen over own-source-like-chat (one central bell). Same trigger fires gap-(i) (the SSE push). Implementation sequenced #626 (emitters) → #109 (push).

## Baseline & Deviations

**Baseline:** [VS Code — Extension Capabilities — Extending the Workbench (activity bar contribution)](https://code.visualstudio.com/api/extension-capabilities/extending-workbench) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://code.visualstudio.com/api/extension-capabilities/extending-workbench
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Badge API | VS Code: `TreeView.badge: { value: number; tooltip: string }` set imperatively | OLS: `useBadgeCount: () => number` reactive React hook | OLS UI is React (not the VS Code TreeView/webview model); reactive hooks are the React-idiomatic pattern; functionally equivalent |
| Provider registration | VS Code: extension activates → registers TreeDataProvider → SDK calls back | OLS: `ModuleDefinition.notificationProvider` declarative + orchestrator mounts hooks | OLS modules are statically registered ([LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)); declarative manifest is type-safe + serialisable; no activation lifecycle needed |
| Stream transport | VS Code doesn't prescribe (extension picks WebView postMessage / language server / etc.) | OLS: per-module choice (WebSocket / SSE / polling) governed by [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) | Same flexibility, narrower set of OLS-supported transports |
| Cross-shell rendering | VS Code activity bar is single-shell | OLS activity bar appears in both Classic + IDE shells ([LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md)) | Same badge data feeds both shells; composed via the activity-bar store |

## Artifacts

- This AgDR
- [VS Code — Extending the Workbench (activity bar contribution)](https://code.visualstudio.com/api/extension-capabilities/extending-workbench) — vendor-docs SourceTier — primary baseline for per-extension/per-module badge provider pattern
- [Wikipedia — Server-Sent Events](https://en.wikipedia.org/wiki/Server-sent_events) — community-repo SourceTier — SSE push transport
- [WebSocket — RFC 6455](https://datatracker.ietf.org/doc/html/rfc6455) — standards-body SourceTier — WebSocket transport (chat per AgDR-0096)
- [Slack messaging API](https://api.slack.com/) — vendor-docs SourceTier — per-channel unread-count aggregation pattern (peer reference)
- [Mattermost docs](https://docs.mattermost.com/) — vendor-docs SourceTier — per-channel badge model (open-source peer reference)
- Code surface this AgDR governs:
  - [`apps/web/src/lib/module-registry/types.ts`](../../../apps/web/src/lib/module-registry/types.ts) — canonical config (verification_config); `notificationProvider` field
  - [`apps/web/src/components/common/app-shell.tsx`](../../../apps/web/src/components/common/app-shell.tsx) `GlobalStreamOrchestrator` — global stream mounting
  - [`apps/web/src/hooks/use-activity-bar-badge-sync.tsx`](../../../apps/web/src/hooks/use-activity-bar-badge-sync.tsx) — per-module badge sync
  - [`apps/web/src/stores/activity-bar-store.ts`](../../../apps/web/src/stores/activity-bar-store.ts) — per-module badge state aggregation
  - [`apps/web/src/features/chat/definition.ts`](../../../apps/web/src/features/chat/definition.ts) — canonical reference example of a populated `notificationProvider`
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) — Socket.io / SSE transport (each module's `useStream` consumes this)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — registry pattern this AgDR contributes to
  - [AgDR-LOCAL-0005](AgDR-LOCAL-0005-mode-duality-classic-ide-shell-workspace.md) — Classic + IDE shells both render activity-bar badges
  - [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) — module access gating (trip-wire e)
  - [AgDR-LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) — `notificationProvider` is itself a SPI on the registry, composing with the inter-module contract pattern