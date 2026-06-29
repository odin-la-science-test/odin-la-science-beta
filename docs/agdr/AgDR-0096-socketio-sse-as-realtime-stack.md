---
id: AgDR-0096
timestamp: 2026-05-06T21:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/package.json
    sha256: e468f77578e724e838d49303804f71e1966b293b6dcadb7b781a6813e6e038a3
---

# Socket.io + native SSE as the real-time stack with Last-Event-ID replay and origin-checked WS auth

> In the context of a NestJS + React paved-road needing real-time features, where Socket.io handles bidirectional events and native SSE handles unidirectional broadcasts with Last-Event-ID replay, I decided Socket.io + SSE as the real-time stack, to achieve full-duplex plus replay-safe broadcast, accepting two-protocol maintenance.

## Context

- **Real-time use cases on the paved road**:
 - **Notifications stream** (server → client one-way): user-targeted notifications, system events, async job completion alerts
 - **Live chat** (bi-directional): tenant-scoped messaging, room broadcasts, typing indicators
 - **Presence / cursors** (bi-directional high-frequency): user-online indicators, live cursors in collaborative views
 - **Video-call signaling** (bi-directional low-volume): WebRTC offer/answer/ICE candidates exchange (media stays on WebRTC P2P/TURN)
 - **Real-time dashboards** (server-pushed metrics): live KPIs, activity feeds
- **Authentication context**: JWT in httpOnly cookies ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) is auto-sent by the browser on both Socket.io's HTTP polling/upgrade handshake AND SSE's initial GET — this is the boring secure path. **Never** put JWT in query string (intermediaries log URLs).
- **Authorization context**: CASL ([AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md)) ability check must run on every WS event handler (not just at connect) because connections are long-lived and authorization can change mid-session.
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **Socket.io** = NestJS-segment boring incumbent for bi-directional real-time (`@nestjs/platform-socket.io` is the NestJS official adapter, OLS production continuity, ~17 KB gzipped client bundle, rooms/namespaces/ack/reconnect built-in)
 - **Native `EventSource`** = browser-platform boring (zero deps, automatic `Last-Event-ID` reconnection, cookie auth automatic on same-origin)
 - **NestJS native `@Sse` decorator** = within-NestJS-ecosystem boring (returns `Observable<MessageEvent>`, zero deps)
 - **TanStack Query polling** = within-TanStack-Query-ecosystem boring for dashboard state (already committed via [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md))
 - **`@socket.io/redis-adapter` on Valkey** = within-Valkey-ecosystem boring for v2 multi-instance (Valkey is Redis-protocol-compatible drop-in)
- **Glyph 2024 boundary tokens correctly applied**: every component stays within already-committed ecosystems. No new database/queue/proxy. Socket.io's Valkey adapter reuses existing Valkey instance ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)). HTTP/2 multiplexing for SSE reuses Caddy's default H2 ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)).
- **OLS production reference**: backend uses `@nestjs/websockets` ^11.1.19 + `@nestjs/platform-socket.io` ^11.1.19 + `socket.io` ^4.8.3 (chat + video-call gateways) AND notifications SSE stream `GET /api/v1/notifications/stream`. Frontend uses `socket.io-client` ^4.8.3 + `@microsoft/fetch-event-source` ^2.0.1 (NB: this AgDR drops fetch-event-source for paved road) + legacy `@stomp/stompjs` + `sockjs-client` (NB: this AgDR forbids these in paved road, OLS to remove in maintenance pass).
- **Adversarial review identified critical traps** (preserved in Decision):
 - `Last-Event-ID` replay missing = silent event loss on every SSE reconnect — single most-violated SSE invariant
 - `Origin` check missing on WS handshake = CSRF (any origin opens authenticated WS via auto-attached cookie)
 - Per-tenant CASL must run inside EVERY handler (never trust client-sent tenantId)
 - Engine.IO polling fallback in 2026 = dead weight (universal WS since IE11 EOL 2022)
 - Premature multi-instance complexity at v1 (Valkey adapter + sticky sessions when single VPS handles 5-10k concurrent)
 - `@microsoft/fetch-event-source` unnecessary when auth is httpOnly cookies (OLS held it from a Bearer-token-era pattern)
