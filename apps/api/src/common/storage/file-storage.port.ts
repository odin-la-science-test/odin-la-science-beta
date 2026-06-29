import type { Readable } from 'node:stream';

import type { StorageBucket } from './bucket';

/**
 * Backend-neutral object-storage seam — the `FileStorageSPI` port of
 * AgDR-LOCAL-0018. The S3 adapter ({@link S3StorageAdapter}; MinIO in local dev,
 * SeaweedFS in staging/prod — both speak S3, AgDR-0090) implements it, and a
 * future Nextcloud/WebDAV adapter would implement the same contract.
 *
 * File-touching modules depend on THIS abstract class (injected via its own
 * token), never on the concrete S3 client — so a backend swap is an adapter
 * swap, not a call-site-by-call-site rewrite.
 */
export abstract class FileStoragePort {
  abstract store(
    bucket: StorageBucket,
    key: string,
    data: Buffer,
    contentType?: string,
  ): Promise<void>;

  /** Buffers the whole object — use only when the bytes are needed in memory. */
  abstract load(bucket: StorageBucket, key: string): Promise<Buffer>;

  /** Streaming read — prefer this for HTTP delivery (no full-object buffering). */
  abstract loadStream(bucket: StorageBucket, key: string): Promise<Readable>;

  abstract remove(bucket: StorageBucket, key: string): Promise<void>;

  abstract removeMany(bucket: StorageBucket, keys: readonly string[]): Promise<void>;

  abstract exists(bucket: StorageBucket, key: string): Promise<boolean>;

  abstract presignedUrl(bucket: StorageBucket, key: string, expirySecs?: number): Promise<string>;
}
