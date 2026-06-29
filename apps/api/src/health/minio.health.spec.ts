import { HealthIndicatorService } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';

import { MinioService } from '../common/minio/minio.service';
import { MinioHealthIndicator } from './minio.health';

describe('MinioHealthIndicator', () => {
  const ping = jest.fn<Promise<void>, []>();
  const up = jest.fn((): unknown => ({ minio: { status: 'up' } }));
  const down = jest.fn((d?: Record<string, unknown>): unknown => ({
    minio: { status: 'down', ...d },
  }));

  const build = async (): Promise<MinioHealthIndicator> => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        MinioHealthIndicator,
        { provide: MinioService, useValue: { ping } },
        { provide: HealthIndicatorService, useValue: { check: jest.fn(() => ({ up, down })) } },
      ],
    }).compile();
    return moduleRef.get(MinioHealthIndicator);
  };

  beforeEach(() => jest.clearAllMocks());

  it('reports up when the S3 ListBuckets probe resolves (vendor-neutral, works for SeaweedFS)', async () => {
    ping.mockResolvedValueOnce(undefined);

    const result = await (await build()).isHealthy('minio');

    expect(ping).toHaveBeenCalledTimes(1);
    expect(up).toHaveBeenCalledTimes(1);
    expect(down).not.toHaveBeenCalled();
    expect(result).toEqual({ minio: { status: 'up' } });
  });

  it('reports down with the error message when the S3 probe throws (store unreachable / creds rejected)', async () => {
    ping.mockRejectedValueOnce(new Error('S3 connection refused'));

    const result = await (await build()).isHealthy('minio');

    expect(down).toHaveBeenCalledWith({ message: 'S3 connection refused' });
    expect(up).not.toHaveBeenCalled();
    expect(result).toEqual({ minio: { status: 'down', message: 'S3 connection refused' } });
  });
});
