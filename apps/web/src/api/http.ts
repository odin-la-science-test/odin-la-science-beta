import { logger } from '@/lib/logger';
import { queryClient } from '@/lib/query-client';
// Import the specific store, not the @/stores barrel: the HTTP client is a
// foundational module and importing the barrel pulls in every store (several of
// which import this client), forming dependency cycles (no-circular, AgDR-0023).
import { useAuthStore } from '@/stores/auth-store';

import { ApiError } from './errors';

// ═══════════════════════════════════════════════════════════════════════════
// HTTP CLIENT — native fetch (AgDR-0052: native fetch frontend, zero axios)
//
// Preserves the interceptor behaviours the app relies on (httpOnly auth cookies,
// single-flight 401 refresh-and-retry, transient network/5xx retry with backoff,
// ApiError taxonomy) on top of the platform `fetch` — no axios in the bundle.
// The minimal `zodFetch` template (templates/.../lib/apiClient.ts) is too thin for
// an app with auth-refresh; this is the boring zero-dependency fetch wrapper a real
// app needs (the AgDR's `ky` trip-wire acknowledges richer clients are legitimate).
// ═══════════════════════════════════════════════════════════════════════════

const DEFAULT_TIMEOUT = 15_000; // 15 seconds
const MAX_RETRIES = 2;
const RETRY_DELAY = 1_000; // 1 second
const API_PREFIX = '/api/v1';

/** Request options (superset of fetch, axios-style for direct consumers). */
export interface RequestConfig {
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  responseType?: 'json' | 'blob';
  /** Request body for methods with no explicit body argument (e.g. `delete`). */
  data?: unknown;
  /** Does NOT perform the refresh+redirect on 401 (auth / public endpoints). */
  skipAuthRedirect?: boolean;
  /** Disables automatic network/5xx retry. */
  skipErrorTransform?: boolean;
  timeout?: number;
}

/** Axios-style response: `{ data, status }` (consumers read `.data` / `.status`). */
export interface ApiResponse<T> {
  data: T;
  status: number;
}

/** Delay before retry (exponential backoff). */
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Mutex to prevent concurrent refreshes.
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Query values are primitives in practice; serialise anything else as JSON so the
// string conversion is always meaningful (never '[object Object]').
function paramToString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }
  return JSON.stringify(value);
}

function buildUrl(path: string, params?: Record<string, unknown>): string {
  if (!params) return path;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    qs.append(key, paramToString(value));
  }
  const query = qs.toString();
  return query ? `${path}?${query}` : path;
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function parseBody<T>(response: Response, responseType: 'json' | 'blob'): Promise<T> {
  if (response.status === 204 || response.status === 205) return undefined as T;
  if (responseType === 'blob') return (await response.blob()) as T;
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

function logTransportError(error: ApiError, method: string | undefined, url: string): void {
  if (error.type === 'SERVER_ERROR' || error.type === 'NETWORK_ERROR' || error.type === 'TIMEOUT') {
    logger.error(`[API] ${error.type}: ${method?.toUpperCase()} ${url}`, error);
  }
}

interface CoreOpts {
  skipAuthRedirect?: boolean;
  skipErrorTransform?: boolean;
  responseType?: 'json' | 'blob';
  timeout?: number;
}

/** Mutexed refresh: only one concurrent refresh, subsequent requests wait for the same one. */
async function refreshOnce(): Promise<boolean> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshPromise = tryRefreshToken().finally(() => {
      isRefreshing = false;
      refreshPromise = null;
    });
  }
  return refreshPromise ?? tryRefreshToken();
}

/** Hard logout: clears the React Query cache + the auth store, then redirects to
 * /login, preserving the current route in `?next=` so the user returns there
 * after re-auth (AgDR-0079 §8 layer 1). */
function forceLogout(): void {
  queryClient.clear();
  useAuthStore.getState().logout();
  const current = window.location.pathname + window.location.search;
  const onLogin = window.location.pathname === '/login';
  window.location.href =
    onLogin || current === '/' ? '/login' : `/login?next=${encodeURIComponent(current)}`;
}

// RFC 9110 §9.2.2: only idempotent methods may be auto-retried. A POST/PATCH that
// timed out or got a 5xx may have already executed server-side, so an automatic
// re-send would duplicate the side effect (double create/message/upload).
const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']);

