import { expect, test } from '@playwright/test';

// ─────────────────────────────────────────────────────────────────────────────
// Video-call E2E — fake media
//
// Chromium runs with --use-fake-device-for-media-stream + --use-fake-ui-for-media-stream
// (playwright.config.ts), so getUserMedia returns a synthetic stream and cam/mic are
// auto-granted — no real devices. Canonical WebRTC test setup
// (https://webrtc.github.io/webrtc-org/testing/).
//
// SCOPE: this shared e2e harness mocks the backend via page.route() (see auth.spec.ts),
// so there is NO real signaling server and NO second peer. A true 2-peer call (offer/
// answer → RTCPeerConnection 'connected', remote tracks flowing) therefore CANNOT be
// asserted here — it needs a live backend (the /video-call socket.io gateway) and a
// second authenticated browser context (a heavier integration harness). What IS coverable
// headless: (1) getUserMedia yields a synthetic A/V stream; (2) the call UI renders on
// that local stream without a remote peer — startCall() sets status 'active' without
// awaiting a peer (use-video-call.ts), so CallWindow + its controls are reachable.
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Video call — fake media', () => {
  test('getUserMedia returns a synthetic audio+video stream (fake-device infra)', async ({
    page,
  }) => {
    await page.goto('/');
    const kinds = await page.evaluate(async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const trackKinds = stream
        .getTracks()
        .map((t) => t.kind)
        .sort();
      stream.getTracks().forEach((t) => t.stop());
      return trackKinds;
    });
    // If the fake-media flags regress, getUserMedia rejects (no device) and this fails —
    // it guards the e2e media capability the call UI depends on.
    expect(kinds).toEqual(['audio', 'video']);
  });

  // Full call-UI flow (start from a conversation → CallWindow with the local tile →
  // mute/camera toggle (aria-pressed) → minimize to the PiP card → maximize → end).
  // Needs: the chat conversation endpoints mocked (page.route) to reach the header call
  // button, plus a mocked /video-call socket.io. A real 2-peer media assertion needs a
  // live backend + a 2nd context. Unskip once that mock/harness is in place.
  test.fixme('call UI: start → CallWindow → mute → minimize/PiP → maximize → end', async () => {
    // 1. mock auth + shell (cf. auth.spec.ts) + chat conversations/members
    // 2. open a conversation, click the header call button (aria-label videoCall.start)
    // 3. expect CallWindow visible; local VideoTile shows the fake stream
    // 4. toggle mute → button aria-pressed flips (videoCall.mute ↔ videoCall.unmute)
    // 5. toggle minimize → PiP card; toggle back → expanded
    // 6. end call → CallWindow unmounts
  });
});
