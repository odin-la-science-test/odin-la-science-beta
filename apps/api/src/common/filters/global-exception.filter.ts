import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { ZodError } from 'zod';

import { ERROR_CODES, type ErrorCode } from '../errors/error-codes';
import { mapPrismaError } from '../errors/prisma-error-map';
import { isStorageFailure } from '../storage/storage-unavailable.exception';
import { isRecord } from '../type-guards';

/**
 * RFC 9457 Problem Details + AgDR-0079 extensions.
 * Adds a machine-readable `code` from the canonical ERROR_CODES registry and an
 * OTel `traceId` (falls back to 'unknown' until an OTel SDK is wired). `title`
 * is the stable registry title; `detail` carries the specific human-readable
 * message. OLS keeps `detail` + `timestamp` as RFC 9457 extension members so the
 * existing error contract (frontend, pact) stays backward-compatible.
 * Content-Type: application/problem+json. No stack trace exposed.
 */
interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string | string[] | Record<string, unknown>;
  instance: string;
  timestamp: string;
  code: ErrorCode;
  traceId: string;
  params?: Record<string, unknown>;
  [key: string]: unknown;
}

// Fallback status -> canonical code for exceptions that don't carry a registry
// code yet (per-exception codes are an AgDR-0079 §2 follow-on). Keeps `code`
// consistent with the HTTP status instead of defaulting everything to 500.
const STATUS_CODE_FALLBACK: Record<number, ErrorCode> = {
  400: 'validation.schema',
  401: 'auth.invalid_credentials',
  402: 'payment.card_declined',
  403: 'authorization.role_insufficient',
  404: 'resource.not_found',
  405: 'request.method_not_allowed',
  409: 'conflict.unique_violation',
  410: 'resource.deleted',
  413: 'request.payload_too_large',
  415: 'request.unsupported_media_type',
  422: 'validation.schema',
  429: 'rate_limit.exceeded',
  // A bare 503 is "Service Unavailable", not specifically a DB outage. Mapping it
  // to the DB-specific code mislabelled a Redis/object-store outage or an
  // intentionally-disabled feature as "database unavailable" (#724, #736). Use the
  // generic code; DB connectivity failures are mapped to the DB code precisely via
  // mapPrismaError (P1001/P1002), and a feature kill-switch sets feature.disabled.
  503: 'infra.service_unavailable',
  504: 'infra.upstream_timeout',
};

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && value in ERROR_CODES;
}

// Express body-parser (`raw-body`) rejects an over-limit request body with an
// error that is NOT a NestJS HttpException — it carries `type: 'entity.too.large'`
// and `statusCode: 413`. Without this detection it fell through to the catch-all →
// HTTP 500, and because the body-parser runs as Express middleware the failure
// happens BEFORE the route's guards, so the 500 was reachable unauthenticated
// (#728). Returns the 413 Problem Details mapping (RFC 9110 §15.5.14) when it
// matches, else null so resolveError continues with the remaining branches.
function resolvePayloadTooLargeError(
  exception: unknown,
): { status: number; code: ErrorCode; detail: string; extra: Record<string, unknown> } | null {
  const matches =
    isRecord(exception) &&
    (exception.type === 'entity.too.large' ||
      exception.statusCode === 413 ||
      exception.name === 'PayloadTooLargeError');
  return matches
    ? {
        status: HttpStatus.PAYLOAD_TOO_LARGE,
        code: 'request.payload_too_large',
        detail: 'Request payload too large',
        extra: {},
      }
    : null;
}

