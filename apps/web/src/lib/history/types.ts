// ═══════════════════════════════════════════════════════════════════════════
// HISTORY TYPES — client-side undo/redo command log (AgDR-0197)
//
// The command log is BUILT client-side as the user acts (it is not fetched from
// the server). Each user action is recorded as a reversible command on a single
// per-scope log; Ctrl+Z/Y, the history panel, and multi-step jumpTo all read it.
//
// Persistence tiers (AgDR-0197 §3, opt-in & stacking — NOT alternatives):
//   A — session, in-memory (baseline, always): Zustand store, cleared on reload.
//   B — client-persisted (IndexedDB), opt-in: survives reload, per device, with a
//       replay guard (a persisted command replays only if the entity's current
//       server state still matches its newData; otherwise it stays view-only).
//   C — server snapshots (DEFERRED, its own future AgDR): durable git-like history
//       via snapshots/diffs (Memento), never persisted operation-replay.
// ═══════════════════════════════════════════════════════════════════════════

export type HistoryActionType = 'CREATE' | 'UPDATE' | 'DELETE';

/**
 * Serializable descriptor of a CRUD action.
 * The CommandResolver reconstructs the execute/undo (apply/revert) calls from it.
 */
export interface ActionDescriptor {
  actionType: HistoryActionType;
  /**
   * Canonical module scope — the registry module id (AgDR-0231 §2). It is BOTH
   * the per-scope log key (so Ctrl+Z / the panel, which resolve the active
   * route's registry id, find this command) AND the key the resolver / replay-
   * guard use to look up the module's command port (its orval api → REST paths).
   * One identifier, write and read — never a re-typed REST slug.
   */
  scope: string;
  entityId: number;
  previousData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
}

/**
 * A reversible command on the log. Fully serializable (no closures) so tier B can
 * persist it to IndexedDB; execute/undo are reconstructed at runtime from `descriptor`.
 */
export interface HistoryCommand {
  /** Unique within a scope; the identity the history panel + jumpTo key on. */
  id: number;
  /** i18n key for the panel label, e.g. `history.notes.create`. */
  labelKey: string;
  icon?: string;
  timestamp: number;
  descriptor: ActionDescriptor;
  /**
   * True once the command has been restored from tier-B persistence (i.e. it
   * predates this session). Such commands are replay-guarded before re-applying.
   */
  persisted?: boolean;
  /**
   * Set when a persisted command failed its replay guard: the target entity's
   * current server state no longer matches, so the entry is view-only.
   */
  stale?: boolean;
}

/** History log for one scope (module): the command list + the undo/redo pointer. */
export interface HistoryScope {
  entries: HistoryCommand[];
  /** Index of the last executed command. -1 = nothing executed. */
  pointer: number;
}
