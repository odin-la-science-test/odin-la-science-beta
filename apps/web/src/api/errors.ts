import { isRecord } from '@/lib/utils';

/**
 * API error types
 */
export type ApiErrorType =
  | 'NETWORK_ERROR' // Server unreachable / no connection
  | 'TIMEOUT' // Request timed out
  | 'SERVER_ERROR' // 500+ error
  | 'VALIDATION_ERROR' // 400 error
  | 'UNAUTHORIZED' // 401 error
  | 'FORBIDDEN' // 403 error
  | 'NOT_FOUND' // 404 error
  | 'RATE_LIMITED' // 429 error
  | 'UNKNOWN'; // Other error

const RETRYABLE_TYPES: ApiErrorType[] = ['NETWORK_ERROR', 'TIMEOUT', 'SERVER_ERROR'];

/**
 * Custom error class for API errors.
 * Provides typed and consistent error handling throughout the application.
 *
 * AgDR-0052: the frontend client is native `fetch` (no more axios) — `ApiError`
 * therefore carries the parsed response body (`problem`, RFC 9457 problem+json) and the
 * `status`, where the old version wrapped an `AxiosError`.
 */
export class ApiError extends Error {
  public readonly type: ApiErrorType;
  public readonly status?: number;
  /** Parsed response body (problem+json or raw JSON). `undefined` on network/timeout error. */
  public readonly problem: unknown;
  public readonly isRetryable: boolean;

  constructor(
    type: ApiErrorType,
    message: string,
    options: { status?: number; problem?: unknown } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.type = type;
    this.status = options.status;
    this.problem = options.problem;
    this.isRetryable = RETRYABLE_TYPES.includes(type);

    // Maintain the correct stack trace
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /**
   * Checks whether this is a network error (server unreachable)
   */
  get isNetworkError(): boolean {
    return this.type === 'NETWORK_ERROR' || this.type === 'TIMEOUT';
  }

  /**
   * Checks whether this is a server error (500+)
   */
  get isServerError(): boolean {
    return this.type === 'SERVER_ERROR';
  }

  /**
   * RFC 9457 extension member — the typed, locale-stable error code the backend
   * emits (e.g. `resource.not_found`), or undefined. Lets the UI translate by
   * code instead of echoing raw server English (AgDR-0079 §6).
   */
  get code(): string | undefined {
    return isRecord(this.problem) && typeof this.problem.code === 'string'
      ? this.problem.code
      : undefined;
  }

  /**
   * RFC 9457 extension member — the request trace id, for support/correlation
   * (AgDR-0079 §8), or undefined.
   */
  get traceId(): string | undefined {
    return isRecord(this.problem) && typeof this.problem.traceId === 'string'
      ? this.problem.traceId
      : undefined;
  }

  /**
   * Creates an ApiError from a non-OK fetch response and its already-parsed body.
   */
  static fromResponse(status: number, problem: unknown, statusText = ''): ApiError {
    const type = errorTypeForStatus(status);
    const message = extractProblemMessage(problem) ?? (statusText || `HTTP ${status}`);
    return new ApiError(type, message, { status, problem });
  }

  /**
   * Creates an ApiError from a thrown fetch failure (network TypeError / timeout DOMException).
   */
  static fromCause(cause: unknown): ApiError {
    const type: ApiErrorType = isTimeoutCause(cause) ? 'TIMEOUT' : 'NETWORK_ERROR';
    const message = cause instanceof Error ? cause.message : 'Network error';
    return new ApiError(type, message);
  }
}

/**
 * Maps an HTTP status to the taxonomic error type.
 */
export function errorTypeForStatus(status: number): ApiErrorType {
  switch (true) {
    case status === 401:
      return 'UNAUTHORIZED';
    case status === 403:
      return 'FORBIDDEN';
    case status === 404:
      return 'NOT_FOUND';
    case status === 429:
      return 'RATE_LIMITED';
    case status === 400:
    case status === 422:
      return 'VALIDATION_ERROR';
    case status >= 500:
      return 'SERVER_ERROR';
    default:
      return 'UNKNOWN';
  }
}

/**
 * A fetch timeout (`AbortSignal.timeout`) aborts with a `DOMException` named
 * `TimeoutError`; a caller cancellation (`AbortController`) gives `AbortError`.
 */
export function isTimeoutCause(cause: unknown): boolean {
  return cause instanceof DOMException && cause.name === 'TimeoutError';
}

/**
 * Extracts the error message from the response body (ProblemDetails RFC 9457: detail > message).
 */
export function extractProblemMessage(problem: unknown): string | undefined {
  if (!isRecord(problem)) return undefined;
  if (typeof problem.detail === 'string') return problem.detail;
  if (typeof problem.message === 'string') return problem.message;
  return undefined;
}

/**
 * Returns the detail message of an ApiError if available, otherwise undefined
 */
export function getApiErrorDetail(error: unknown): string | undefined {
  if (isApiError(error) && error.message) return error.message;
  return undefined;
}

/**
 * Type guard to check whether an error is an ApiError
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Type guard to check whether this is a network error
 */
export function isNetworkError(error: unknown): boolean {
  return isApiError(error) && error.isNetworkError;
}
