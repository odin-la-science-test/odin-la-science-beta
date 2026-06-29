import { z } from 'zod';

import {
  CreateNotebookEntryDtoAlertPriority,
  CreateNotebookEntryDtoStatus,
  CreateNotebookEntryDtoTemplate,
} from '@/api/generated/schemas';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK FORM SCHEMAS — Validation Zod
// Enums derived from the generated contract (CONVENTIONS §Types generated from
// the API, Rule 3): no hardcoded backend enum values, so the regulated ELN
// template/status/priority lifecycle (AgDR-LOCAL-0011) drifts with the contract.
// ═══════════════════════════════════════════════════════════════════════════

export const notebookFormSchema = z.object({
  name: z.string().min(1, 'notebook.validation.nameRequired'),
  description: z.string().default(''),
});

export type NotebookFormData = z.infer<typeof notebookFormSchema>;

export const entryFormSchema = z.object({
  title: z.string().min(1, 'notebook.entry.validation.titleRequired'),
  content: z.string().default(''),
  entryDate: z.string().min(1, 'notebook.entry.validation.dateRequired'),
  tags: z.array(z.string()).default([]),
  template: z.enum(CreateNotebookEntryDtoTemplate).default('BLANK'),
  status: z.enum(CreateNotebookEntryDtoStatus).default('DRAFT'),
  alertPriority: z.enum(CreateNotebookEntryDtoAlertPriority).or(z.literal('')).default(''),
  dueDate: z.string().default(''),
  sopId: z.coerce.number().optional(),
});

export type EntryFormData = z.infer<typeof entryFormSchema>;
