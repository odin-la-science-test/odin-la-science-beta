import { useTranslation } from 'react-i18next';

import { type ApiErrorType, isApiError } from '@/api/errors';
import { logger } from '@/lib/logger';
import { isRecord } from '@/lib/utils';

export interface ApiErrorInfo {
  message: string;
  isNetwork: boolean;
  isTimeout: boolean;
  isServerError: boolean;
  isRetryable: boolean;
  status?: number;
}

/**
 * Reads an explicit display-message object (NOT an Error/ApiError): an
 * already-localized string the caller wants shown verbatim — e.g. the login page
 * mapping the `oauth_failed` query param to its own i18n message (AgDR-0241 pattern
 * 3: the OAuth-failure alert must show the accurate SSO remedy, never the
 * credentials fallback). Safe to display because it is a caller-controlled
 * translated string, not a raw server/Error message. Returns `undefined` for
 * anything that is an Error/ApiError or carries no usable message.
 */
function readExplicitMessage(error: unknown): ApiErrorInfo | undefined {
  if (isApiError(error) || error instanceof Error || !isRecord(error)) return undefined;
  const explicit = error.message;
  if (typeof explicit !== 'string' || explicit.length === 0) return undefined;
  return {
    message: explicit,
    isNetwork: false,
    isTimeout: false,
    isServerError: false,
    isRetryable: false,
  };
}

/**
 * Hook to extract and format API error messages.
 * Uses the ApiError class for typed error handling.
 */
export function useApiError() {
  const { t } = useTranslation();

  // Explicit mapping keeps i18n extraction and TS safety without a long switch
  const errorTranslators: Record<ApiErrorType, () => string> = {
    NETWORK_ERROR: () => t('errors.networkError'),
    TIMEOUT: () => t('errors.timeout'),
    SERVER_ERROR: () => t('errors.serverError'),
    VALIDATION_ERROR: () => t('errors.validationError'),
    UNAUTHORIZED: () => t('errors.unauthorized'),
    FORBIDDEN: () => t('errors.forbidden'),
    NOT_FOUND: () => t('errors.notFound'),
    RATE_LIMITED: () => t('errors.rateLimited'),
    UNKNOWN: () => t('errors.unknown'),
  };

  const translateErrorType = (type: ApiErrorType) =>
    (errorTranslators[type] || errorTranslators.UNKNOWN)();

  // 400/422 (validation) messages: the backend detail is displayed directly.
  // Validation messages come from our own backend (NestJS class-validator)
  // and do not reveal sensitive information about account existence or internal state.
  // Exception: 401 errors remain generic (anti-enumeration).
  //
  // Specific 400 messages allowlisted for direct display on other error types.
  // Never add messages that reveal account existence or a sensitive internal state.
  // The backend emits a single-language (FR) string; map it to an i18n key so the
  // message is rendered in the active frontend locale (AgDR-LOCAL-0015 FR+EN scope).
  // A full fix is a backend contract change (return error codes/keys); this is the
  // frontend-only mitigation for the two known allowlisted strings.
  const SAFE_BACKEND_MESSAGE_KEYS = new Map<string, string>([
    ['Email invalide', 'errors.emailInvalid'],
    ["Ce compte n'utilise pas de mot de passe local", 'errors.noLocalPassword'],
  ]);

  const getErrorInfo = (error: unknown, fallbackKey = 'errors.unknown'): ApiErrorInfo => {
    if (!error) {
      return {
        message: '',
        isNetwork: false,
        isTimeout: false,
        isServerError: false,
        isRetryable: false,
      };
    }

    // Explicit, caller-supplied display message (e.g. the OAuth-failure path) — see
    // readExplicitMessage. Checked before the ApiError/Error branches.
    const explicit = readExplicitMessage(error);
    if (explicit) return explicit;

    // If it is an ApiError (standard case after refactoring)
    if (isApiError(error)) {
      const hasStringMessage = typeof error.message === 'string' && error.message.length > 0;
      // Allowlisted 400 → localized via its i18n key; generic VALIDATION_ERROR
      // detail is still shown raw (single-language until the backend sends codes).
      const allowlistedKey = hasStringMessage
        ? SAFE_BACKEND_MESSAGE_KEYS.get(error.message)
        : undefined;
      let fromBackend: string | undefined;
      if (error.status === 400 && allowlistedKey) {
        fromBackend = t(allowlistedKey);
      } else if (error.type === 'VALIDATION_ERROR' && hasStringMessage) {
        fromBackend = error.message;
      }

      // For 401, use the fallbackKey if provided for a contextual message
      // (e.g. "Invalid credentials" on the login page vs "Unauthorised" elsewhere)
      const message =
        fromBackend ??
        (error.type === 'UNAUTHORIZED' && fallbackKey !== 'errors.unknown'
          ? t(fallbackKey)
          : translateErrorType(error.type));

      return {
        message,
        isNetwork: error.type === 'NETWORK_ERROR',
        isTimeout: error.type === 'TIMEOUT',
        isServerError: error.isServerError,
        isRetryable: error.isRetryable,
        status: error.status,
      };
    }

    // Fallback for non-API errors — never expose the raw message
    if (error instanceof Error) {
      logger.error('[ApiError] Non-API error:', error.message);
    }
    return {
      message: t(fallbackKey),
      isNetwork: false,
      isTimeout: false,
      isServerError: false,
      isRetryable: false,
    };
  };

  return { getErrorInfo };
}
