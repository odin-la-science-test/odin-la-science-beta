import { type QueryClient } from '@tanstack/react-query';

import { toDisplay } from '@/lib/to-display';

import { getModuleCommandPort } from './module-command-registry';
import type { ActionDescriptor } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// COMMAND RESOLVER — Reconstructs execute/undo from ActionDescriptor
//
// Replays through the module's registered orval CRUD api (the single source of
// the REST paths — AgDR-0231), looked up by the canonical `scope`. This replaces
// the previous hand-built `/{moduleSlug}/{entityId}` URLs, which drifted from the
// backend `@Controller` path (`inventory-items` vs `inventory/items`, …) and 404'd.
// An undo/redo issues a NEW forward mutation (soft-delete / restore / put), which
// the immutable audit log (AgDR-0136) records as a fresh action — it never erases
// an audit entry (AgDR-0197 §6). The api methods bypass the CRUD hooks, so a
// replay does NOT append a new history command.
// ═══════════════════════════════════════════════════════════════════════════

interface ResolvedCommand {
  execute: () => Promise<void>;
  undo: () => Promise<void>;
}

/**
 * Resolves an ActionDescriptor into executable functions for undo/redo.
 * After each operation, invalidates the module's React Query cache.
 *
 * Throws if no command port is registered for the scope (the module's hooks were
 * never imported this session) or if the module exposes no restore/update method
 * (a backend gap) — both surface as the store's "undo/redo failed" toast rather
 * than a silent no-op, and never corrupt data.
 */
export function resolveCommand(
  descriptor: ActionDescriptor,
  queryClient: QueryClient,
): ResolvedCommand {
  const { actionType, scope, entityId, previousData, newData } = descriptor;

  const port = getModuleCommandPort(scope);
  if (!port) {
    throw new Error(
      `History: no command port registered for scope "${toDisplay(scope)}" — cannot replay ${toDisplay(actionType)}.`,
    );
  }
  const { api, queryKeyRoot } = port;
  const invalidate = () => queryClient.invalidateQueries({ queryKey: [queryKeyRoot] });

  // restore = bring back a soft-deleted entity (undo DELETE / redo CREATE).
  const restore = async () => {
    await api.restore(entityId);
    await invalidate();
  };
  // remove = soft-delete the entity (redo DELETE / undo CREATE).
  const remove = async () => {
    await api.delete(entityId);
    await invalidate();
  };
  // replaceWith = full-replace update to a known state (undo/redo UPDATE).
  const replaceWith = async (data?: Record<string, unknown>) => {
    await api.update(entityId, data);
    await invalidate();
  };

  switch (actionType) {
    case 'CREATE':
      // Redo create = restore the soft-deleted entity; undo create = soft-delete it.
      return { execute: restore, undo: remove };

    case 'UPDATE':
      // Redo update = apply newData; undo update = apply previousData.
      return { execute: () => replaceWith(newData), undo: () => replaceWith(previousData) };

    case 'DELETE':
      // Redo delete = soft-delete; undo delete = restore.
      return { execute: remove, undo: restore };

    default:
      throw new Error(`Unknown action type: ${toDisplay(actionType)}`);
  }
}
