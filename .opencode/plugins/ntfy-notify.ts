// AgDR-0170 — Push notifications to self-hosted ntfy.sh for ambiguous-decision points.
//
// Wired to permission.asked (canonical ambiguous-decision surface per AgDR-0162) and
// session.error (mechanical failure surface). session.idle is opt-in via NTFY_NOTIFY_ON_IDLE=1
// to avoid notification fatigue (UX research cited in AgDR-0168).
//
// Configuration via environment:
//   NTFY_URL              — base URL of self-hosted ntfy server (required, e.g. https://ntfy.example.com) <!-- # agdr-skip-url-check -->
//   NTFY_TOPIC            — per-dev topic (required, e.g. dev-gabriel)
//   NTFY_TOKEN            — bearer token from ntfy access-control (recommended)
//   NTFY_NOTIFY_ON_IDLE   — "1" to enable session.idle pushes (default: off)
//   PILOT_URL             — if set, push notifications include a Click action to this URL so tapping
//                           the notification on the phone opens the AgDR-0171 piloting session directly
//
// All emissions are best-effort: fetch().catch() swallows network failures so the agent
// loop is never blocked by notification infrastructure. Notification is observability, not correctness.

const NTFY_URL = process.env.NTFY_URL;
const NTFY_TOPIC = process.env.NTFY_TOPIC;
const NTFY_TOKEN = process.env.NTFY_TOKEN;
const PILOT_URL = process.env.PILOT_URL;
const NOTIFY_ON_IDLE = process.env.NTFY_NOTIFY_ON_IDLE === '1';

async function post(
  title: string,
  body: string,
  priority: 'default' | 'high' = 'default',
): Promise<void> {
  if (!NTFY_URL || !NTFY_TOPIC) return;
  await fetch(`${NTFY_URL}/${NTFY_TOPIC}`, {
    method: 'POST',
    headers: {
      Title: title,
      Priority: priority,
      ...(NTFY_TOKEN ? { Authorization: `Bearer ${NTFY_TOKEN}` } : {}),
      ...(PILOT_URL ? { Click: PILOT_URL } : {}),
    },
    body,
  }).catch(() => {
    /* best-effort: never block the agent loop on notification failure */
  });
}

export const NtfyNotifyPlugin = async () => ({
  'permission.asked': async (input: { tool?: string; reason?: string }) => {
    await post(
      'opencode: permission needed',
      `Tool=${input?.tool ?? '?'} reason=${input?.reason ?? '?'} — tap to open piloting session.`,
      'high',
    );
  },
  'session.error': async (input: { error?: unknown }) => {
    await post('opencode: session error', String(input?.error ?? 'unknown error'), 'high');
  },
  ...(NOTIFY_ON_IDLE
    ? {
        'session.idle': async (input: { sessionID?: string }) => {
          await post('opencode: task idle', `Session ${input?.sessionID ?? '?'} idle.`);
        },
      }
    : {}),
});
