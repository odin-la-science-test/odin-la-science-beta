import type { ConfigService } from '@nestjs/config';
import type { PinoLogger } from 'nestjs-pino';

import type { CircuitBreakerService } from '../circuit-breaker/circuit-breaker.service';
import { StorageUnavailableException } from '../storage/storage-unavailable.exception';
import { MinioService } from './minio.service';

/**
 * Unit tests for the storage-robustness behaviour of MinioService (no Docker):
 *  - lazy bucket-ensure: a NoSuchBucket on put → create-then-retry once (Fix 2);
 *  - storage-failure mapping: S3 / connection / open-circuit errors → typed
 *    StorageUnavailableException (→ 503) at the boundary (Fix 1).
 *
 * The `minio` Client is mocked so its methods are jest fns; the
 * CircuitBreakerService is a passthrough so the wrapped functions run inline
 * (the breaker's own behaviour is covered by its own SUT / opossum).
 *
 * Mocks use `as` casts — consistent-type-assertions is off for apps/api tests.
 */

const mockClient = {
  putObject: jest.fn(),
  getObject: jest.fn(),
  removeObject: jest.fn(),
  statObject: jest.fn(),
  bucketExists: jest.fn(),
  makeBucket: jest.fn(),
  presignedGetObject: jest.fn(),
};

jest.mock('minio', () => ({
  Client: jest.fn().mockImplementation(() => mockClient),
}));

function s3Error(code: string, message = code): Error {
  return Object.assign(new Error(message), { code });
}

function buildService(): MinioService {
  const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() } as unknown as PinoLogger;
  const config = {
    get: jest.fn((key: string, fallback?: unknown) => fallback),
    getOrThrow: jest.fn(() => 'test-credential'),
  } as unknown as ConfigService;
  // Passthrough breaker: wrap() returns the function unchanged so the wrapped
  // client call runs inline and its rejection propagates as-is.
  const circuitBreaker = {
    wrap:
      (_name: string, fn: (...args: unknown[]) => Promise<unknown>) =>
      (...args: unknown[]) =>
        fn(...args),
  } as unknown as CircuitBreakerService;

  return new MinioService(logger, config, circuitBreaker);
}

describe('MinioService — storage robustness', () => {
  let service: MinioService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = buildService();
  });

  describe('putObject — lazy bucket-ensure (Fix 2)', () => {
    it('creates the missing bucket and retries the write once on NoSuchBucket', async () => {
      mockClient.putObject
        .mockRejectedValueOnce(s3Error('NoSuchBucket'))
        .mockResolvedValueOnce(undefined);
      mockClient.bucketExists.mockResolvedValueOnce(false);
      mockClient.makeBucket.mockResolvedValueOnce(undefined);

      await expect(
        service.putObject('ols-files', 'a/b.png', Buffer.from('x'), 'image/png'),
      ).resolves.toBeUndefined();

      expect(mockClient.makeBucket).toHaveBeenCalledWith('ols-files');
      expect(mockClient.putObject).toHaveBeenCalledTimes(2);
    });

    it('does not re-create a bucket that already exists, but still retries the write', async () => {
      mockClient.putObject
        .mockRejectedValueOnce(s3Error('NoSuchBucket'))
        .mockResolvedValueOnce(undefined);
      mockClient.bucketExists.mockResolvedValueOnce(true);

      await service.putObject('ols-files', 'k', Buffer.from('x'));

      expect(mockClient.makeBucket).not.toHaveBeenCalled();
      expect(mockClient.putObject).toHaveBeenCalledTimes(2);
    });

    it('surfaces a 503 if the retry after bucket-create still fails', async () => {
      mockClient.putObject
        .mockRejectedValueOnce(s3Error('NoSuchBucket'))
        .mockRejectedValueOnce(s3Error('AccessDenied'));
      mockClient.bucketExists.mockResolvedValueOnce(false);
      mockClient.makeBucket.mockResolvedValueOnce(undefined);

      await expect(service.putObject('ols-files', 'k', Buffer.from('x'))).rejects.toBeInstanceOf(
        StorageUnavailableException,
      );
    });

    it('maps a non-bucket S3 error (AccessDenied) to StorageUnavailableException without retrying', async () => {
      mockClient.putObject.mockRejectedValueOnce(s3Error('AccessDenied'));

      await expect(service.putObject('ols-files', 'k', Buffer.from('x'))).rejects.toBeInstanceOf(
        StorageUnavailableException,
      );
      expect(mockClient.putObject).toHaveBeenCalledTimes(1);
      expect(mockClient.makeBucket).not.toHaveBeenCalled();
    });
  });

  describe('storage-failure mapping (Fix 1)', () => {
    it.each([
      ['InvalidAccessKeyId (auth drift)', s3Error('InvalidAccessKeyId')],
      ['SignatureDoesNotMatch', s3Error('SignatureDoesNotMatch')],
      ['ECONNREFUSED (store down)', s3Error('ECONNREFUSED')],
      ['EOPENBREAKER (circuit open)', s3Error('EOPENBREAKER')],
      ['ETIMEDOUT (slow store)', s3Error('ETIMEDOUT')],
    ])('maps getObject %s → StorageUnavailableException (503)', async (_label, err) => {
      mockClient.getObject.mockRejectedValueOnce(err);

      await expect(service.getObject('ols-files', 'k')).rejects.toBeInstanceOf(
        StorageUnavailableException,
      );
    });

    it('passes a non-storage error through unchanged (genuine bug stays a 500)', async () => {
      const bug = new TypeError('cannot read property of undefined');
      mockClient.removeObject.mockRejectedValueOnce(bug);

      await expect(service.removeObject('ols-files', 'k')).rejects.toBe(bug);
    });
  });
});
