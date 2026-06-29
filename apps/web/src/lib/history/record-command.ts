import { kebabToCamel } from '@/lib/utils';
import { useHistoryStore } from '@/stores/history-store';

import type { HistoryActionType } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// RECORD COMMAND — the recording half of the command log (AgDR-0197 §1)
//
// Called by the CRUD hooks after a successful create/update/delete to append a
// reversible command to the in-memory log. The log key and the i18n label
// namespace are the canonical module `scope` (the registry id — AgDR-0231 §2),
// so the very key the panel and Ctrl+Z resolve (the active route's registry id)
// is the key the command is filed under. The REST path is NOT derived from a
// slug here — the resolver looks the module's api up by `scope` at replay time.
// ═══════════════════════════════════════════════════════════════════════════

const ICON_BY_ACTION: Record<HistoryActionType, string> = {
  CREATE: 'plus',
  UPDATE: 'pencil',
  DELETE: 'trash-2',
};

let counter = 0;

/** Monotonic id, collision-free within a session (ms timestamp × 1000 + sequence). */
function nextCommandId(): number {
  counter = (counter + 1) % 1000;
  return Date.now() * 1000 + counter;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
}

export interface RecordCrudCommandParams {
  /** Canonical module scope — the registry id (e.g. 'inventory'). Log key + label namespace. */
  scope: string;
  actionType: HistoryActionType;
  entityId: number;
  /** Entity state before the action (UPDATE/DELETE); the undo payload for UPDATE. */
  previousData?: unknown;
  /** Entity state after the action (CREATE/UPDATE); the redo payload for UPDATE. */
  newData?: unknown;
}

/** Append a reversible CRUD command to the history log under the module `scope`. */
export function recordCrudCommand(params: RecordCrudCommandParams): void {
  const { scope, actionType, entityId } = params;
  const op = actionType.toLowerCase(); // create | update | delete
  useHistoryStore.getState().record(scope, {
    id: nextCommandId(),
    labelKey: `history.${kebabToCamel(scope)}.${op}`,
    icon: ICON_BY_ACTION[actionType],
    timestamp: Date.now(),
    descriptor: {
      actionType,
      scope,
      entityId,
      previousData: asRecord(params.previousData),
      newData: asRecord(params.newData),
    },
  });
}
