import { type ArgumentsHost, BadRequestException, HttpException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import type { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';

import { StorageUnavailableException } from '../storage/storage-unavailable.exception';
import { GlobalExceptionFilter } from './global-exception.filter';

/**
 * Characterization tests for GlobalExceptionFilter — pins the RFC 9457 Problem
 * Details mapping after the AgDR-0079 adoption (centralized ERROR_CODES registry
 * + OTel traceId, layered on OLS's backward-compatible `detail`/`timestamp`).
 *
 * Contract: every error carries a canonical `code` (from ERROR_CODES, via the
 * Prisma map / ZodError / a status fallback), a stable registry `title`, the
 * specific message in `detail`, a `traceId` ('unknown' until an OTel SDK is
 * wired), and a problem-type `type` URI derived from the code. `detail`,
 * `timestamp` and status codes are preserved from the pre-migration contract so
 * the frontend and the consumer pact stay green.
 *
 * Mocks use `as` casts — consistent-type-assertions is off for apps/api test files.
 */

interface ProblemBody {
  type: string;
  title: string;
  status: number;
  detail: string | string[] | Record<string, unknown>;
  instance: string;
  timestamp: string;
  code: string;
  traceId: string;
  params?: Record<string, unknown>;
  [key: string]: unknown;
}

function runFilter(
  exception: unknown,
  request: Partial<Request> = { url: '/api/v1/things', method: 'GET' },
) {
  const status = jest.fn();
  const header = jest.fn();
  const send = jest.fn();
  const res = {} as unknown as Response;
  status.mockReturnValue(res);
  header.mockReturnValue(res);
  send.mockReturnValue(res);
  (res as { status: unknown }).status = status;
  (res as { header: unknown }).header = header;
  (res as { send: unknown }).send = send;

  const logger = { error: jest.fn(), warn: jest.fn() } as unknown as PinoLogger;
  const host = {
    switchToHttp: () => ({ getResponse: () => res, getRequest: () => request }),
  } as unknown as ArgumentsHost;

  new GlobalExceptionFilter(logger).catch(exception, host);

  return {
    status: status.mock.calls[0]?.[0] as number,
    header,
    body: send.mock.calls[0]?.[0] as ProblemBody,
    logger,
  };
}

describe('GlobalExceptionFilter', () => {
  describe('Problem Details envelope', () => {
    it('emits the RFC 9457 envelope (problem-type URI, code, traceId) with the request path as instance', () => {
      const { header, body } = runFilter(new HttpException('nope', 400), {
        url: '/api/v1/widgets',
        method: 'POST',
      });
      expect(header).toHaveBeenCalledWith('Content-Type', 'application/problem+json');
      // type is derived from the canonical code (dots -> dashes).
      expect(body.type).toBe('https://odinlascience.fr/problems/validation-schema');
      expect(body.code).toBe('validation.schema');
      // No OTel SDK in unit tests -> traceId falls back to 'unknown'.
      expect(body.traceId).toBe('unknown');
      expect(body.instance).toBe('/api/v1/widgets');
      expect(body.status).toBe(400);
      // timestamp is ISO without milliseconds (e.g. 2026-05-21T15:30:00)
      expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    });

    it('falls back to an empty instance path when the request has no url', () => {
      const { body } = runFilter(new HttpException('x', 400), {
        method: 'GET',
      });
      expect(body.instance).toBe('');
    });
  });

  describe('HttpException', () => {
    it('maps a string response to detail, with a registry title + code from the status', () => {
      const { status, body } = runFilter(new HttpException('plain message', 403));
      expect(status).toBe(403);
      expect(body.code).toBe('authorization.role_insufficient');
      expect(body.title).toBe('Insufficient role');
      expect(body.detail).toBe('plain message');
    });

    it('reads detail from message; title is the stable registry title (not the response error)', () => {
      const { status, body } = runFilter(
        new HttpException({ message: 'custom detail', error: 'Teapot' }, 418),
      );
      expect(status).toBe(418);
      // 418 has no registry fallback -> infra.unexpected; the human message stays in detail.
      expect(body.code).toBe('infra.unexpected');
      expect(body.title).toBe('Internal server error');
      expect(body.detail).toBe('custom detail');
    });

    it('maps a 415 to the request.unsupported_media_type code + title (RFC 9457, #458/#432)', () => {
      const { status, body } = runFilter(
        new HttpException('This endpoint requires multipart/form-data', 415),
      );
      expect(status).toBe(415);
      // Previously fell through to infra.unexpected ("Internal server error") —
      // now carries the proper client-error code/title.
      expect(body.code).toBe('request.unsupported_media_type');
      expect(body.title).toBe('Unsupported media type');
      expect(body.detail).toBe('This endpoint requires multipart/form-data');
    });

    it('keeps an array message as a string array (NestJS validation pipe shape)', () => {
      const { status, body } = runFilter(new BadRequestException(['a invalid', 'b required']));
      expect(status).toBe(400);
      expect(body.code).toBe('validation.schema');
      expect(body.title).toBe('Validation failed');
      expect(body.detail).toEqual(['a invalid', 'b required']);
    });

    it('uses a registry code from the status and spreads non-standard response fields as extras', () => {
      const { body } = runFilter(
        new HttpException(
          {
            message: 'm',
            error: 'E',
            statusCode: 422,
            code: 'DOMAIN_X',
            hint: 'retry',
          },
          422,
        ),
      );
      // A non-registry response `code` is ignored in favour of the canonical code.
      expect(body.code).toBe('validation.schema');
      expect(body.hint).toBe('retry');
      // message/error/statusCode/code are consumed, not duplicated into extras
      expect(body.message).toBeUndefined();
      expect(body.statusCode).toBeUndefined();
    });

    it('honours an explicit registry code on the exception response', () => {
      const { status, body } = runFilter(
        new HttpException({ message: 'gone', code: 'resource.deleted' }, 410),
      );
      expect(status).toBe(410);
      expect(body.code).toBe('resource.deleted');
      expect(body.title).toBe('Resource deleted');
    });
  });

  describe('Prisma errors', () => {
    const knownError = (code: string, meta?: Record<string, unknown>) =>
      new Prisma.PrismaClientKnownRequestError('db', {
        code,
        clientVersion: 'test',
        meta,
      });

    it('maps P2002 (unique constraint) to 409 conflict.unique_violation naming the target', () => {
      const { status, body } = runFilter(knownError('P2002', { target: ['email'] }));
      expect(status).toBe(409);
      expect(body.code).toBe('conflict.unique_violation');
      expect(body.title).toBe('Resource already exists');
      expect(body.detail).toBe('Unique constraint violation on email');
    });

    it('maps P2025 (record not found) to 404 resource.not_found', () => {
      const { status, body } = runFilter(knownError('P2025'));
      expect(status).toBe(404);
      expect(body.code).toBe('resource.not_found');
      expect(body.title).toBe('Resource not found');
      expect(body.detail).toBe('Record not found');
    });

    it('maps P2003 (foreign key) to 409 conflict.foreign_key', () => {
      const { status, body } = runFilter(knownError('P2003'));
      expect(status).toBe(409);
      expect(body.code).toBe('conflict.foreign_key');
      expect(body.detail).toBe('Database error');
    });

    it('maps a Prisma validation error to a 500 infra.unexpected without leaking the query', () => {
      const { status, body } = runFilter(
        new Prisma.PrismaClientValidationError('invalid query', {
          clientVersion: 'test',
        }),
      );
      expect(status).toBe(500);
      expect(body.code).toBe('infra.unexpected');
      expect(body.detail).toBe('Database error');
    });
  });

  describe('ZodError', () => {
    it('maps a ZodError to 422 validation.schema with the issues in params', () => {
      const result = z.object({ email: z.string() }).safeParse({ email: 123 });
      if (result.success) throw new Error('expected a parse failure');
      const { status, body } = runFilter(result.error);
      expect(status).toBe(422);
      expect(body.code).toBe('validation.schema');
      expect(body.title).toBe('Validation failed');
      expect(body.params).toEqual({
        issues: [{ path: 'email', code: 'invalid_type', message: expect.any(String) }],
      });
    });
  });

  describe('storage failures (503 graceful degradation, AgDR-0079/0090)', () => {
    it('maps the typed StorageUnavailableException to 503 infra.storage_unavailable', () => {
      const { status, body } = runFilter(new StorageUnavailableException());
      expect(status).toBe(503);
      expect(body.code).toBe('infra.storage_unavailable');
      expect(body.title).toBe('Storage unavailable');
      expect(body.detail).toBe('Object storage is temporarily unavailable');
      expect(body.type).toBe('https://odinlascience.fr/problems/infra-storage_unavailable');
    });

    it('degrades a raw S3 AccessDenied error (untyped) to 503, not infra.unexpected 500', () => {
      const s3Error = Object.assign(new Error('Access Denied'), { code: 'AccessDenied' });
      const { status, body } = runFilter(s3Error);
      expect(status).toBe(503);
      expect(body.code).toBe('infra.storage_unavailable');
    });

    it('degrades a raw open-circuit (EOPENBREAKER) error to 503', () => {
      const openCircuit = Object.assign(new Error('Breaker is open'), { code: 'EOPENBREAKER' });
      const { status, body } = runFilter(openCircuit);
      expect(status).toBe(503);
      expect(body.code).toBe('infra.storage_unavailable');
    });

    it('degrades a node ECONNREFUSED from the storage socket to 503', () => {
      const connRefused = Object.assign(new Error('connect ECONNREFUSED'), {
        code: 'ECONNREFUSED',
      });
      const { status, body } = runFilter(connRefused);
      expect(status).toBe(503);
      expect(body.code).toBe('infra.storage_unavailable');
    });

    it('does NOT degrade a generic Error without a storage code (stays 500)', () => {
      const { status, body } = runFilter(new Error('something else broke'));
      expect(status).toBe(500);
      expect(body.code).toBe('infra.unexpected');
    });
  });

  describe('unknown exceptions', () => {
    it('maps a plain Error to a 500 infra.unexpected with a generic detail and logs the stack', () => {
      const { status, body, logger } = runFilter(new Error('boom'));
      expect(status).toBe(500);
      expect(body.code).toBe('infra.unexpected');
      expect(body.title).toBe('Internal server error');
      expect(body.detail).toBe('Internal server error');
      expect(logger.error).toHaveBeenCalledTimes(1);
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('payload too large (#728)', () => {
    // Express body-parser (raw-body) rejects an over-limit body with a non-Nest
    // error carrying type:'entity.too.large' + statusCode:413. It must map to a
    // 413 Problem Details, not fall through to the catch-all 500. Because the
    // body-parser runs before guards, this 413 also fires pre-auth.
    it('maps a raw-body entity.too.large error to 413, not 500', () => {
      const err = Object.assign(new Error('request entity too large'), {
        type: 'entity.too.large',
        statusCode: 413,
        name: 'PayloadTooLargeError',
      });
      const { status, body, logger } = runFilter(err);
      expect(status).toBe(413);
      expect(body.code).toBe('request.payload_too_large');
      expect(body.title).toBe('Payload too large');
      // A 413 is a client error → logged at warn, never the 5xx error path.
      expect(logger.warn).toHaveBeenCalledTimes(1);
      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  describe('503 service-unavailable labelling (#724 / #736)', () => {
    // A bare 503 is "Service Unavailable", not specifically a DB outage. Mapping
    // it to infra.database_unavailable mislabelled a Redis/object-store outage
    // (#724) or a disabled feature (#736) as "database unavailable".
    it('maps a generic 503 to infra.service_unavailable, not infra.database_unavailable (#724)', () => {
      const { status, body } = runFilter(
        new HttpException({ message: 'minio down', details: { minio: { status: 'down' } } }, 503),
      );
      expect(status).toBe(503);
      expect(body.code).toBe('infra.service_unavailable');
      expect(body.title).toBe('Service unavailable');
      // The Terminus per-indicator details survive so ops sees the real culprit.
      expect(body.details).toEqual({ minio: { status: 'down' } });
    });

    it('honours an explicit feature.disabled code on a 503 (#736)', () => {
      const { status, body } = runFilter(
        new HttpException(
          { message: 'AI text correction is currently disabled', code: 'feature.disabled' },
          503,
        ),
      );
      expect(status).toBe(503);
      expect(body.code).toBe('feature.disabled');
      expect(body.title).toBe('Feature disabled');
      expect(body.detail).toBe('AI text correction is currently disabled');
    });
  });

  describe('logging severity', () => {
    it('logs 4xx as warn and 5xx as error', () => {
      const clientError = runFilter(new HttpException('bad', 400));
      expect(clientError.logger.warn).toHaveBeenCalledTimes(1);
      expect(clientError.logger.error).not.toHaveBeenCalled();

      const serverError = runFilter(new HttpException('oops', 500));
      expect(serverError.logger.error).toHaveBeenCalledTimes(1);
      expect(serverError.logger.warn).not.toHaveBeenCalled();
    });
  });
});
