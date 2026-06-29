/**
 * Single source of truth for the OLS object-storage bucket layout
 * (AgDR-LOCAL-0018 — 6 per-module buckets, incl. `ols-pdf` added by
 * AgDR-LOCAL-0047). Consumed by both the
 * file-touching modules AND {@link MinioService.onModuleInit} provisioning,
 * so the bucket set can never drift between callsites and boot-time creation.
 */
export const StorageBucket = {
  /** `file-storage` module — generic per-user file drive. */
  Files: 'ols-files',
  /** `note` module — ELN note image attachments. */
  Notes: 'ols-notes',
  /** `quickshare` module — temporary share-and-expire uploads. */
  Quickshare: 'ols-quickshare',
  /** `mail` module — internal-mail attachments. */
  Mail: 'ols-mail',
  /** `messaging` module — chat attachments (legacy name, trip-wire (e)). */
  Chat: 'chat-files',
  /** `pdf-toolkit` module — owned PDF document library (AgDR-LOCAL-0047). */
  Pdf: 'ols-pdf',
} as const;

export type StorageBucket = (typeof StorageBucket)[keyof typeof StorageBucket];

/** Every bucket the platform provisions at startup. */
export const ALL_STORAGE_BUCKETS: readonly StorageBucket[] = Object.values(StorageBucket);
