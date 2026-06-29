import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import * as Sentry from '@sentry/react';

import { isRecord } from '@/lib/utils';

import App from './App';

// Self-hosted Inter Variable (AgDR-0040) — registers @font-face 'Inter Variable'.
import '@fontsource-variable/inter';
import './index.css';

// ─── Sentry / GlitchTip ────────────────────────────────────────────────
// Initialised before render to capture all errors.
// The DSN is configured via VITE_SENTRY_DSN (empty = Sentry disabled).

/** Sensitive fields that must never be sent to GlitchTip (#225, #227) */
const SENSITIVE_FIELDS = [
  'password',
  'currentPassword',
  'newPassword',
  'mfaCode',
  'totpSecret',
  'secret',
];

const REDACTED = '[Filtered]';

/** A field name is sensitive if it contains any SENSITIVE_FIELDS token (case-insensitive). */
function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  return SENSITIVE_FIELDS.some((field) => lower.includes(field.toLowerCase()));
}

/**
 * Recursively redact sensitive values at ANY depth — a credential nested one level
 * deeper (`data.credentials.password`, arrays of objects, …) must not slip through
 * the shallow own-key check (OWASP ASVS 7.1.1: do not log credentials). Bounded
 * depth guards against pathological/cyclic payloads.
 */
function deepSanitize(value: unknown, depth = 0): unknown {
  if (depth > 8) return value;
  if (Array.isArray(value)) {
    return value.map((item) => deepSanitize(item, depth + 1));
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      out[key] = isSensitiveKey(key) ? REDACTED : deepSanitize(val, depth + 1);
    }
    return out;
  }
  return value;
}

/** Chat route URLs — events on these routes are ignored (#227) */
const CHAT_ROUTE_PATTERNS = [/\/chat/, /\/conversations/, /\/messages/];

/**
 * Filters Sentry/GlitchTip events to prevent secret leakage.
 * - Recursively removes sensitive fields from request.data, extra and breadcrumbs
 * - Redacts sensitive fields surfaced inside exception messages
 * - Ignores events originating from chat routes (user messages)
 */
function beforeSend(event: Sentry.ErrorEvent): Sentry.ErrorEvent | null {
  // #227 — Ignore events from the chat area (message content is potentially sensitive)
  const url = event.request?.url ?? '';
  if (CHAT_ROUTE_PATTERNS.some((pattern) => pattern.test(url))) {
    return null;
  }

  // #225 — Purge sensitive fields from request.data (request body), nested included
  if (event.request && isRecord(event.request.data)) {
    event.request.data = deepSanitize(event.request.data);
  }

  // #225 — Purge sensitive fields from extra (supplementary data), nested included
  if (event.extra && typeof event.extra === 'object') {
    event.extra = deepSanitize(event.extra) as Record<string, unknown>;
  }

  // ASVS 7.1.1 — breadcrumbs (console/fetch) can carry credentials in their data
  if (Array.isArray(event.breadcrumbs)) {
    event.breadcrumbs = event.breadcrumbs.map((crumb) =>
      crumb.data ? { ...crumb, data: deepSanitize(crumb.data) as Record<string, unknown> } : crumb,
    );
  }

  // ASVS 7.1.1 — exception messages may embed user input; redact `field=value` and
  // `"field":"value"` shapes for the known sensitive field names.
  if (event.exception?.values) {
    const fieldsPattern = SENSITIVE_FIELDS.join('|');
    const redactRe = new RegExp(`("?(?:${fieldsPattern})"?\\s*[:=]\\s*"?)[^"\\s,}]+`, 'gi');
    for (const exceptionValue of event.exception.values) {
      if (typeof exceptionValue.value === 'string') {
        exceptionValue.value = exceptionValue.value.replace(redactRe, `$1${REDACTED}`);
      }
    }
  }

  return event;
}

const dsn = import.meta.env.VITE_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE, // 'development' | 'production'
    release: import.meta.env.VITE_APP_VERSION || 'dev',
    // GlitchTip does not support BrowserSession or performance transactions
    integrations: (defaults) =>
      defaults.filter((i) => !['BrowserSession', 'BrowserTracing'].includes(i.name)),
    tracesSampleRate: 0,
    sendDefaultPii: false,
    beforeSend,
  });
}

// ─── Render ─────────────────────────────────────────────────────────────

createRoot(document.getElementById('root')!, {
  // React 19 error hooks — captures errors that React handles internally
  // Without this, those errors are silently lost
  // Source: Sentry React 19 docs (sentry.io/changelog/react-19-support/)
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
