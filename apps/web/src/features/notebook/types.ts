// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// Aliases over the orval-generated DTOs (the AgDR-0080 fitness function).
// `Notebook.entryCount` is computed server-side. `template`/`status`/
// `alertPriority` are enums on the response DTO (were bare strings — annotated).
// `signedBy`/`counterSignedBy` are user ids (numbers); the hand-written
// `notebookName` was never returned and is dropped.
// ═══════════════════════════════════════════════════════════════════════════

import type {
  NotebookBlockDto,
  NotebookEntryDtoAlertPriority,
  NotebookEntryDtoStatus,
  NotebookEntryDtoTemplate,
} from '@/api/generated/schemas';

export type NotebookEntryTemplate = NotebookEntryDtoTemplate;
export type NotebookEntryStatus = NotebookEntryDtoStatus;
export type AlertPriority = NonNullable<NotebookEntryDtoAlertPriority>;

export type {
  CreateBlockLinkDto as CreateBlockLinkRequest,
  CreateBlockDto as CreateBlockRequest,
  CreateMaterialUsageDto as CreateMaterialUsageRequest,
  CreateNotebookEntryDto as CreateNotebookEntryRequest,
  CreateNotebookDto as CreateNotebookRequest,
  InventoryItemDto as InventoryItem,
  MaterialUsageDto as MaterialUsage,
  NotebookDto as Notebook,
  NotebookBlockDto as NotebookBlock,
  NotebookBlockLinkDto as NotebookBlockLink,
  NotebookCanvasDto as NotebookCanvas,
  NotebookEntryDto as NotebookEntry,
  UpdateBlockDto as UpdateBlockRequest,
  UpdateNotebookEntryDto as UpdateNotebookEntryRequest,
  UpdateNotebookDto as UpdateNotebookRequest,
} from '@/api/generated/schemas';

export type NotebookBlockType = NotebookBlockDto['type'];

// Block denominations with their display order + i18n label key.
export const NOTEBOOK_BLOCK_TYPES: NotebookBlockType[] = [
  'PROJECT',
  'MISSION',
  'MANIP',
  'OBJECTIVE',
  'PRINCIPLE',
  'MATERIAL',
  'RESULT',
  'DISCUSSION',
  'CONCLUSION',
];

export function getBlockTypeLabelKey(t: NotebookBlockType): string {
  return `notebook.block.types.${t}`;
}

// Accent colour per block type (canvas node border/header).
export const BLOCK_TYPE_COLOR: Record<NotebookBlockType, string> = {
  PROJECT: '#6366f1',
  MISSION: '#8b5cf6',
  MANIP: '#0ea5e9',
  OBJECTIVE: '#10b981',
  PRINCIPLE: '#14b8a6',
  MATERIAL: '#f59e0b',
  RESULT: '#ec4899',
  DISCUSSION: '#f97316',
  CONCLUSION: '#ef4444',
};

export function getEntryTemplateLabelKey(t: NotebookEntryTemplate): string {
  switch (t) {
    case 'PROTOCOL':
      return 'notebook.entry.templateValues.PROTOCOL';
    case 'OBSERVATION':
      return 'notebook.entry.templateValues.OBSERVATION';
    case 'RESULT':
      return 'notebook.entry.templateValues.RESULT';
    case 'BLANK':
      return 'notebook.entry.templateValues.BLANK';
  }
}

export function getEntryStatusLabelKey(s: NotebookEntryStatus): string {
  switch (s) {
    case 'DRAFT':
      return 'notebook.entry.statusValues.DRAFT';
    case 'IN_REVIEW':
      return 'notebook.entry.statusValues.IN_REVIEW';
    case 'SIGNED':
      return 'notebook.entry.statusValues.SIGNED';
  }
}

export function getAlertPriorityLabelKey(p: AlertPriority): string {
  switch (p) {
    case 'LOW':
      return 'notebook.entry.priorityValues.LOW';
    case 'MEDIUM':
      return 'notebook.entry.priorityValues.MEDIUM';
    case 'HIGH':
      return 'notebook.entry.priorityValues.HIGH';
    case 'CRITICAL':
      return 'notebook.entry.priorityValues.CRITICAL';
  }
}
