// ═══════════════════════════════════════════════════════════════════════════
// BIBLIO WATCH TYPES - Domain types for bibliographic watch module
// ═══════════════════════════════════════════════════════════════════════════

import type { WatchAlertDtoFrequency } from '@/api/generated/schemas';

// Business-effecting backend enum — derived from the truthful contract (AgDR-0080),
// never re-typed by hand. getFrequencyLabelKey's switch guards label coverage at
// compile time against the generated enum.
export type WatchFrequency = WatchAlertDtoFrequency;

export function getFrequencyLabelKey(freq: WatchFrequency): string {
  switch (freq) {
    case 'DAILY':
      return 'biblioWatch.frequencyValues.DAILY';
    case 'WEEKLY':
      return 'biblioWatch.frequencyValues.WEEKLY';
    default: {
      const _exhaustive: never = freq;
      return _exhaustive;
    }
  }
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CreateWatchAlertDto as CreateWatchAlertRequest,
  UpdateWatchAlertDto as UpdateWatchAlertRequest,
  WatchAlertDto as WatchAlert,
} from '@/api/generated/schemas';