- **2026 ecosystem signals** (cross-checked):
 - **Socket.io v4.8+** stable, maintainer darrachequesne (single but active), `@socket.io/redis-adapter` Valkey-compatible
 - **`@nestjs/platform-socket.io` v11+** lags NestJS majors by weeks; minor pinning expected
 - **Native `EventSource`** universal browser support (since IE-EOL 2022); HTTP/2 multiplexing default on Caddy TLS
 - **Discord pre-Elixir** held ~10k WS per Node node; OVH VPS 4-8 GB RAM Node process = 5-10k comfortably
 - **Linear sync engine** explicitly recommends polling+delta over persistent WS for state sync
- **Compliance + audit alignment**:
 - **AgDR-0136 audit**: `auth.session.revoked` and privileged event handlers ARE audited; raw connection open/close are NOT (volume vs signal)
 - **AgDR-0135 authorization**: `WsAbilityGuard` runs CASL on every event; `permission.denied` flows to audit via the same exception filter pattern as REST controllers

## Options Considered

### Per-use-case transport mapping

| Use case | Verdict | Reasoning |
|----------|---------|-----------|
| Notifications stream (S→C one-way) | **SSE** | Native HTTP/1.1 keep-alive; `Last-Event-ID` auto-reconnect; cookie auth automatic; no client-side library needed |
| Live chat (bi-di) | **Socket.io** | Rooms / namespaces / ack / reconnect built-in; OLS continuity |
| Presence / cursors (bi-di high-freq) | **Socket.io** (separate namespace) | Volume-bucket rooms; binary frames sufficient for cursor rates |
| Video-call signaling (bi-di low-volume) | **Socket.io** (`/signaling` namespace) | Control-plane only; media stays on WebRTC P2P/TURN |
| Real-time dashboards (S→C metrics) | **TanStack Query polling 5s default** | Polling+TQ is the most boring stack thing; SSE only when <5s latency genuinely required |

**Rule of thumb (Glyph token-saver)**: server→client one-way ⇒ SSE; bi-directional ⇒ Socket.io; periodic state ⇒ TanStack Query polling. Avoid raw WebSocket (loses Socket.io abstractions for trivial bundle gain) and WebTransport (4th token, immature in 2026).

### Backend WebSocket library

| Option | Pros | Cons |
|--------|------|------|
| **`@nestjs/websockets` + `@nestjs/platform-socket.io`** | NestJS official adapter; rooms/ack/namespaces/reconnect built-in; OLS continuity; AI tooling default | Single-maintainer Socket.io project; `@nestjs/platform-socket.io` lags NestJS majors by weeks-to-months on every upgrade |
| `@nestjs/platform-ws` (raw `ws`) | Pure WebSocket, zero protocol overhead | Reimplement rooms / namespaces / acks / reconnect manually; multi-week effort + maintenance burden |
| uWebSockets.js | Highest throughput | Non-boring boundary token (separate C++ runtime, custom adapter); overspend for B2B SaaS VPS scale |
| Custom raw WS | Full control | Reinvents Socket.io poorly (especially reconnect with jitter) |

### Frontend WebSocket client

| Option | Pros | Cons |
|--------|------|------|
| **`socket.io-client`** | Lockstep with server (4.x); built-in exponential backoff + jitter; transport upgrades; ack support; rooms client-side | ~17 KB gzipped (vs 0 for native); pinned to Socket.io protocol |
| Native `WebSocket` API + reconnect lib | Zero protocol overhead | Must implement reconnect/backoff/rooms/acks; pointless when server runs Socket.io |
| `partysocket` (Cloudflare) | Modern reconnecting WS lib | Force you to rebuild Socket.io's protocol — pointless when server runs Socket.io |

### SSE library + client

