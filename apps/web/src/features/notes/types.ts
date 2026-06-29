// ═══════════════════════════════════════════════════════════════════════════
// NOTES TYPES - Domain types for lab notebook
// ═══════════════════════════════════════════════════════════════════════════

import type { TFunction } from 'i18next';

import type { NoteColor } from '@/api/generated/enums';

export type { NoteColor } from '@/api/generated/enums';

/** Tailwind bg class for a solid color dot (sidebar, table column) */
export const NOTE_COLOR_DOT_CLASSES: Record<NoteColor, string> = {
  BLUE: 'bg-blue-500',
  RED: 'bg-red-500',
  GREEN: 'bg-emerald-500',
  YELLOW: 'bg-amber-500',
  PURPLE: 'bg-violet-500',
  ORANGE: 'bg-orange-500',
};

export function noteColorLabel(color: NoteColor, t: TFunction): string {
  switch (color) {
    case 'BLUE':
      return t('notes.colors.blue');
    case 'RED':
      return t('notes.colors.red');
    case 'GREEN':
      return t('notes.colors.green');
    case 'YELLOW':
      return t('notes.colors.yellow');
    case 'PURPLE':
      return t('notes.colors.purple');
    case 'ORANGE':
      return t('notes.colors.orange');
  }
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CreateNoteDto as CreateNoteRequest,
  NoteDto as Note,
  UpdateNoteDto as UpdateNoteRequest,
} from '@/api/generated/schemas';
