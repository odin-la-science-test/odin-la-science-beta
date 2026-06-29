import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Thrown at the object-storage boundary ({@link MinioService}) when the
 * S3-compatible backend (SeaweedFS in staging/prod, MinIO in dev — AgDR-0090)
 * fails for a reason that is a *dependency* outage, not a server bug: an S3
 * auth/availability error (`NoSuchBucket`, `AccessDenied`, `InvalidAccessKeyId`,
 * `SignatureDoesNotMatch`, …), a node connection error (`ECONNREFUSED` /
 * `ETIMEDOUT` / `ENOTFOUND`), or the circuit-breaker firing open (`EOPENBREAKER`).
 *
 * Carries the canonical `infra.storage_unavailable` registry code (AgDR-0079) so
 * {@link GlobalExceptionFilter} renders it as a 503 Service Unavailable
 * ProblemDetails (RFC 9457) instead of leaking a raw `infra.unexpected` 500. A
 * 503 tells the client "the store is down, retry later" — the correct semantic
 * for a degraded dependency.
 */
export class StorageUnavailableException extends HttpException {
  constructor(cause?: unknown) {
    super(
      {
        message: 'Object storage is temporarily unavailable',
        code: 'infra.storage_unavailable',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
      { cause: cause instanceof Error ? cause : undefined },
    );
  }
}

/**
 * Error `.code` values that signal an object-storage dependency failure (as
 * opposed to a client/logic error). Covers the `minio`/S3 client (`S3Error.code`
 * from the S3 wire `<Code>`), node socket errors, and the opossum open-circuit
 * / timeout sentinels. `NoSuchBucket` is intentionally NOT here: writes recover
 * from it via lazy bucket-ensure (see {@link MinioService}); only if that
 * recovery itself fails does it surface as a storage outage.
 */
const STORAGE_FAILURE_CODES: ReadonlySet<string> = new Set([
  // S3 auth / availability (SeaweedFS + MinIO speak the same wire codes)
  'AccessDenied',
  'InvalidAccessKeyId',
  'SignatureDoesNotMatch',
  'SlowDown',
  'ServiceUnavailable',
  'InternalError',
  // node connection errors from the storage socket
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EHOSTUNREACH',
  // opossum circuit-breaker: open circuit + per-call timeout
  'EOPENBREAKER',
]);

/**
 * True when `error` looks like an object-storage dependency failure that should
 * degrade to 503 rather than a 500. Matches on the structural `.code` property
 * (set by the `minio` SDK, node, and opossum) — no message string-sniffing.
 */
export function isStorageFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && STORAGE_FAILURE_CODES.has(code);
}

/** True when an S3 error indicates the target bucket does not exist. */
export function isNoSuchBucket(error: unknown): boolean {
  return error instanceof Error && (error as { code?: unknown }).code === 'NoSuchBucket';
}