| Option | Pros | Cons |
|--------|------|------|
| **NestJS `@Sse` (backend) + native `EventSource` (frontend)** | Zero new deps; cookie auth automatic; auto-reconnect with `Last-Event-ID`; backend ships RxJS Observable | Backend Observable doesn't handle backpressure (mitigated: `bufferTime` + drop + queue cap); native `EventSource` no custom headers (irrelevant since cookie auth) |
| `@microsoft/fetch-event-source` (frontend) | POST bodies, abort signals, Page Visibility-aware pause/resume, custom retries | **Dropped** — over-prescribed for cookie-auth paved road; useful only if Bearer header auth required |
| Custom SSE implementation | Full control | Reinvent reconnect, replay, keepalive, status parsing |

### Multi-tenant authentication on WS / SSE

| Option | Pros | Cons |
|--------|------|------|
| **JWT in httpOnly cookie auto-sent on handshake + Origin check + WsAuthGuard reusing Passport JWT strategy** | Auto-sent by browser on `wss://` upgrade and SSE GET; same auth pattern as REST; cookie not exposed to JS | **Origin check is mandatory** (CSRF risk: any origin opens WS with user's cookie); SameSite=Strict alone insufficient |
| JWT in query string | Universal | Intermediaries (proxies, logs, browser history) record URLs → tokens leak; Socket.io docs explicitly warn |
| JWT in handshake auth event | Explicit | First message races with auth; awkward for SSE; reinvent what cookie does for free |
| Subprotocol header | Standards-compliant | Supported only on browsers' raw WebSocket; not on Socket.io polling fallback |

### Multi-instance scaling

| Option | Pros | Cons |
|--------|------|------|
| **Single instance v1, document trip wires for v2** | Single VPS Node = 5-10k concurrent WS; B2B SaaS startup pro v1 likely <500; zero new infra v1 | No zero-downtime deploy at v1 (mitigated: trip wire documented for v2 migration) |
| `@socket.io/redis-adapter` (Valkey) + Caddy sticky sessions at v1 | Multi-instance ready day 1 | Valkey pub-sub on every cross-instance event = N×M traffic; sticky sessions add directive complexity; premature for B2B SaaS v1 |
| Separate WS server processes | Process isolation | Operational doubling; cross-process state coordination via Valkey anyway |

## Decision

Chosen: **Socket.io with `@nestjs/platform-socket.io` (forced `transports: ['websocket']`) for bi-directional + native `EventSource` over NestJS `@Sse` for one-way streams + TanStack Query polling for dashboards (default) + JWT cookie auth with Origin whitelist + per-tenant CASL `WsAbilityGuard` on every event + Last-Event-ID replay via Valkey streams + single-instance v1 with documented multi-instance trip wires + STOMP/SockJS ESLint-banned**, because:

1. **Choose Boring Technology framework rigorously applied** — Socket.io is the NestJS-segment boring incumbent for bi-directional real-time (`@nestjs/platform-socket.io` is the NestJS official adapter, ~17 KB gzipped client bundle is acceptable for authenticated app surfaces, rooms/namespaces/ack/reconnect built-in). Native `EventSource` is the browser-platform boring choice for SSE (zero deps, automatic `Last-Event-ID` reconnection, cookie auth automatic). NestJS `@Sse` is within-NestJS-ecosystem boring. TanStack Query polling is within-TQ-ecosystem boring.
2. **Glyph 2024 boundary-token reasoning correctly applied** — zero new ecosystem boundary crossed. No new transport library beyond Socket.io (already in OLS), no new SSE polyfill (drop fetch-event-source), no new multi-instance infrastructure at v1. v2 multi-instance reuses Valkey ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md)) via `@socket.io/redis-adapter` (Redis-protocol-compatible).
3. **Mandatory implementation properties**:
 - **Drop `@microsoft/fetch-event-source`** — cookie auth via Passport ([AgDR-0066](AgDR-0066-passport-as-the-auth-library.md)) makes native `EventSource` sufficient; the lib was an OLS-ism justified by Bearer-header auth, irrelevant for our cookie-based authentication
 - **`Last-Event-ID` replay mandatory v1** — without it, events silently lost on every SSE reconnect (single most-violated SSE invariant); implemented via Valkey streams per tenant + 60s replay window
 - **Origin check on WS handshake** — without it, CSRF: evil.com opens authenticated WS with user's cookie; Socket.io `allowRequest` whitelist Origin against tenant domains
 - **Per-tenant CASL inside every WS handler** — never trust client-sent `tenantId`; `WsAuthGuard` injects `socket.data.tenantId` at connect, `WsAbilityGuard` checks CASL on every `@SubscribeMessage`
 - **Force `transports: ['websocket']`** — drop Engine.IO polling fallback (universal WS since IE11 EOL 2022); 0.1% users behind ancient proxies = known-customer problem, not default-everyone tax
 - **Defer multi-instance to v2** with documented trip wires — single VPS handles 5-10k concurrent WS; B2B SaaS v1 likely <500
