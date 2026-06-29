import type { Readable } from 'node:stream';

import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { CircuitBreakerService } from '../circuit-breaker/circuit-breaker.service';
import { ALL_STORAGE_BUCKETS } from '../storage/bucket';
import {
  isNoSuchBucket,
  isStorageFailure,
  StorageUnavailableException,
} from '../storage/storage-unavailable.exception';

const PRESIGNED_DEFAULT_EXPIRY_SECS = 3600;

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly client: Client;
  private readonly putProtected: (
    bucket: string,
    objectName: string,
    buffer: Buffer,
    contentType: string | undefined,
  ) => Promise<void>;
  private readonly getProtected: (bucket: string, objectName: string) => Promise<Buffer>;
  private readonly removeProtected: (bucket: string, objectName: string) => Promise<void>;
  private readonly getStreamProtected: (bucket: string, objectName: string) => Promise<Readable>;

  constructor(
    @InjectPinoLogger(MinioService.name)
    private readonly logger: PinoLogger,
    private readonly config: ConfigService,
    private readonly circuitBreaker: CircuitBreakerService,
  ) {
    const endpoint = this.config.get<string>(
      'MINIO_ENDPOINT',
      // eslint-disable-next-line sonarjs/no-clear-text-protocols -- internal MinIO endpoint over the docker network; TLS terminates at the edge proxy
      'http://minio:9000',
    );
    const url = new URL(endpoint);
    const defaultPort = url.protocol === 'https:' ? 443 : 80;
    this.client = new Client({
      endPoint: url.hostname,
      port: url.port ? Number.parseInt(url.port, 10) : defaultPort,
      useSSL: url.protocol === 'https:',
      accessKey: this.config.getOrThrow<string>('MINIO_ROOT_USER'),
      secretKey: this.config.getOrThrow<string>('MINIO_ROOT_PASSWORD'),
    });

    this.putProtected = this.circuitBreaker.wrap(
      'minio-put',
      (bucket: string, objectName: string, buffer: Buffer, contentType: string | undefined) =>
        this.client
          .putObject(
            bucket,
            objectName,
            buffer,
            buffer.length,
            contentType ? { 'Content-Type': contentType } : undefined,
          )
          .then(() => undefined),
      { timeout: 15000 },
    );

    this.getProtected = this.circuitBreaker.wrap(
      'minio-get',
      (bucket: string, objectName: string) => this.streamToBuffer(bucket, objectName),
      { timeout: 15000 },
    );

    this.removeProtected = this.circuitBreaker.wrap(
      'minio-remove',
      (bucket: string, objectName: string) => this.client.removeObject(bucket, objectName),
      { timeout: 5000 },
    );

    this.getStreamProtected = this.circuitBreaker.wrap(
      'minio-get-stream',
      (bucket: string, objectName: string) => this.client.getObject(bucket, objectName),
      { timeout: 15000 },
    );
  }

  async onModuleInit(): Promise<void> {
    const buckets = ALL_STORAGE_BUCKETS;
    try {
      for (const bucket of buckets) {
        const exists = await this.client.bucketExists(bucket);
        if (!exists) {
          await this.client.makeBucket(bucket);
          this.logger.info(`Bucket created: ${bucket}`);
        }
      }
    } catch (error) {
      // Store unreachable at startup — boot-time provisioning is best-effort.
      // The skipped buckets are NOT silently lost: putObject() lazily ensures
      // its bucket on the first NoSuchBucket (create-then-retry), so this path
      // self-heals once the store/credentials come back. Reads/removes still
      // surface a clean 503 until then.
      this.logger.warn(
        `MinIO unreachable during init, skipping bucket setup: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Lightweight liveness probe for the object store, consumed by the health
   * indicator (AgDR-0072 deep health). Issues a single S3 `ListBuckets` against
   * the configured client — a vendor-neutral check that works against both MinIO
   * (local dev) and SeaweedFS (staging/prod, AgDR-LOCAL-0018), unlike the
   * MinIO-proprietary `/minio/health/live` path which SeaweedFS answers with 403.
   * Resolves when the store is reachable AND accepts the credentials; throws
   * otherwise. Deliberately NOT circuit-breaker-wrapped so the probe always
   * reflects the real backend state rather than a tripped-breaker shadow.
   */
  async ping(): Promise<void> {
    await this.client.listBuckets();
  }

  async putObject(
    bucket: string,
    objectName: string,
    buffer: Buffer,
    contentType?: string,
  ): Promise<void> {
    try {
      await this.putProtected(bucket, objectName, buffer, contentType);
    } catch (error) {
      // Lazily recover from a bucket that boot-time setup never created (or that
      // was created after a credential drift was fixed): create it once, retry
      // the write once, then give up. The retry goes through the same
      // circuit-breaker-wrapped path, so the breaker semantics are preserved.
      if (isNoSuchBucket(error)) {
        await this.ensureBucket(bucket);
        try {
          await this.putProtected(bucket, objectName, buffer, contentType);
          return;
        } catch (retryError) {
          throw this.mapStorageError(retryError);
        }
      }
      throw this.mapStorageError(error);
    }
  }

  async getObject(bucket: string, objectName: string): Promise<Buffer> {
    try {
      return await this.getProtected(bucket, objectName);
    } catch (error) {
      throw this.mapStorageError(error);
    }
  }

  async getObjectStream(bucket: string, objectName: string): Promise<Readable> {
    try {
      return await this.getStreamProtected(bucket, objectName);
    } catch (error) {
      throw this.mapStorageError(error);
    }
  }

  async removeObject(bucket: string, objectName: string): Promise<void> {
    try {
      await this.removeProtected(bucket, objectName);
    } catch (error) {
      throw this.mapStorageError(error);
    }
  }

  async objectExists(bucket: string, objectName: string): Promise<boolean> {
    try {
      await this.client.statObject(bucket, objectName);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generates a pre-signed URL for temporary direct access to an object.
   * Requires MINIO_PUBLIC_ENDPOINT to be configured with MinIO's public URL.
   * If MINIO_PUBLIC_ENDPOINT is not set, falls back to MINIO_ENDPOINT (internal).
   */
  async presignedGetObject(
    bucket: string,
    objectName: string,
    expirySecs = PRESIGNED_DEFAULT_EXPIRY_SECS,
  ): Promise<string> {
    let url: string;
    try {
      url = await this.client.presignedGetObject(bucket, objectName, expirySecs);
    } catch (error) {
      throw this.mapStorageError(error);
    }
    const publicEndpoint = this.config.get<string>('MINIO_PUBLIC_ENDPOINT');
    if (!publicEndpoint) return url;
    const internalEndpoint = this.config.get<string>(
      'MINIO_ENDPOINT',
      // eslint-disable-next-line sonarjs/no-clear-text-protocols -- internal MinIO endpoint over the docker network; TLS terminates at the edge proxy
      'http://minio:9000',
    );
    return url.replace(internalEndpoint, publicEndpoint);
  }

  /**
   * Idempotently creates `bucket` if it is missing — the lazy counterpart of the
   * best-effort {@link onModuleInit} provisioning, so a write can self-heal a
   * bucket that boot-time setup skipped. A failure here (auth/connection) is a
   * storage outage and surfaces as a 503 via {@link mapStorageError}.
   */
  private async ensureBucket(bucket: string): Promise<void> {
    try {
      const exists = await this.client.bucketExists(bucket);
      if (!exists) {
        await this.client.makeBucket(bucket);
        this.logger.info(`Bucket lazily created on first use: ${bucket}`);
      }
    } catch (error) {
      throw this.mapStorageError(error);
    }
  }

  /**
   * Maps a storage-layer failure (S3 auth/availability error, node connection
   * error, or an opossum open-circuit / timeout) to a typed
   * {@link StorageUnavailableException} (→ 503, AgDR-0079). Anything that is NOT
   * a recognised storage failure is re-thrown unchanged so genuine bugs still
   * surface as 500 — degradation is for dependency outages only.
   */
  private mapStorageError(error: unknown): unknown {
    if (isStorageFailure(error)) {
      return new StorageUnavailableException(error);
    }
    return error;
  }

  private async streamToBuffer(bucket: string, objectName: string): Promise<Buffer> {
    const stream: Readable = await this.client.getObject(bucket, objectName);
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }
}
