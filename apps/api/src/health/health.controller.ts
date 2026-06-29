// AgDR-0072 — Terminus health check stack with a live/ready/deep split.
//
//   GET /health/live   → 200 as long as the process is physically up
//                        (used for the RESTART decision by container/k8s)
//   GET /health/ready  → 200 if ReadinessService.isReady() AND Postgres responds
//                        503 otherwise (including SIGTERM drain via readiness flip)
//                        (used for the TRAFFIC ROUTING decision by the LB)
//   GET /health/deep   → 200 if Postgres + Redis + MinIO respond
//                        (full diagnostic, IP-restricted recommended in prod)
//
// /ready deliberately excludes Redis + MinIO to avoid the cascading-restart
// pattern: if Redis hiccups, we don't want every backend marked not-ready
// simultaneously. /deep captures the full state for ops.
import { Controller, Get, HttpCode, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';

import { MinioHealthIndicator } from './minio.health';
import { PrismaHealthIndicator } from './prisma.health';
import { ReadinessService } from './readiness.service';
import { RedisHealthIndicator } from './redis.health';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prismaHealth: PrismaHealthIndicator,
    private readonly redisHealth: RedisHealthIndicator,
    private readonly minioHealth: MinioHealthIndicator,
    private readonly readiness: ReadinessService,
  ) {}

  @Get('live')
  @HttpCode(200)
  @ApiOperation({ summary: 'Liveness probe — process is up' })
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('ready')
  @HealthCheck()
  @ApiOperation({
    summary: 'Readiness probe — accepting traffic (DB + readiness flip)',
  })
  ready(): Promise<{ status: string }> {
    if (!this.readiness.isReady()) {
      throw new ServiceUnavailableException({
        status: 'draining',
        reason: this.readiness.reasonNotReady(),
      });
    }
    // AgDR-0072 §3 / deviation table (CWE-200): the public readiness probe
    // returns a minimal `{ status }`; the verbose info/error/details (DB version,
    // indicator names) are reserved for the IP-restricted /health/deep endpoint.
    return this.health
      .check([() => this.prismaHealth.isHealthy('database')])
      .then((result) => ({ status: result.status }));
  }

  @Get('deep')
  @HealthCheck()
  @ApiOperation({
    summary: 'Deep probe — full dependency check (DB, Redis, MinIO)',
  })
  deep() {
    return this.health.check([
      () => this.prismaHealth.isHealthy('database'),
      () => this.redisHealth.isHealthy('redis'),
      () => this.minioHealth.isHealthy('minio'),
    ]);
  }
}