4. **Production-grade refinements cover the rest**: NestJS `@Sse` backpressure (`bufferTime` + drop + queue cap), HTTP/2 multiplexing on Caddy (lifts HTTP/1.1 6-connection limit), iOS Safari `visibilitychange` (clean-close-on-background pattern), token expiry mid-connection (re-validate per privileged event OR periodic re-auth message — never silent HTTP refresh), reconnect thundering herd (Socket.io built-in jitter; ban native WS path partly because reconnect logic must be reimplemented), trace correlation (`connection_id` UUID at handshake → AsyncLocalStorage → Pino logs per [AgDR-0128](AgDR-0128-pino-as-logging-stack.md)), audit selectivity (only auth-failure + privileged events).
5. **OLS production continuity** — backend already runs `@nestjs/websockets` + `@nestjs/platform-socket.io` v11 + Socket.io v4.8 in production. Frontend uses `socket.io-client`. Paved road inherits validated pattern with explicit Last-Event-ID + Origin check + WS-only transport + multi-instance trip wire additions.
6. **OLS legacy cleanup explicitly forbidden** — `@stomp/stompjs` + `sockjs-client` were OLS hold-overs from a JVM-era pattern; ESLint `no-restricted-imports` ban in paved-road template. OLS to remove in next maintenance pass.
7. **Linear's lesson applied** — TanStack Query polling 5s is genuinely simpler for B2B dashboards than push; reserve push for sub-second-required flows.
8. **AI tooling alignment** — Claude/v0/ChatGPT default to Socket.io for NestJS bi-di real-time; SSE for one-way is the textbook 2026 pattern.
9. **Zero McKinley innovation token spent** — strict within-ecosystem boring choice across all 6 sub-decisions.
10. **Eliminations**: **Raw `@nestjs/platform-ws`** rejected (reinvent rooms/acks/reconnect); **uWebSockets.js** rejected (4th McKinley token, separate C++ runtime); **`partysocket`/custom WS clients** rejected (force rebuilding Socket.io protocol); **`@microsoft/fetch-event-source`** rejected (over-prescribed for cookie-auth); **JWT in query string** rejected (intermediary log leakage); **Socket.io polling fallback** rejected (dead weight in 2026); **Multi-instance + Redis adapter at v1** rejected (premature complexity); **STOMP / SockJS** forbidden (zero TS-Node value, JVM-era).
11. **Trade-offs accepted**: Socket.io single-maintainer bus factor (mitigated by minor pinning + Renovate watch); deferring multi-instance sacrifices zero-downtime deploy at v1 (mitigated by trip wires + Valkey infrastructure already in place); Socket.io ~17 KB gzipped client bundle (acceptable for authenticated B2B surfaces, native WS reinvention costs more in maintenance than the bundle saves).

## Consequences

### Backend (NestJS) real-time stack

- **Dependencies on every paved-road backend project**:
 - `@nestjs/websockets` (current stable v11+)
 - `@nestjs/platform-socket.io` (current stable v11+, minor-pinned to NestJS major)
 - `socket.io` v4.8+ (server)
 - `@socket.io/redis-adapter` (deferred to v2 multi-instance trip wire)
- **Gateway pattern**: separate gateway per concern (`ChatGateway`, `PresenceGateway`, `SignalingGateway`, `NotificationsSseController`); use namespaces for isolation (`/chat`, `/presence`, `/signaling`)
- **Force `transports: ['websocket']`** in `IoAdapter` configuration:
 ```ts
 const server = io.server;
 server.opts.transports = ['websocket']; // drop polling fallback
 ```
