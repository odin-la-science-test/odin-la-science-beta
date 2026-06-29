import { randomUUID } from 'node:crypto';
import * as path from 'node:path';

/** Lowercased file extension (incl. leading dot), or '' if none. */
export function fileExtension(originalFilename: string): string {
  return path.extname(path.basename(originalFilename)).toLowerCase();
}

/**
 * Canonical object-key scheme for every bucket: an unguessable UUID v4 plus
 * the original extension. Replaces the three divergent per-module schemes
 * (randomUUID+ext, randomBytes(16).hex, shareCode_timestamp_index).
 */
export function generateObjectKey(originalFilename: string): string {
  return `${randomUUID()}${fileExtension(originalFilename)}`;
}

/**
 * Defensive path-traversal guard for keys read back from the DB before they
 * hit the storage backend. Our generated keys are flat (no separators), so
 * this is a no-op for well-formed keys and a hard stop for tampered ones.
 */
export function sanitizeObjectKey(key: string): string {
  return path.basename(key);
}
