import {
  ApiError,
  errorTypeForStatus,
  extractProblemMessage,
  isApiError,
  isNetworkError,
  isTimeoutCause,
} from './errors';

describe('errorTypeForStatus', () => {
  it('returns UNAUTHORIZED for 401', () => {
    expect(errorTypeForStatus(401)).toBe('UNAUTHORIZED');
  });

  it('returns FORBIDDEN for 403', () => {
    expect(errorTypeForStatus(403)).toBe('FORBIDDEN');
  });

  it('returns NOT_FOUND for 404', () => {
    expect(errorTypeForStatus(404)).toBe('NOT_FOUND');
  });

  it('returns RATE_LIMITED for 429', () => {
    expect(errorTypeForStatus(429)).toBe('RATE_LIMITED');
  });

  it('returns VALIDATION_ERROR for 400 and 422', () => {
    expect(errorTypeForStatus(400)).toBe('VALIDATION_ERROR');
    expect(errorTypeForStatus(422)).toBe('VALIDATION_ERROR');
  });

  it('returns SERVER_ERROR for 500 and 503', () => {
    expect(errorTypeForStatus(500)).toBe('SERVER_ERROR');
    expect(errorTypeForStatus(503)).toBe('SERVER_ERROR');
  });

  it('returns UNKNOWN for unrecognized status', () => {
    expect(errorTypeForStatus(418)).toBe('UNKNOWN');
  });
});

describe('extractProblemMessage', () => {
  it('extracts detail (RFC 9457) in priority', () => {
    expect(extractProblemMessage({ detail: 'Invalid email', message: 'ignored' })).toBe(
      'Invalid email',
    );
  });

  it('falls back to message', () => {
    expect(extractProblemMessage({ message: 'Invalid email' })).toBe('Invalid email');
  });

  it('returns undefined when no detail/message', () => {
    expect(extractProblemMessage({ error: 'Bad Request' })).toBeUndefined();
  });

  it('returns undefined for non-object body', () => {
    expect(extractProblemMessage('plain text')).toBeUndefined();
    expect(extractProblemMessage(undefined)).toBeUndefined();
  });
});

describe('isTimeoutCause', () => {
  it('returns true for a TimeoutError DOMException', () => {
    expect(isTimeoutCause(new DOMException('timed out', 'TimeoutError'))).toBe(true);
  });

  it('returns false for an AbortError (caller cancellation)', () => {
    expect(isTimeoutCause(new DOMException('aborted', 'AbortError'))).toBe(false);
  });

  it('returns false for a generic TypeError (network)', () => {
    expect(isTimeoutCause(new TypeError('Failed to fetch'))).toBe(false);
  });
});

describe('ApiError.fromResponse', () => {
  it('creates with correct type, status and message from problem body', () => {
    const apiError = ApiError.fromResponse(404, { message: 'Not found' });

    expect(apiError.type).toBe('NOT_FOUND');
    expect(apiError.status).toBe(404);
    expect(apiError.message).toBe('Not found');
    expect(apiError.name).toBe('ApiError');
    expect(apiError.problem).toEqual({ message: 'Not found' });
  });

  it('falls back to statusText then HTTP <status> when the body has no message', () => {
    expect(ApiError.fromResponse(404, {}, 'Not Found').message).toBe('Not Found');
    expect(ApiError.fromResponse(404, {}).message).toBe('HTTP 404');
  });

  it('is retryable for SERVER_ERROR', () => {
    expect(ApiError.fromResponse(500, {}).isRetryable).toBe(true);
  });

  it('is NOT retryable for UNAUTHORIZED or VALIDATION_ERROR', () => {
    expect(ApiError.fromResponse(401, {}).isRetryable).toBe(false);
    expect(ApiError.fromResponse(400, {}).isRetryable).toBe(false);
  });

  it('isServerError true for 5xx, false for 4xx', () => {
    expect(ApiError.fromResponse(502, {}).isServerError).toBe(true);
    expect(ApiError.fromResponse(400, {}).isServerError).toBe(false);
  });

  it('isNetworkError false for HTTP responses', () => {
    expect(ApiError.fromResponse(500, {}).isNetworkError).toBe(false);
  });
});

describe('ApiError.fromCause', () => {
  it('maps a TimeoutError DOMException to TIMEOUT (retryable, network)', () => {
    const error = ApiError.fromCause(new DOMException('timed out', 'TimeoutError'));
    expect(error.type).toBe('TIMEOUT');
    expect(error.isRetryable).toBe(true);
    expect(error.isNetworkError).toBe(true);
    expect(error.status).toBeUndefined();
  });

  it('maps a generic fetch failure to NETWORK_ERROR (retryable, network)', () => {
    const error = ApiError.fromCause(new TypeError('Failed to fetch'));
    expect(error.type).toBe('NETWORK_ERROR');
    expect(error.isRetryable).toBe(true);
    expect(error.isNetworkError).toBe(true);
  });
});

describe('isApiError', () => {
  it('returns true for ApiError instance', () => {
    expect(isApiError(ApiError.fromResponse(400, {}))).toBe(true);
  });

  it('returns false for a regular Error', () => {
    expect(isApiError(new Error('test'))).toBe(false);
  });

  it('returns false for null', () => {
    expect(isApiError(null)).toBe(false);
  });
});

describe('isNetworkError', () => {
  it('returns true for an ApiError with network type', () => {
    expect(isNetworkError(ApiError.fromCause(new TypeError('Failed to fetch')))).toBe(true);
  });

  it('returns false for a non-ApiError', () => {
    expect(isNetworkError(new Error('test'))).toBe(false);
  });
});
