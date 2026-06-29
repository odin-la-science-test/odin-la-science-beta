---
id: AgDR-LOCAL-0014
timestamp: 2026-05-29T00:00:04Z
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
    config: apps/web/src/features/video-call/hooks/use-video-call.ts
---

# Real-time communication stack — WebRTC mesh (≤4 peers, Google public STUN) for video-call + WebSocket (Socket.io) for chat + separate presence signal

> In the context of OLS "temps réel natif" pitch, facing mesh-vs-SFU for video-call, I decided WebRTC mesh ≤4 peers + Google public STUN + Socket.io chat + separate presence, accepting the ≤4 cap.

## Context

- OLS marketing pitch ([`docs/explanation/avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §6) explicitly differentiates on **"temps réel natif"** — *"Messagerie, notifications, presence utilisateur — la collaboration est dans l'ADN de la plateforme, pas un plugin ajoute apres coup. WebSocket + SSE permettent de savoir qui est connecte, qui travaille sur quoi, en temps reel."* The realtime stack is load-bearing for the positioning.
- Three realtime concerns ship today:
  - **Chat** (Socket.io WebSocket — backend [`apps/api/src/modules/messaging/messaging.gateway.ts`](../../../apps/api/src/modules/messaging/messaging.gateway.ts), frontend module `chat`).
  - **Video-call** (WebRTC peer-to-peer with Socket.io signaling — [`apps/web/src/features/video-call/hooks/use-video-call.ts`](../../../apps/web/src/features/video-call/hooks/use-video-call.ts), backend [`video-call.gateway.ts`](../../../apps/api/src/modules/video-call/video-call.gateway.ts)).
  - **Presence** (separate signal — [`apps/api/src/modules/presence/`](../../../apps/api/src/modules/presence)).
- Current OLS video-call config ([`use-video-call.ts:30-32`](../../../apps/web/src/features/video-call/hooks/use-video-call.ts)):
  ```typescript
  const RTC_CONFIG: RTCConfiguration = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  };
  ```
  - **Google public STUN**: `stun.l.google.com:19302` (no TURN, no SFU, no MCU).
  - **Mesh topology**: `pcsRef: Map<peerId, RTCPeerConnection>` — one PeerConnection per remote peer (N peers ⇒ N²-N connections total).
- Industry baseline for multi-party WebRTC topology trade-off (bloggeek.me — Tsahi Levent-Levi, WebRTC industry analyst):
  - **Mesh** — *"no server overhead but scales poorly… usually falls short of offering any meaningful media quality and starts breaking from 4 users or more"*. Vendors using mesh are *"limited at best"*.
  - **Mixing (MCU)** — *"high compute cost on the server side, but easy on the user devices"*.
  - **Routing (SFU)** — *"reduces computational cost on the server side while maintaining client-side flexibility… the popular and cost effective choice"*. **SFU is the industry standard for >4 peers.**
- WebRTC NAT traversal trio: *"ICE, STUN and TURN are the NAT traversal techniques used to connect to remote peers"* ([Wikipedia: WebRTC](https://en.wikipedia.org/wiki/WebRTC)). STUN suffices when both peers have routable connectivity. TURN relays when STUN fails (corporate firewalls, symmetric NAT). OLS skips TURN MVP — works for ~90% of real-world peers; the remaining ~10% will see "couldn't connect" — trip-wire (a).
- Socket.io is the canonical OLS realtime transport ([AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)) for both chat and WebRTC signaling.
- The paved road has [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) on Socket.io+SSE realtime stack but does not prescribe a WebRTC topology choice. Confirmed gap via `grep -i "webrtc|mesh|sfu|stun|turn" docs/agdr/` in spr.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — WebRTC mesh ≤4 peers + Google public STUN + Socket.io chat + separate presence signal (chosen — current implementation, formalised)** | Zero media-server infrastructure (no SFU to operate, scale, monitor); zero media-server cost; works trivially out-of-box for the academic-lab use case (PI + 3 students = 4 peers is the modal call); peer-to-peer = no central recording bottleneck (privacy / sovereignty by default — no media data transits OLS servers); Google STUN free + stable (>15 years uptime); composes with [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) Socket.io for the signaling channel + chat; presence as separate signal preserves the per-domain bounded-context per [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) | Hard cap at ≈4 peers per industry consensus ("mesh starts breaking from 4 users or more"); ~10% of users behind symmetric NAT will fail to connect without TURN (trip-wire a); scale-up to 5+ peer use cases (lab seminars, defense meetings) requires SFU pivot (trip-wire b) |
| B — SFU from day 1 (mediasoup / Jitsi / LiveKit / Janus) | Scales to 50+ peers; industry standard; SVC + simulcast for bandwidth optimization; recording-capable | Operational complexity (deploy + scale + monitor the SFU); server cost grows with concurrent users; cloud-managed SFU (Daily.co, Twilio) = SaaS dependency + per-minute pricing; self-hosted SFU = capacity planning; premature for academic-lab modal call size (≤4 peers) |
| C — MCU (Multipoint Control Unit) — server-side composition | Easy client (one stream in, one stream out); legacy enterprise pattern | High server CPU cost (transcoding all streams); single point of failure; flat-out obsolete vs SFU |
| D — External video service (Zoom / Google Meet / Jitsi Meet) — embed iframe | Vendor-managed; scalability solved; familiar UX | External dependency = sovereignty break ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique); Zoom/Meet free tier has limits; loses the unified-platform pitch; lab privacy exposure to vendor |
| E — Chat as separate stack (Mattermost, Rocket.Chat, Matrix embedded) | Mature chat infrastructure | Same sovereignty issue + integration overhead; OLS chat is already SocketIO-based ([AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)) so duplication is moot |

## Decision

Chosen: **Option A — WebRTC mesh ≤4 peers + Google public STUN + Socket.io for chat + presence as separate signal**, because:

1. **Mesh fits the modal academic-lab call size**: a PI + 3 students/postdocs = 4 peers is the typical seminar / lab-meeting call. The industry-acknowledged mesh ceiling (*"starts breaking from 4 users or more"* — [bloggeek.me](https://bloggeek.me/webrtc-multiparty-architectures/)) is exactly OLS's MVP cap.

2. **Zero media-server infrastructure**: SFU (Option B) imposes operational complexity (deploy + scale + monitor the media server) that OLS doesn't justify pre-launch. The 4 associates ([CLAUDE.local.md](../../../CLAUDE.local.md) "Profil PO") + 0 production users today + academic-lab modal call size → mesh is right-sized. Trip-wire (b) reserves the SFU pivot.

3. **Google public STUN is the boring choice**: `stun.l.google.com:19302` has been the de-facto industry-standard public STUN endpoint for 15+ years. No infrastructure to operate. Production-grade SaaS (Discord, Slack, early Zoom) used it. TURN relay deferred (trip-wire a) — accept ~10% connection failure rate for academic-network use case (most academic networks expose routable IPv6 + IPv4 STUN works).

4. **Sovereignty preserved**: peer-to-peer = media stays on peer machines; no central transit through OLS servers. Aligns with OLS positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique — *"Self-hosted sur des serveurs europeens"*). Compare Option D: Zoom would see all OLS users' lab calls.

5. **Privacy by default**: no recording infrastructure server-side; recording (if needed) is per-peer client-side. Mesh = privacy posture for free.

6. **Separate presence signal**: presence is decoupled from chat / video — composes with [LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) bounded-context principle. Presence pings don't pollute chat WS traffic.

7. **Composes with [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)**: Socket.io provides both the chat transport AND the WebRTC signaling channel. One realtime transport for both — operational simplicity.

8. **Override mechanism**: paved-road has AgDR-0096 on Socket.io but no WebRTC topology decision. This AgDR-LOCAL is **net-new** per [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md). The ≤4 cap is OLS-specific (modal lab call size); generic SaaS would invest in SFU.

9. **Boring choice (0 McKinley innovation tokens)**: mesh + public STUN is the textbook minimal-viable WebRTC stack. SFU pivot is the textbook scale-up path.

10. **`standard-adoption` synthesis kind**: this AgDR adopts the WebRTC mesh + STUN pattern verbatim, and the bloggeek.me-documented industry-standard mesh-then-SFU evolution path.

## Consequences

### Canonical config

[`apps/web/src/features/video-call/hooks/use-video-call.ts:30-32`](../../../apps/web/src/features/video-call/hooks/use-video-call.ts) is the source of truth for the WebRTC config (verification_config):

```typescript
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};
```

When TURN lands (trip-wire a), add a TURN entry with credentials.

### Stack composition

| Concern | Transport | Backend gateway | Frontend |
|---|---|---|---|
| Chat | Socket.io WebSocket (per [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)) | [`messaging.gateway.ts`](../../../apps/api/src/modules/messaging/messaging.gateway.ts) | `chat` module ([LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md) `useChatStream`) |
| Video signaling | Socket.io WebSocket | [`video-call.gateway.ts`](../../../apps/api/src/modules/video-call/video-call.gateway.ts) | `video-call` module |
| Video media | WebRTC peer-to-peer (mesh, N² connections) | None server-side | `use-video-call.ts` per-peer `RTCPeerConnection` |
| NAT traversal | Google public STUN | None (Google) | `RTC_CONFIG.iceServers` |
| Presence | Separate signal | [`presence.service.ts`](../../../apps/api/src/modules/presence/presence.service.ts) | Per-module activity-bar / status indicators |

### Hard cap

- **Mesh cap = 4 peers** (PI + 3 others typical). Beyond 4, audio/video quality degrades sharply per bloggeek.me consensus.
- The frontend enforces the cap by refusing to accept a 5th participant (UI shows "Call full — max 4 participants").

### Trip-wires (must re-evaluate before / when these change)

- **(a) TURN relay needed for symmetric-NAT peers** — **CROSSED (#635, 2026-06-18).** STUN-only connectivity failed for the ~10% of peers behind symmetric NAT / restrictive firewalls (the trip-wire fired on a real call-failure report, ahead of the ~15% telemetry threshold). Resolved with **self-hosted [coturn](https://github.com/coturn/coturn)** — paid cloud TURN (Twilio ~$0.40/GB) is ruled out by the `free-self-host` + EU-sovereignty posture. Implemented as **ephemeral HMAC credentials** (coturn `use-auth-secret` REST scheme, draft-uberti-behave-turn-rest): the backend `GET /turn-credentials` mints a short-lived `username=<expiry>:<userId>` / `credential=base64(HMAC-SHA1(secret, username))` pair (the raw `static-auth-secret` never leaves the server, AgDR-0163); `use-video-call.ts` fetches it per call and merges a TURN entry into `RTC_CONFIG.iceServers`, keeping a **STUN-only fallback** so calls never block. **Sovereignty wording updated:** a TURN relay forwards **DTLS-SRTP ciphertext** (coturn is an RFC 5766 L3/L4 relay — it cannot decrypt or record), so the "no central recording bottleneck" property holds; the Option-A pro "no media data transits OLS servers" softens to *"encrypted relay, no server-side decrypt/record, only for the symmetric-NAT minority that can't connect directly"* (E2E DTLS-SRTP survives the relay — trip-wire (j) reasoning). coturn compose + UFW ports + the shared secret are **PO-gated prod-deploy steps** (runbook [`turn-coturn-deploy`](../../runbooks/turn-coturn-deploy.md)).
- **(b) SFU pivot for >4 peer calls**: when a recurring use case requires 5+ peers (lab seminars, thesis defenses), pivot to a SFU. Open-source self-hosted options ranked by OLS sovereignty fit: [mediasoup](https://mediasoup.org/) (Node.js, ISC, OLS stack compatible), [LiveKit](https://livekit.io/) (Go, Apache-2.0, OSS+cloud), [Jitsi Videobridge](https://jitsi.org/) (Java, Apache-2.0, used at scale). Mesh stays as a fallback for ≤4 calls. Update `RTC_CONFIG` + per-peer connection logic.
- **(c) Recording**: today no recording (privacy by default). If recording becomes a product requirement (regulated study session audit), pair recording with an SFU pivot (server-side recording is the standard SFU feature) — not feasible peer-to-peer at quality.
- **(d) Screen-sharing**: today not implemented. Adding screen-sharing in mesh is straightforward (`getDisplayMedia` + add tracks to existing PeerConnections) — does not require SFU. Trip-wire if shipped.
- **(e) Mobile WebRTC quirks**: today desktop-first. Mobile WebRTC has stricter codec / camera handling; test on actual mobile devices before launching mobile WebRTC.
- **(f) Bandwidth control**: mesh = each peer uploads N-1 streams (up to 3 in 4-peer call). On slow connections, this fails. Add per-peer bitrate adaptation (`RTCRtpSender.setParameters` with maxBitrate) when telemetry shows bandwidth-constrained sessions.
- **(g) Google STUN dependency**: Google could deprecate `stun.l.google.com:19302` (unlikely but possible). Have a fallback: [Cloudflare STUN](https://developers.cloudflare.com/calls/) (free, similar SLA) or self-hosted coturn-as-STUN (paired with TURN trip-wire a).
- **(h) Presence reliability**: today presence pings via WebSocket. If presence accuracy is mission-critical (lab safety / oncall), add a dead-man-switch mechanism (server-side timeout if no presence ping in 60s → user shown offline).
- **(i) Echo / quality issues**: mesh = each peer renders N-1 audio tracks. Browser echo cancellation handles 2-peer easily but degrades at 3-4. Test + tune; if quality complaints land, consider an SFU pivot earlier than the peer-count threshold.
- **(j) E2E encryption**: WebRTC mesh = peer-to-peer with DTLS-SRTP encryption (browser-default). E2EE is already built-in for mesh (no SFU = no decrypt-encrypt middleman). If pivoting to SFU (trip-wire b), preserve E2EE via Insertable Streams API (extra work).

## Baseline & Deviations

**Baseline:** [bloggeek.me — WebRTC multiparty architectures (Tsahi Levent-Levi, WebRTC industry analyst)](https://bloggeek.me/webrtc-multiparty-architectures/) — **Accessed:** 2026-05-28
**Archived:** https://web.archive.org/web/2026/https://bloggeek.me/webrtc-multiparty-architectures/
**SourceTier:** independent-press
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Topology | bloggeek.me: SFU is *"the popular and cost effective choice"* for production multiparty | OLS v1: mesh capped at ≤4 peers | OLS modal call = ≤4 peers (academic lab meeting); SFU's operational + cost overhead unjustified pre-launch. Trip-wire (b) pivots when 5+ peer demand materialises |
| NAT traversal | bloggeek.me / industry: STUN + TURN both deployed | OLS v1: STUN only (no TURN) | TURN infrastructure cost vs ~10% connection-failure-rate cost — academic networks largely STUN-friendly. Trip-wire (a) adds TURN when failure rate justifies |
| Media server | Industry: deploy SFU (mediasoup / LiveKit / Jitsi) | OLS v1: no media server | Zero-infra MVP; aligns with sovereignty positioning ([`avantages-concurrentiels.md`](../../explanation/avantages-concurrentiels.md) §technique). Trip-wire (b) for SFU |
| Recording | Industry SFU: server-side recording | OLS v1: no recording | Privacy by default; trip-wire (c) for regulated use cases |
| Signaling | Industry: any signaling protocol (SIP, XMPP, WebSocket, etc.) — WebRTC spec is signaling-agnostic | OLS: Socket.io WebSocket (same transport as chat per [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md)) | One realtime stack for both chat + signaling = operational simplicity |

## Artifacts

- This AgDR
- [bloggeek.me — WebRTC multiparty architectures (Tsahi Levent-Levi)](https://bloggeek.me/webrtc-multiparty-architectures/) — independent-press SourceTier — primary baseline (mesh vs SFU vs MCU industry consensus + ≤4 mesh ceiling)
- [Wikipedia — WebRTC](https://en.wikipedia.org/wiki/WebRTC) — community-repo SourceTier — RTCPeerConnection + STUN/TURN/ICE overview
- [W3C WebRTC 1.0 Specification](https://www.w3.org/TR/webrtc/) — standards-body SourceTier — WebRTC normative reference
- [Google Public STUN — stun.l.google.com:19302](https://stunprotocol.org/) — vendor-docs SourceTier — public STUN server documentation
- [mediasoup — SFU library (Node.js)](https://mediasoup.org/) — vendor-docs SourceTier — trip-wire (b) primary SFU candidate
- [LiveKit — OSS+cloud SFU (Go)](https://livekit.io/) — vendor-docs SourceTier — trip-wire (b) alternative SFU
- [Jitsi Videobridge — SFU (Java)](https://jitsi.org/jitsi-videobridge/) — vendor-docs SourceTier — trip-wire (b) alternative SFU
- [coturn — open-source TURN server](https://github.com/coturn/coturn) — community-repo SourceTier — trip-wire (a) primary TURN candidate
- Code surface this AgDR governs:
  - [`apps/web/src/features/video-call/hooks/use-video-call.ts`](../../../apps/web/src/features/video-call/hooks/use-video-call.ts) — canonical config (verification_config); RTC_CONFIG + mesh logic
  - [`apps/api/src/modules/video-call/video-call.gateway.ts`](../../../apps/api/src/modules/video-call/video-call.gateway.ts) — Socket.io signaling gateway
  - [`apps/api/src/modules/messaging/messaging.gateway.ts`](../../../apps/api/src/modules/messaging/messaging.gateway.ts) — chat WebSocket gateway
  - [`apps/api/src/modules/presence/presence.service.ts`](../../../apps/api/src/modules/presence/presence.service.ts) — presence signal
- Related AgDRs:
  - [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) — LOCAL override mechanism
  - [AgDR-0096](../AgDR-0096-socketio-sse-as-realtime-stack.md) — Socket.io realtime transport (chat + WebRTC signaling)
  - [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) — video-call + chat + presence are registered modules
  - [AgDR-LOCAL-0012](AgDR-LOCAL-0012-inter-module-spi-contract.md) — presence as separate signal (bounded context)
  - [AgDR-LOCAL-0013](AgDR-LOCAL-0013-notification-provider-per-module.md) — chat / video-call notification providers consume this stack