- **`@Sse` controller pattern** for one-way streams:
 ```ts
 @Get('notifications/stream')
 @UseGuards(JwtAuthGuard, ThrottlerGuard)
 @Sse()
 notifications(@CurrentUser() user: User, @Headers('last-event-id') lastEventId?: string) {
 return this.notifications.streamFor(user, lastEventId).pipe(
 bufferTime(100), // batch backpressure
 filter(buf => buf.length > 0),
 map(buf => ({ type: 'notifications', data: buf })),
 );
 }
 ```

### WS Authentication + Origin check

- **`WsAuthGuard`** at `handleConnection`:
 - Reuses Passport JWT strategy (cookie auto-sent by browser on handshake)
 - Validates JWT, populates `socket.data.user`, `socket.data.tenantId`, `socket.data.connectionId` (UUID)
- **Origin check (CRITICAL — CSRF mitigation)**:
 ```ts
 io.use((socket, next) => {
 const origin = socket.handshake.headers.origin;
 if (!ALLOWED_ORIGINS.includes(origin)) return next(new Error('Origin not allowed'));
 next;
 });
 ```
 `ALLOWED_ORIGINS` = production domain + tenant subdomains (env-configured)
- **Token expiry mid-connection**:
 - Re-validate JWT on every privileged event handler (cheap with symmetric HMAC) OR
 - Periodic re-auth message every 10min, disconnect on failure
 - **NEVER** silent HTTP refresh (client may not know it disconnected)
- **Disconnect on auth failure**: emit `{ type: 'auth_expired' }` then `socket.disconnect(true)`; client distinguishes from network drop and skips reconnect

### Per-event authorization (CASL)

- **`WsAbilityGuard`** runs on every `@SubscribeMessage` handler:
 ```ts
 @UseGuards(WsAuthGuard, WsAbilityGuard)
 @CheckWsPolicies((ab: AppAbility) => ab.can('create', 'Message'))
 @SubscribeMessage('chat.message.send')
 async sendMessage(@MessageBody dto: SendMessageDto, @ConnectedSocket socket: Socket) {
 // dto.tenantId NEVER trusted; use socket.data.tenantId
 //...
 }
 ```
- **Tenant scoping**: `socket.data.tenantId` set at connect by `WsAuthGuard`; every event handler asserts `payload.tenantId === socket.data.tenantId` (or omits client-sent tenantId entirely)
- **`permission.denied` audit emission** flows through the same NestJS exception filter as REST controllers ([AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md))

### SSE Last-Event-ID replay (CRITICAL)

- **Outbox pattern** via Valkey streams ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md)):
 - Backend writes events to Valkey stream `events:tenant:{tenantId}` with auto-generated stream IDs
 - SSE controller subscribes to the stream, emits to client with stream ID as `id:` field
 - On reconnect, browser auto-sends `Last-Event-ID: <last-id>` header
 - Backend reads from `events:tenant:{tenantId}` starting after `Last-Event-ID` and replays
 - Replay window: 60 seconds (Valkey stream `MAXLEN ~60s` of events)
- **Without Last-Event-ID replay** = silent event loss on every SSE reconnect = production bug class

### NestJS `@Sse` backpressure handling

- **Default** Observable doesn't handle slow clients → buffer in Node memory:
 ```ts
 notifications(...) {
 return source$.pipe(
 bufferTime(100), // batch into 100ms windows
 filter(buf => buf.length > 0),
 // drop if more than 50 windows queued (slow client backpressure)
 observeOn(asyncScheduler),
 );
 }
 ```
- **Per-client queue cap**: track `res.write` return values; if buffer fills, close connection with `503 Slow consumer`

### HTTP/2 multiplexing for SSE

- **Caddy enables H2 by default** over TLS — verify via `curl -I --http2 https://your-domain` <!-- # agdr-skip-url-check -->
- **Single SSE channel preferred**: multiplex all server-pushed event types onto ONE SSE stream with event-type discrimination (`event:` field) instead of opening 3+ separate `EventSource` instances
- **Reasoning**: HTTP/1.1 has 6-connection-per-origin limit → 3 SSE = browser stalls on parallel fetches; HTTP/2 lifts to ~100 streams but multiplexing onto one channel is still cheaper