function isRetryableAttempt(
  error: ApiError,
  skipErrorTransform: boolean,
  attempts: number,
  method: string | undefined,
): boolean {
  const idempotent = IDEMPOTENT_METHODS.has((method ?? 'GET').toUpperCase());
  return idempotent && error.isRetryable && !skipErrorTransform && attempts < MAX_RETRIES;
}

/** Handles a 401: attempts ONE refresh (unless already retried), otherwise logs out. true ⇒ retry. */
async function handleUnauthorized(alreadyRetried: boolean): Promise<boolean> {
  if (!alreadyRetried && (await refreshOnce())) return true;
  forceLogout();
  return false;
}

type Attempt<T> = { ok: true; value: ApiResponse<T> } | { ok: false; error: ApiError };

/** Single fetch attempt: parsed success `{data,status}`, or ApiError (network/timeout/HTTP). */
async function singleAttempt<T>(
  url: string,
  init: RequestInit,
  headers: Headers,
  responseType: 'json' | 'blob',
  timeout: number,
  callerSignal: AbortSignal | undefined,
): Promise<Attempt<T>> {
  // Timeout via a CLEARABLE timer (not `AbortSignal.timeout`, which arms a handle
  // that lives the full `timeout` even after the request settles — leaving dangling
  // timers that delay test/process exit and trip vitest's hanging-process reporter).
  // Combined with the caller's signal (react-query cancellation) when present.
  const controller = new AbortController();
  const timer = setTimeout(
    () =>
      controller.abort(new DOMException(`Request timed out after ${timeout}ms`, 'TimeoutError')),
    timeout,
  );
  const signal = callerSignal
    ? AbortSignal.any([callerSignal, controller.signal])
    : controller.signal;

  try {
    let response: Response;
    try {
      response = await fetch(url, { ...init, headers, credentials: 'include', signal });
    } catch (cause) {
      // Cancellation initiated by the caller (react-query unmount) → propagate as-is.
      if (callerSignal?.aborted) throw cause;
      return { ok: false, error: ApiError.fromCause(cause) };
    }

    if (response.ok) {
      const data = await parseBody<T>(response, responseType);
      return { ok: true, value: { data, status: response.status } };
    }

    const rawBody = await response.text();
    const problem = rawBody ? safeJsonParse(rawBody) : undefined;
    return {
      ok: false,
      error: ApiError.fromResponse(response.status, problem, response.statusText),
    };
  } finally {
    clearTimeout(timer); // settle (ok/error) → clear the timer so no handle dangles
  }
}

/**
 * Client core: executes a fetch against a FINAL URL (already prefixed), with network/5xx
 * retry, mutexed 401 refresh-and-retry, and ApiError transform. Consumed by the
 * `api` wrapper (direct consumers) AND by the orval mutator (AgDR-0080).
 */
async function coreFetch<T>(
  url: string,
  init: RequestInit,
  opts: CoreOpts = {},
): Promise<ApiResponse<T>> {
  const {
    skipAuthRedirect = false,
    skipErrorTransform = false,
    responseType = 'json',
    timeout = DEFAULT_TIMEOUT,
  } = opts;
  const callerSignal = init.signal ?? undefined;

  // FormData: let the browser set the Content-Type (with the multipart boundary).
  const headers = new Headers(init.headers);
  if (init.body instanceof FormData) headers.delete('Content-Type');

  let netAttempts = 0;
  let authRetried = false;

  for (;;) {
    const attempt = await singleAttempt<T>(url, init, headers, responseType, timeout, callerSignal);
    if (attempt.ok) return attempt.value;
    const apiError = attempt.error;

    if (isRetryableAttempt(apiError, skipErrorTransform, netAttempts, init.method)) {
      await delay(RETRY_DELAY * 2 ** netAttempts);
      netAttempts += 1;
      continue;
    }

    if (apiError.type === 'UNAUTHORIZED' && !skipAuthRedirect) {
      const retry = await handleUnauthorized(authRetried);
      authRetried = true;
      if (retry) continue;
    }

    logTransportError(apiError, init.method, url);
    throw apiError;
  }
}

function buildInit(method: string, body: unknown, config: RequestConfig): RequestInit {
  const headers: Record<string, string> = { Accept: 'application/json', ...config.headers };
  let bodyInit: BodyInit | undefined;

  if (body instanceof FormData) {
    bodyInit = body; // Content-Type (boundary) managed in coreFetch.
  } else if (body !== undefined && body !== null) {
    bodyInit = JSON.stringify(body);
    headers['Content-Type'] ??= 'application/json';
  }

  return { method, headers, body: bodyInit, signal: config.signal };
}

