// ═══════════════════════════════════════════════════════════════════════════
// FILE STORAGE TYPES — Domain types for file storage module
//
// Read shapes are the orval-generated contract types (AgDR-0080). Upload carries
// a File (multipart) so it stays on the fetch client.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  StorageStatsDto as StorageStats,
  StoredFileDto as StoredFile,
  UpdateFileDto as UpdateStoredFileRequest,
} from '@/api/generated/schemas';
