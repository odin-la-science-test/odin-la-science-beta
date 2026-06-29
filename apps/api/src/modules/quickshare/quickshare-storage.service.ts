import type { Readable } from 'node:stream';

import { Injectable, NotFoundException } from '@nestjs/common';

import { StorageBucket } from '../../common/storage/bucket';
import { FileStoragePort } from '../../common/storage/file-storage.port';

/** The minimal shape storeAll needs from a prepared share file. */
export interface StorableFile {
  storedFilename: string;
  buffer: Buffer;
  contentType: string;
}

/**
 * Storage collaborator for QuickShare (#179, AgDR-0025 single-responsibility):
 * owns all object I/O for the Quickshare bucket so QuickShareService stays
 * focused on the share lifecycle + its entity-grained audit trail (AgDR-LOCAL-0032).
 */
@Injectable()
export class QuickShareStorageService {
  constructor(private readonly storage: FileStoragePort) {}

  /**
   * Upload all prepared objects, returning the stored object keys. On any upload
   * failure it reclaims whatever was already uploaded before rethrowing, so a
   * partial batch never leaks objects.
   */
  async storeAll(files: StorableFile[]): Promise<string[]> {
    const uploaded: string[] = [];
    try {
      for (const f of files) {
        await this.storage.store(
          StorageBucket.Quickshare,
          f.storedFilename,
          f.buffer,
          f.contentType,
        );
        uploaded.push(f.storedFilename);
      }
      return uploaded;
    } catch (err) {
      await this.removeQuietly(uploaded);
      throw err;
    }
  }

  /** Reclaim the objects for a set of stored files (no-op on empty). */
  async removeFiles(files: { storedFilename: string }[]): Promise<void> {
    if (files.length === 0) return;
    await this.storage.removeMany(
      StorageBucket.Quickshare,
      files.map((f) => f.storedFilename),
    );
  }

  /** Best-effort reclaim (swallows errors) — the createFileShare DB-rollback path. */
  async removeQuietly(storedFilenames: string[]): Promise<void> {
    if (storedFilenames.length === 0) return;
    await this.storage.removeMany(StorageBucket.Quickshare, storedFilenames).catch(() => undefined);
  }

  /** Opens a streaming read of a stored share file for HTTP / archive delivery. */
  async openStream(storedFilename: string): Promise<Readable> {
    const exists = await this.storage.exists(StorageBucket.Quickshare, storedFilename);
    if (!exists) {
      throw new NotFoundException('File not found');
    }
    return this.storage.loadStream(StorageBucket.Quickshare, storedFilename);
  }
}