function codeForStatus(status: number): ErrorCode {
  return STATUS_CODE_FALLBACK[status] ?? 'infra.unexpected';
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(
    @InjectPinoLogger(GlobalExceptionFilter.name)
    private readonly logger: PinoLogger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const timestamp = new Date().toISOString().replace(/\.\d+Z$/, '');
    const path = request?.url ?? '';
    const traceId = trace.getActiveSpan()?.spanContext().traceId ?? 'unknown';

    const { status, code, detail, extra, params } = this.resolveError(exception);
    const title = ERROR_CODES[code].title;

    // Logging (server-side only, never exposed in the response).
    const logContext = `${request?.method ?? ''} ${path}`;
    const logMsg = `[${status}] ${logContext} (${code}, trace=${traceId}) — ${this.stringify(detail)}`;
    if (status >= 500) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(logMsg, stack);
    } else {
      this.logger.warn(logMsg);
    }

    // RFC 9457 Problem Details (+ AgDR-0079 code/traceId, OLS detail/timestamp).
    const apiDomain = process.env.API_DOMAIN ?? 'odinlascience.fr';
    const body: ProblemDetails = {
      type: `https://${apiDomain}/problems/${code.replace(/\./g, '-')}`,
      title,
      status,
      detail,
      instance: path,
      timestamp,
      code,
      traceId,
      ...(params ? { params } : {}),
      ...extra,
    };

    void response.status(status).header('Content-Type', 'application/problem+json').send(body);
  }

  private resolveError(exception: unknown): {
    status: number;
    code: ErrorCode;
    detail: ProblemDetails['detail'];
    extra: Record<string, unknown>;
    params?: Record<string, unknown>;
  } {
    if (exception instanceof ZodError) {
      return {
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        code: 'validation.schema',
        detail: 'Validation failed',
        extra: {},
        params: {
          issues: exception.issues.map((i) => ({
            path: i.path.join('.'),
            code: i.code,
            message: i.message,
          })),
        },
      };
    }
    if (exception instanceof HttpException) {
      return this.resolveHttpException(exception);
    }
    const payloadTooLarge = resolvePayloadTooLargeError(exception);
    if (payloadTooLarge) return payloadTooLarge;
    return this.resolveNonHttpError(exception);
  }

  /** Prisma errors, raw storage-layer failures, and the generic 500 fallback. */
  private resolveNonHttpError(exception: unknown): {
    status: number;
    code: ErrorCode;
    detail: ProblemDetails['detail'];
    extra: Record<string, unknown>;
  } {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return { ...this.resolveKnownPrismaError(exception), extra: {} };
    }
    if (
      exception instanceof Prisma.PrismaClientValidationError ||
      exception instanceof Prisma.PrismaClientUnknownRequestError ||
      exception instanceof Prisma.PrismaClientRustPanicError ||
      exception instanceof Prisma.PrismaClientInitializationError
    ) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        code: 'infra.unexpected',
        detail: 'Database error',
        extra: {},
      };
    }
    // Defence-in-depth: a raw storage-layer failure (S3 auth/availability error,
    // node connection error, or an opossum open-circuit) that reached the filter
    // untyped is a dependency outage, not a server bug — degrade to 503 instead
    // of leaking infra.unexpected 500. The storage boundary (MinioService) maps
    // these to StorageUnavailableException first; this catches anything missed.
    if (isStorageFailure(exception)) {
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'infra.storage_unavailable',
        detail: 'Object storage is temporarily unavailable',
        extra: {},
      };
    }
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'infra.unexpected',
      detail: 'Internal server error',
      extra: {},
    };
  }

  private resolveHttpException(exception: HttpException): {
    status: number;
    code: ErrorCode;
    detail: ProblemDetails['detail'];
    extra: Record<string, unknown>;
  } {
    const status = exception.getStatus();
    const res = exception.getResponse();
    let detail: ProblemDetails['detail'] = this.statusText(status);
    let code = codeForStatus(status);
    let extra: Record<string, unknown> = {};

    if (typeof res === 'string') {
      detail = res;
    } else if (isRecord(res)) {
      const message = res.message;
      if (typeof message === 'string' || isRecord(message)) {
        detail = message;
      } else if (Array.isArray(message)) {
        detail = message.filter((m): m is string => typeof m === 'string');
      }
      // An explicit registry code on the exception response wins over the
      // status fallback (lets domain exceptions opt into a precise code).
      if (isErrorCode(res.code)) code = res.code;
      const { message: _m, error: _e, statusCode: _s, code: _c, ...rest } = res;
      extra = rest;
    }
    return { status, code, detail, extra };
  }

  private resolveKnownPrismaError(exception: Prisma.PrismaClientKnownRequestError): {
    status: number;
    code: ErrorCode;
    detail: string;
  } {
    const { status, code } = mapPrismaError(exception);
    let detail = 'Database error';
    if (exception.code === 'P2002') {
      const rawTarget = exception.meta?.target;
      let target: string | string[] = 'field';
      if (typeof rawTarget === 'string') {
        target = rawTarget;
      } else if (Array.isArray(rawTarget)) {
        target = rawTarget.filter((t): t is string => typeof t === 'string');
      }
      detail = `Unique constraint violation on ${Array.isArray(target) ? target.join(', ') : target}`;
    } else if (exception.code === 'P2025') {
      detail = 'Record not found';
    }
    return { status, code, detail };
  }

  private statusText(status: number): string {
    const map: Record<number, string> = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      405: 'Method Not Allowed',
      409: 'Conflict',
      413: 'Payload Too Large',
      415: 'Unsupported Media Type',
      422: 'Unprocessable Entity',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable',
    };
    return map[status] ?? 'Error';
  }

  private stringify(value: unknown): string {
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
}
