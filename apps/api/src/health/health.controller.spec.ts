import { ServiceUnavailableException } from '@nestjs/common';
import { HealthCheckService } from '@nestjs/terminus';
import { Test, type TestingModule } from '@nestjs/testing';

import { HealthController } from './health.controller';
import { MinioHealthIndicator } from './minio.health';
import { PrismaHealthIndicator } from './prisma.health';
import { ReadinessService } from './readiness.service';
import { RedisHealthIndicator } from './redis.health';

const mockHealth = {
  check: jest.fn(),
};
const mockPrismaHealth = { isHealthy: jest.fn() };
const mockRedisHealth = { isHealthy: jest.fn() };
const mockMinioHealth = { isHealthy: jest.fn() };

async function buildController(readiness: ReadinessService): Promise<HealthController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [HealthController],
    providers: [
      { provide: HealthCheckService, useValue: mockHealth },
      { provide: PrismaHealthIndicator, useValue: mockPrismaHealth },
      { provide: RedisHealthIndicator, useValue: mockRedisHealth },
      { provide: MinioHealthIndicator, useValue: mockMinioHealth },
      { provide: ReadinessService, useValue: readiness },
    ],
  }).compile();
  return module.get(HealthController);
}

describe('HealthController', () => {
  let controller: HealthController;
  let readiness: ReadinessService;

  beforeEach(async () => {
    jest.clearAllMocks();
    readiness = new ReadinessService();
    controller = await buildController(readiness);
  });

  describe('GET /health/live', () => {
    it('returns {status: ok} without touching dependencies', () => {
      expect(controller.live()).toEqual({ status: 'ok' });
      expect(mockHealth.check).not.toHaveBeenCalled();
      expect(mockPrismaHealth.isHealthy).not.toHaveBeenCalled();
    });
  });

  describe('GET /health/ready', () => {
    it('delegates to HealthCheckService with Prisma only when isReady() = true', async () => {
      mockHealth.check.mockResolvedValue({
        status: 'ok',
        info: {},
        details: {},
      });
      const result = await controller.ready();
      expect(mockHealth.check).toHaveBeenCalledWith(expect.any(Array));
      // /ready excludes Redis + MinIO (cascading restart prevention) — only Prisma is probed
      const indicators = mockHealth.check.mock.calls[0]?.[0] as (() => unknown)[];
      expect(indicators).toHaveLength(1);
      expect(result.status).toBe('ok');
    });

    it('throw ServiceUnavailableException avec reason="draining" quand readiness flipped', () => {
      readiness.markNotReady('SIGTERM received — draining');
      expect(() => controller.ready()).toThrow(ServiceUnavailableException);
      try {
        void controller.ready();
      } catch (err) {
        const response = (err as ServiceUnavailableException).getResponse() as Record<
          string,
          unknown
        >;
        expect(response.status).toBe('draining');
        expect(response.reason).toBe('SIGTERM received — draining');
      }
      // No external check should have been made while draining
      expect(mockHealth.check).not.toHaveBeenCalled();
    });
  });

  describe('GET /health/deep', () => {
    it('delegates to HealthCheckService with all 3 indicators (DB + Redis + MinIO)', async () => {
      mockHealth.check.mockResolvedValue({
        status: 'ok',
        info: {},
        details: {},
      });
      const result = await controller.deep();
      expect(mockHealth.check).toHaveBeenCalledWith(expect.any(Array));
      const indicators = mockHealth.check.mock.calls[0]?.[0] as (() => unknown)[];
      expect(indicators).toHaveLength(3);
      expect((result as unknown as { status: string }).status).toBe('ok');
    });
  });
});
