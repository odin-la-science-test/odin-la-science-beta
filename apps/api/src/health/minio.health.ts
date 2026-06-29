import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { MinioService } from '../common/minio/minio.service';

/**
 * Object-storage health indicator (AgDR-0072 deep health).
 *
 * Probes the store through the **S3 API** (`MinioService.ping()` → `ListBuckets`)
 * rather than the MinIO-proprietary `/minio/health/live` liveness path. Staging
 * and prod run SeaweedFS (MinIO→SeaweedFS migration, AgDR-LOCAL-0018) which does
 * not implement `/minio/health/live` and answers it with 403 — the old probe
 * therefore reported a healthy store as `down` (false 503 on /health/deep). The
 * S3 `ListBuckets` call is vendor-neutral: it works against both MinIO (local
 * dev) and SeaweedFS (staging/prod). See #843.
 */
@Injectable()
export class MinioHealthIndicator {
  constructor(
    private readonly minio: MinioService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);
    try {
      await this.minio.ping();
      return indicator.up();
    } catch (err) {
      return indicator.down({ message: err instanceof Error ? err.message : String(err) });
    }
  }
}
