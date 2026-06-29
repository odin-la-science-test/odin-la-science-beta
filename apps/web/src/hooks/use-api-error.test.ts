import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/api/errors';

import { useApiError } from './use-api-error';

// i18n stubbed to echo the key so we can assert which translation was chosen;
// logger stubbed so the non-API branch doesn't write noise.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));

function getInfo(error: unknown, fallbackKey?: string) {
  const { result } = renderHook(() => useApiError());
  return result.current.getErrorInfo(error, fallbackKey);
}

// AgDR-0111 coverage: getErrorInfo maps API/non-API errors to safe, translated
// display info. Asserts the deterministic branches (translation, safe-backend
// allowlist, 401 contextual fallback, non-API leak protection).
describe('useApiError / getErrorInfo', () => {
  it('returns empty, non-flagged info for a falsy error', () => {
    expect(getInfo(null)).toEqual({
      message: '',
      isNetwork: false,
      isTimeout: false,
      isServerError: false,
      isRetryable: false,
    });
  });

  it('translates the error type to its i18n key', () => {
    expect(getInfo(new ApiError('NETWORK_ERROR', 'x')).message).toBe('errors.networkError');
    expect(getInfo(new ApiError('TIMEOUT', 'x')).message).toBe('errors.timeout');
    expect(getInfo(new ApiError('FORBIDDEN', 'x', { status: 403 })).message).toBe(
      'errors.forbidden',
    );
    expect(getInfo(new ApiError('NOT_FOUND', 'x', { status: 404 })).message).toBe(
      'errors.notFound',
    );
    expect(getInfo(new ApiError('RATE_LIMITED', 'x', { status: 429 })).message).toBe(
      'errors.rateLimited',
    );
  });

  it('flags network / timeout and passes the status through', () => {
    const net = getInfo(new ApiError('NETWORK_ERROR', 'x'));
    expect(net.isNetwork).toBe(true);
    expect(net.isTimeout).toBe(false);

    const timeout = getInfo(new ApiError('TIMEOUT', 'x'));
    expect(timeout.isTimeout).toBe(true);

    expect(getInfo(new ApiError('SERVER_ERROR', 'x', { status: 503 })).status).toBe(503);
  });

  it('shows the backend message for a VALIDATION_ERROR', () => {
    expect(getInfo(new ApiError('VALIDATION_ERROR', 'Champ requis', { status: 422 })).message).toBe(
      'Champ requis',
    );
  });

  it('localizes an allowlisted 400 message via its i18n key but translates a non-allowlisted one', () => {
    // an allowlisted 400 (single-language backend string) is mapped to its i18n
    // key so it renders in the active locale, not the raw FR backend string
    expect(getInfo(new ApiError('UNKNOWN', 'Email invalide', { status: 400 })).message).toBe(
      'errors.emailInvalid',
    );
    // a 400 carrying a non-allowlisted message is NOT shown raw → translated
    expect(
      getInfo(new ApiError('UNKNOWN', 'user bob@x.com does not exist', { status: 400 })).message,
    ).toBe('errors.unknown');
  });

  it('uses the contextual fallbackKey for 401, else the generic unauthorized message', () => {
    expect(
      getInfo(new ApiError('UNAUTHORIZED', 'x', { status: 401 }), 'auth.invalidCredentials')
        .message,
    ).toBe('auth.invalidCredentials');
    expect(getInfo(new ApiError('UNAUTHORIZED', 'x', { status: 401 })).message).toBe(
      'errors.unauthorized',
    );
  });

  it('honors an explicit display-message object verbatim (OAuth-failure path, AgDR-0241)', () => {
    // The login page maps the `oauth_failed` query param to its own localized
    // message and passes it as `{ message }`; getErrorInfo must show it as-is and
    // NOT fall back to the credentials key, even when a fallbackKey is supplied.
    const info = getInfo({ message: 'auth.oauthError.oauth_failed' }, 'auth.loginFailed');
    expect(info.message).toBe('auth.oauthError.oauth_failed');
    expect(info.isRetryable).toBe(false);
  });

  it('ignores an explicit-message object with an empty/absent message (still falls back)', () => {
    expect(getInfo({ message: '' }, 'errors.unknown').message).toBe('errors.unknown');
    expect(getInfo({ foo: 'bar' }, 'errors.unknown').message).toBe('errors.unknown');
  });

  it('never leaks a raw non-API Error message; falls back to the key', () => {
    const info = getInfo(new Error('raw internal stack leak'), 'errors.unknown');
    expect(info.message).toBe('errors.unknown');
    expect(info.isNetwork).toBe(false);
    expect(info.isServerError).toBe(false);
  });
});
