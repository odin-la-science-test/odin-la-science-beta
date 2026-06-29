import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE FORM SCHEMA - Zod validation for the archive form
// ═══════════════════════════════════════════════════════════════════════════

export const archiveEntryFormSchema = z.object({
  sourceModule: z.string().min(1, 'archive.validation.sourceModuleRequired'),
  entityId: z.coerce.number().min(1, 'archive.validation.entityIdRequired'),
  entityType: z.string().min(1, 'archive.validation.entityTypeRequired'),
  entitySnapshot: z.string().min(1, 'archive.validation.snapshotRequired'),
  tags: z.string().default(''),
  notes: z.string().default(''),
});

export type ArchiveEntryFormData = z.infer<typeof archiveEntryFormSchema>;
