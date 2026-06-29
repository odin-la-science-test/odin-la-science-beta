// AgDR-0072 — Health check module (Terminus live/ready/deep split + readiness
// flip for graceful shutdown). Wires three endpoints:
//   GET /health/live   — process up (restart-decision)
//   GET /health/ready  — readiness flag (flips to 503 on SIGTERM) + Postgres
//   GET /health/deep   — readiness + Postgres + Redis + MinIO
//
// ReadinessService is exported so main.ts can call markNotReady() at SIGTERM
// time, before app.close().
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';

import { HealthController } from './health.controller';
import { MinioHealthIndicator } from './minio.health';
import { PrismaHealthIndicator } from './prisma.health';
import { ReadinessService } from './readiness.service';
import { RedisHealthIndicator } from './redis.health';

@Module({
  imports: [TerminusModule, ConfigModule],
  controllers: [HealthController],
  providers: [PrismaHealthIndicator, RedisHealthIndicator, MinioHealthIndicator, ReadinessService],
  exports: [ReadinessService],
})
export class HealthModule {}
