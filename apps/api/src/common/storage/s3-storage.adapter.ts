import type { Readable } from 'node:stream';

import { Injectable } from '@nestjs/common';

import { MinioService } from '../minio/minio.service';
import type { StorageBucket } from './bucket';
import { FileStoragePort } from './file-storage.port';
import { sanitizeObjectKey } from './object-key';

/**
 * S3-compatible adapter implementing {@link FileStoragePort}. Delegates to
 * {@link MinioService} — the `minio` S3 SDK wrapper (circuit-breaker protected).
 * Works unchanged against MinIO (local dev) and SeaweedFS (staging/prod), which
 * both speak the S3 wire protocol (AgDR-0090).
 */
@Injectable()
export class S3StorageAdapter extends FileStoragePort {
  constructor(private readonly minio: MinioService) {
    super();
  }

  store(bucket: StorageBucket, key: string, data: Buffer, contentType?: string): Promise<void> {
    return this.minio.putObject(bucket, sanitizeObjectKey(key), data, contentType);
  }

  load(bucket: StorageBucket, key: string): Promise<Buffer> {
    return this.minio.getObject(bucket, sanitizeObjectKey(key));
  }

  loadStream(bucket: StorageBucket, key: string): Promise<Readable> {
    return this.minio.getObjectStream(bucket, sanitizeObjectKey(key));
  }

  remove(bucket: StorageBucket, key: string): Promise<void> {
    return this.minio.removeObject(bucket, sanitizeObjectKey(key));
  }

  async removeMany(bucket: StorageBucket, keys: readonly string[]): Promise<void> {
    for (const key of keys) {
      await this.minio.removeObject(bucket, sanitizeObjectKey(key));
    }
  }

  exists(bucket: StorageBucket, key: string): Promise<boolean> {
    return this.minio.objectExists(bucket, sanitizeObjectKey(key));
  }

  presignedUrl(bucket: StorageBucket, key: string, expirySecs?: number): Promise<string> {
    return this.minio.presignedGetObject(bucket, sanitizeObjectKey(key), expirySecs);
  }
}