/** Builds a client bound to a URL prefix, exposing an axios-style surface. */
function makeClient(prefix: string, baseConfig: RequestConfig = {}) {
  const call = <T>(
    method: string,
    path: string,
    body: unknown,
    config?: RequestConfig,
  ): Promise<ApiResponse<T>> => {
    const merged: RequestConfig = {
      ...baseConfig,
      ...config,
      headers: { ...baseConfig.headers, ...config?.headers },
    };
    const url = buildUrl(prefix + path, merged.params);
    const opts: CoreOpts = {
      skipAuthRedirect: merged.skipAuthRedirect,
      skipErrorTransform: merged.skipErrorTransform,
      responseType: merged.responseType,
      timeout: merged.timeout,
    };
    return coreFetch<T>(url, buildInit(method, body, merged), opts);
  };

  return {
    request: <T = unknown>(
      config: RequestConfig & { method: string; url: string; data?: unknown },
    ): Promise<ApiResponse<T>> =>
      call<T>(config.method.toUpperCase(), config.url, config.data, config),
    get: <T = unknown>(url: string, config?: RequestConfig) =>
      call<T>('GET', url, undefined, config),
    // axios convention: `delete(url, config)` carries the body in `config.data`.
    delete: <T = unknown>(url: string, config?: RequestConfig) =>
      call<T>('DELETE', url, config?.data, config),
    post: <T = unknown>(url: string, body?: unknown, config?: RequestConfig) =>
      call<T>('POST', url, body, config),
    put: <T = unknown>(url: string, body?: unknown, config?: RequestConfig) =>
      call<T>('PUT', url, body, config),
    patch: <T = unknown>(url: string, body?: unknown, config?: RequestConfig) =>
      call<T>('PATCH', url, body, config),
  };
}

/**
 * Axios-style config object — the shape the orval client (`httpClient: 'axios'`,
 * AgDR-0080) passes to the mutator. `url` is the FINAL full URL (`/api/v1/…`).
 */
export interface MutatorConfig {
  url: string;
  method: string;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  responseType?: 'json' | 'blob';
  /**
   * Per-request overrides passed as the orval mutator's optional second arg, for
   * slow/expensive endpoints (e.g. self-hosted LLM: a longer budget, no auto-retry
   * on a non-idempotent generation). Default timeout/retry apply when omitted.
   */
  timeout?: number;
  skipErrorTransform?: boolean;
  /**
   * Does NOT perform the refresh+redirect on 401 — for endpoints where a 401 is a
   * DOMAIN error (e.g. PUT /users/me/password returns 401 on a wrong *current*
   * password), not a session expiry. Without this, a routine recoverable validation
   * error would refresh-then-logout and eject the user (AgDR-0079).
   */
  skipAuthRedirect?: boolean;
}

/**
 * Executes a request from a config object (URL already complete) and returns the
 * UNWRAPPED body `T`. Entry point of the orval mutator — goes through the same `coreFetch`
 * (and therefore the same interceptors: 401 refresh, retry, ApiError) as the `api` client.
 */
export async function requestFromConfig<T>(config: MutatorConfig): Promise<T> {
  const url = buildUrl(config.url, config.params);
  const init = buildInit(config.method.toUpperCase(), config.data, {
    headers: config.headers,
    signal: config.signal,
  });
  const { data } = await coreFetch<T>(url, init, {
    responseType: config.responseType,
    timeout: config.timeout,
    skipErrorTransform: config.skipErrorTransform,
    skipAuthRedirect: config.skipAuthRedirect,
  });
  return data;
}

/**
 * Authenticated API client (prefix `/api/v1`). httpOnly cookies are sent
 * automatically (`credentials: include`).
 */
const api = makeClient(API_PREFIX);

/**
 * Client for PUBLIC endpoints (no 401 refresh/redirect) — e.g. the QuickShare
 * page accessible without authentication. Uses the versioned `/api/v1` prefix:
 * every controller is mounted under URI version 1 (AgDR-0077), so a bare `/api`
 * prefix 404s every public route in production.
 */
export const publicApi = makeClient(API_PREFIX, { skipAuthRedirect: true });

export default api;

// Re-export error utilities for easier importing
export * from './errors';