### Frontend (React) real-time stack

- **Dependencies**: `socket.io-client` v4.8+ (matches server major)
- **NO `@microsoft/fetch-event-source`** — use native `EventSource`
- **Socket.io client config**:
 ```ts
 const socket = io(WS_ORIGIN, {
 transports: ['websocket'], // drop polling fallback
 withCredentials: true, // send httpOnly cookies
 autoConnect: false,
 reconnection: true, // built-in jitter backoff
 });
 ```
- **SSE client**:
 ```ts
 const eventSource = new EventSource('/api/notifications/stream', { withCredentials: true });
 eventSource.addEventListener('notifications', e => { /*... */ });
 ```
- **iOS Safari `visibilitychange`** (mandatory pattern):
 ```ts
 document.addEventListener('visibilitychange', () => {
 if (document.visibilityState === 'hidden') socket.disconnect();
 else socket.connect();
 });
 ```

### Heartbeat / keepalive

- **Socket.io defaults**: `pingInterval: 25000`, `pingTimeout: 20000` — DO NOT override
- **SSE keepalive comments**: backend emits `: keepalive\n\n` every 15 seconds to defeat Caddy/intermediary idle timeouts (default Caddy proxy idle ~2min)
 ```ts
 setInterval(() => res.write(': keepalive\n\n'), 15000);
 ```

### Frame size / file uploads

- **Socket.io `maxHttpBufferSize: 1MB`** default — sufficient for chat / signaling payloads
- **NEVER use WS for file uploads** — no resume on disconnect, no built-in chunking
- **File uploads** = HTTP multipart up to Caddy's `request_body max_size 52mb` ([AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md)); chunk-and-emit via Socket.io = anti-pattern
- **Large async work** = upload to SeaweedFS via HTTP, send WS event with reference URL

### Audit log integration ([AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md))

- **NOT audited** (volume too high / signal too low):
 - `websocket.connection.opened`
 - `websocket.connection.closed`
 - Heartbeats / pings
 - Presence updates / cursor moves
- **AUDITED**:
 - Auth-failure disconnects → `auth.session.revoked` (existing event)
 - Privileged event handlers → emit relevant audit event from handler (e.g., `chat.message.sent` for sensitive chats, `signaling.call.started`)

### Observability ([AgDR-0128](AgDR-0128-pino-as-logging-stack.md))

- **`connection_id` UUID** generated at handshake, stored in `socket.data.connectionId`
- **AsyncLocalStorage propagation**: connection_id injected into every Pino log line within that connection's event handlers
- **OTel `@opentelemetry/instrumentation-socket.io`** is community-maintained and lags — manual span creation in handlers is more reliable in 2026
- **Per-event spans**: each `@SubscribeMessage` wrapped in OTel span with `connection_id`, `event_name`, `tenant_id` attributes
- **Disconnect reasons**: log explicit reason (`client closed`, `server closed`, `auth_expired`, `idle_timeout`, `network_drop`)

### Multi-instance scaling — DEFERRED to v2 (documented trip wires)

- **v1 = single instance** (no `@socket.io/redis-adapter`, no Caddy sticky sessions)
- **Trip wires (any one triggers v2 migration)**:
 - Sustained >5k concurrent WS connections, OR
 - p95 event-loop lag >100ms during peak, OR
 - VPS vertical scaling exhausted (OVH VPS Comfort/Elite > €100/mo), OR
 - Zero-downtime deploy requirement (multiple instances behind LB)
- **v2 migration path**:
 - Add `@socket.io/redis-adapter` pointed at existing Valkey ([AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md))
 - Caddy `reverse_proxy { lb_policy cookie }` or `lb_policy client_ip_hash` for sticky sessions (HTTP-polling fallback affinity; pure-WS doesn't strictly need but turning off creates 400 during upgrade)
 - SSE multi-instance: stateless per-connection; each instance subscribes to own Valkey pub/sub channel, fans out to local clients
- **Worker → WS fanout pattern (already designed for v2)**:
 - BullMQ worker `XADD events:tenant:{id}` to Valkey stream
 - WS instances `XREAD BLOCK` on stream and fan out to local sockets matching tenant
 - Same Valkey stream serves both Last-Event-ID replay AND multi-instance fanout

### ESLint enforcement

- **Forbid STOMP/SockJS** in `.eslintrc`:
 ```json
 "no-restricted-imports": ["error", {
 "paths": [
 { "name": "@stomp/stompjs", "message": "Use Socket.io. STOMP is JVM-era." },
 { "name": "sockjs-client", "message": "Use Socket.io. SockJS is pre-WebSocket-era polyfill, obsolete since 2020." }
 ]
 }]
 ```
- **Forbid raw WS file uploads**: lint rule against passing `ArrayBuffer`/`File`/`Blob` larger than 1KB through Socket.io emit (use HTTP multipart instead)

### CI / migration safety

- **Smoke test** in CI: spin up backend, connect Socket.io client, send/receive events, verify Origin check denies unauthorized origins
- **SSE reconnect test**: simulate disconnect mid-stream, verify Last-Event-ID replay delivers missed events
- **OLS legacy removal task**: file issue in OLS to remove `@stomp/stompjs` + `sockjs-client` in next maintenance pass

### Re-evaluation triggers

- **Socket.io maintenance stalls** (no release for 6+ months AND no fork takes over)
- **WebTransport reaches universal browser support + standard library** (currently 2026: Chromium-only stable, Firefox/Safari behind flags) → consider for video-heavy use cases
- **Yjs/Liveblocks integration needed** (collaborative editing) → separate AgDR for that decision
- **Trip wires hit** (>5k concurrent / event loop lag / vertical scale exhausted / zero-downtime requirement) → adopt v2 multi-instance migration

### Migration path if superseded

- Socket.io → raw WebSocket: significant rewrite (rooms, acks, reconnect must be reimplemented); avoid unless universal driver
- SSE → WebSocket for notifications: codemod feasible (replace `EventSource` with Socket.io `socket.on('notifications',...)`), but loses HTTP/2 multiplexing
- Backend pattern stays NestJS-native: framework swap = different scope

## Baseline & Deviations

**Baseline:** [NestJS WebSockets Gateways](https://docs.nestjs.com/websockets/gateways) + [NestJS Server-Sent Events](https://docs.nestjs.com/techniques/server-sent-events) + [Socket.io documentation](https://socket.io/docs/v4/) + [MDN EventSource API](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260423000332/https://docs.nestjs.com/websockets/gateways
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Transports | Socket.io defaults to polling + WebSocket upgrade dance for legacy browser support | Force `transports: ['websocket']` (drop polling fallback) on server + client | Universal WS support since IE11 EOL 2022; polling fallback = ~17 KB gzipped dead weight + sticky-session need; known-customer exception for ancient proxies, not default-everyone tax |
| Origin validation | Socket.io docs treat Origin allowance via `cors` option; no warning that cookie-auth WS is CSRF-vulnerable across origins | Mandatory Socket.io `allowRequest` Origin whitelist against tenant domains | Browsers send cookies on `wss://` upgrades from any origin; SameSite=Strict alone insufficient — explicit allowlist required for CSRF protection |
| SSE replay | NestJS `@Sse` docs return Observable; MDN documents `Last-Event-ID` header on reconnect but server-side replay is operator responsibility | Mandatory `Last-Event-ID` replay via Valkey streams (`events:tenant:{id}`) with 60s replay window | Without server replay, events are silently lost on every SSE reconnect — single most-violated SSE invariant in production |
| SSE client lib | shadcn-of-realtime ecosystem documents both native `EventSource` and `@microsoft/fetch-event-source` | Mandatory native `EventSource`; ESLint ban on `@microsoft/fetch-event-source` | Cookie auth (Passport AgDR-0066) is auto-sent on SSE GET; fetch-event-source was an OLS-era Bearer-header artifact, unnecessary on the paved road |
| Per-event authorization | NestJS Guards documented at connection level | Mandatory `WsAbilityGuard` running CASL on every `@SubscribeMessage` handler using `socket.data.tenantId` (set at connect, never trust client payload) | Long-lived connections mean authz can change mid-session; per-event CASL is the only safe pattern |
| Multi-instance scaling | Socket.io docs recommend `@socket.io/redis-adapter` for horizontal scale | Single instance at v1 with documented trip wires (>5k concurrent, p95 event-loop lag >100ms, vertical exhausted, zero-downtime requirement) | Single VPS Node handles 5-10k concurrent WS; B2B SaaS v1 likely <500; Valkey adapter + Caddy sticky sessions at v1 = complexity without benefit |
| iOS Safari background tabs | Socket.io docs do not address visibility-driven reconnection | Mandatory `visibilitychange` listener pattern: disconnect on hidden, reconnect on visible | iOS Safari kills background WebSocket within 30s; clean disconnect avoids zombie connections + reconnect storms |

## Artifacts

- This AgDR
- NestJS WebSockets Gateways docs: <https://docs.nestjs.com/websockets/gateways>
- NestJS Server-Sent Events docs: <https://docs.nestjs.com/techniques/server-sent-events>
- Socket.io official site: <https://socket.io>
- Socket.io GitHub (MIT): <https://github.com/socketio/socket.io>
- @nestjs/platform-socket.io: <https://www.npmjs.com/package/@nestjs/platform-socket.io>
- Socket.io middlewares (auth + Origin): <https://socket.io/docs/v4/middlewares/>
- Socket.io with JWT how-to: <https://socket.io/how-to/use-with-jwt>
- Socket.io Redis adapter (Valkey-compatible): <https://socket.io/docs/v4/redis-adapter/>
- @socket.io/redis-adapter on npm: <https://www.npmjs.com/package/@socket.io/redis-adapter>
- MDN EventSource API: <https://developer.mozilla.org/en-US/docs/Web/API/EventSource>
- WebSocket vs SSE comparison: <https://websocket.org/comparisons/sse/>
- Socket.io vs ws vs uWebSockets.js 2026: <https://www.pkgpulse.com/guides/socketio-vs-ws-vs-uwebsockets-websocket-servers-nodejs-2026>
- Caddy reverse_proxy directive (lb_policy): <https://caddyserver.com/docs/caddyfile/directives/reverse_proxy>
- Linear sync engine — polling+delta over WS: <https://linear.app/blog/scaling-the-linear-sync-engine>
- Discord scaling story (per-node WS limits): <https://discord.com/blog/how-discord-handles-two-and-half-million-concurrent-voice-users>
- LogRocket — Fetch Event Source in React (lib comparison): <https://blog.logrocket.com/using-fetch-event-source-server-sent-events-react/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related decisions: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19 frontend), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS — gateway pattern), [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md) (Passport — JWT cookie auto-sent on handshake), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy — H2 default + WS upgrade transparent + sticky sessions for v2), [AgDR-0091](AgDR-0091-valkey-as-in-memory-store.md) (Valkey — Last-Event-ID replay streams + v2 Redis adapter target), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (BullMQ — outbox pattern via Valkey stream + worker→WS fanout), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) (throttler — WS connection rate limit), [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query — polling default for dashboards), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice + boundary-token framework), [AgDR-0128](AgDR-0128-pino-as-logging-stack.md) (Pino — connection_id correlation via AsyncLocalStorage), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (audit — auth-failure + privileged events only), [AgDR-0135](AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL — WsAbilityGuard per event)
- OLS reference: OLS lines 45-46, 81 — OLS uses `socket.io-client ^4.8.3` + `@nestjs/websockets` ^11.1.19 + `@nestjs/platform-socket.io` ^11.1.19 + `socket.io` ^4.8.3 (chat + video-call gateways) AND notifications SSE stream `GET /api/v1/notifications/stream`. Legacy `@stomp/stompjs` ^7.3.0 + `sockjs-client` ^1.6.1 coexist but backend only exposes Socket.io — paved road forbids both via ESLint, OLS to remove in maintenance pass.
