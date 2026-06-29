import { type QueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { toast } from '@/hooks/use-toast';
import i18n from '@/i18n';
import { resolveCommand } from '@/lib/history/command-resolver';
import { historyIdbStorage } from '@/lib/history/idb-storage';
import { assertReplaySafe, StaleCommandError } from '@/lib/history/replay-guard';
import type {
  ActionDescriptor,
  HistoryActionType,
  HistoryCommand,
  HistoryScope,
} from '@/lib/history/types';
import { logger } from '@/lib/logger';

// ═══════════════════════════════════════════════════════════════════════════
// HISTORY STORE — client-side undo/redo command log (AgDR-0197)
//
// Tier A (baseline): the command log is built IN-MEMORY as the user acts
// (`record`); undo/redo/jumpTo replay/reverse commands via the CommandResolver.
// Tier B (opt-in): the log is mirrored to IndexedDB (persist middleware, custom
// storage) so it survives a reload; restored commands are `persisted` and are
// replay-guarded (StaleCommandError → view-only) before re-applying.
// Tier C (server snapshots) is deferred to its own AgDR — never persist+replay.
// ═══════════════════════════════════════════════════════════════════════════

/** Bounded log per scope — AgDR-0197 (Automerge's 100-op precedent). */
const MAX_ENTRIES_PER_SCOPE = 100;
/** IndexedDB persist key (also the key wiped on opt-out). */
export const HISTORY_PERSIST_KEY = 'ols-history';

// Singleton QueryClient reference — set by the app on init.
let queryClientRef: QueryClient | null = null;

export function setHistoryQueryClient(qc: QueryClient) {
  queryClientRef = qc;
}

function getQueryClient(): QueryClient {
  if (!queryClientRef)
    throw new Error(
      'History store: QueryClient not initialized. Call setHistoryQueryClient() first.',
    );
  return queryClientRef;
}

interface HistoryState {
  scopes: Record<string, HistoryScope>;

  // Queries
  canUndo: (scope: string) => boolean;
  canRedo: (scope: string) => boolean;
  getScope: (scope: string) => HistoryScope;

  // Recording (tier A) — a fresh user action appends a reversible command.
  record: (scope: string, command: HistoryCommand) => void;

  // Navigation
  undo: (scope: string) => Promise<void>;
  redo: (scope: string) => Promise<void>;
  jumpTo: (scope: string, entryId: number) => Promise<void>;
  clearScope: (scope: string) => void;
}

function createEmptyScope(): HistoryScope {
  return { entries: [], pointer: -1 };
}

// AgDR-0050 #2 (validate-and-reset on rehydrate): a corrupted IndexedDB blob must
// never crash `merge` or feed structurally-wrong commands into undo/redo replay.
// These guards drop anything that is not the expected shape rather than trust it.
const ACTION_TYPES: ReadonlySet<string> = new Set<HistoryActionType>([
  'CREATE',
  'UPDATE',
  'DELETE',
]);

function isValidDescriptor(d: unknown): d is ActionDescriptor {
  if (typeof d !== 'object' || d === null) return false;
  const desc = d as Record<string, unknown>;
  return (
    typeof desc.actionType === 'string' &&
    ACTION_TYPES.has(desc.actionType) &&
    typeof desc.scope === 'string' &&
    typeof desc.entityId === 'number'
  );
}

function isValidCommand(c: unknown): c is HistoryCommand {
  if (typeof c !== 'object' || c === null) return false;
  const cmd = c as Record<string, unknown>;
  return (
    typeof cmd.id === 'number' &&
    typeof cmd.labelKey === 'string' &&
    typeof cmd.timestamp === 'number' &&
    isValidDescriptor(cmd.descriptor)
  );
}

/** Drop malformed entries and clamp the pointer into range; returns null if empty. */
function sanitizeScope(scope: unknown): HistoryScope | null {
  if (typeof scope !== 'object' || scope === null) return null;
  const s = scope as Record<string, unknown>;
  if (!Array.isArray(s.entries)) return null;
  const entries = s.entries
    .filter(isValidCommand)
    .slice(-MAX_ENTRIES_PER_SCOPE)
    .map((e) => ({ ...e, persisted: true, stale: false }));
  if (entries.length === 0) return null;
  const rawPointer = typeof s.pointer === 'number' ? s.pointer : entries.length - 1;
  const pointer = Math.max(-1, Math.min(rawPointer, entries.length - 1));
  return { entries, pointer };
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => {
      /** Patch a single command in a scope (e.g. mark stale / clear persisted). */
      const patchCommand = (scope: string, id: number, patch: Partial<HistoryCommand>) =>
        set((state) => {
          const cur = state.scopes[scope];
          if (!cur) return state;
          return {
            scopes: {
              ...state.scopes,
              [scope]: {
                ...cur,
                entries: cur.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
              },
            },
          };
        });

      /**
       * Replay one command in `direction`, guarding persisted (cross-session)
       * commands first. Returns true on success. On a stale guard the entry is
       * flagged view-only; on a successful guarded replay the command becomes
       * session-consistent (`persisted` cleared).
       */
      const replay = async (
        scope: string,
        command: HistoryCommand,
        direction: 'undo' | 'redo',
      ): Promise<boolean> => {
        if (command.persisted) {
          try {
            await assertReplaySafe(command.descriptor, direction);
          } catch (err) {
            if (err instanceof StaleCommandError) {
              patchCommand(scope, command.id, { stale: true });
              return false;
            }
            throw err;
          }
        }
        const resolved = resolveCommand(command.descriptor, getQueryClient());
        await (direction === 'undo' ? resolved.undo() : resolved.execute());
        if (command.persisted) patchCommand(scope, command.id, { persisted: false, stale: false });
        return true;
      };

      /** One jumpTo step: replay, swallowing failures into the `false` return. */
      const replayStep = async (
        scope: string,
        command: HistoryCommand,
        direction: 'undo' | 'redo',
      ): Promise<boolean> => {
        try {
          return await replay(scope, command, direction);
        } catch (err) {
          logger.warn('[History] jumpTo step skipped (entry %d)', command.id, err);
          return false;
        }
      };

      return {
        scopes: {},

        getScope: (scope) => get().scopes[scope] ?? createEmptyScope(),

        canUndo: (scope) => {
          const s = get().scopes[scope];
          return s ? s.pointer >= 0 : false;
        },

        canRedo: (scope) => {
          const s = get().scopes[scope];
          return s ? s.pointer < s.entries.length - 1 : false;
        },

        record: (scope, command) =>
          set((state) => {
            const cur = state.scopes[scope] ?? createEmptyScope();
            // A new action invalidates any undone-but-not-redone tail (redo branch).
            const kept = cur.entries.slice(0, cur.pointer + 1);
            let entries = [...kept, command];
            let pointer = entries.length - 1;
            // Bounded log: drop the oldest entries past the cap, shifting the pointer.
            if (entries.length > MAX_ENTRIES_PER_SCOPE) {
              const overflow = entries.length - MAX_ENTRIES_PER_SCOPE;
              entries = entries.slice(overflow);
              pointer -= overflow;
            }
            return { scopes: { ...state.scopes, [scope]: { entries, pointer } } };
          }),

        undo: async (scope) => {
          const s = get().scopes[scope];
          if (!s || s.pointer < 0) return;
          const command = s.entries[s.pointer]!;

          let ok: boolean;
          try {
            ok = await replay(scope, command, 'undo');
          } catch (err) {
            logger.error('[History] undo failed', err);
            toast({ title: i18n.t('history.undoFailed'), variant: 'destructive' });
            return;
          }
          if (!ok) {
            toast({ title: i18n.t('history.stale'), variant: 'destructive' });
            return;
          }

          set((state) => {
            const current = state.scopes[scope];
            if (!current) return state;
            return {
              scopes: { ...state.scopes, [scope]: { ...current, pointer: current.pointer - 1 } },
            };
          });
        },

        redo: async (scope) => {
          const s = get().scopes[scope];
          if (!s || s.pointer >= s.entries.length - 1) return;
          const command = s.entries[s.pointer + 1]!;

          let ok: boolean;
          try {
            ok = await replay(scope, command, 'redo');
          } catch (err) {
            logger.error('[History] redo failed', err);
            toast({ title: i18n.t('history.redoFailed'), variant: 'destructive' });
            return;
          }
          if (!ok) {
            toast({ title: i18n.t('history.stale'), variant: 'destructive' });
            return;
          }

          set((state) => {
            const current = state.scopes[scope];
            if (!current) return state;
            return {
              scopes: { ...state.scopes, [scope]: { ...current, pointer: current.pointer + 1 } },
            };
          });
        },

        jumpTo: async (scope, entryId) => {
          const s = get().scopes[scope];
          if (!s) return;

          const targetIdx = s.entries.findIndex((e) => e.id === entryId);
          if (targetIdx === -1) return;

          // Ordered steps to reach the target: undo the tail (newest-first) when
          // going back, redo forward (oldest-first) when going forward.
          const goingBack = targetIdx < s.pointer;
          const direction: 'undo' | 'redo' = goingBack ? 'undo' : 'redo';
          const steps = goingBack
            ? s.entries.slice(targetIdx + 1, s.pointer + 1).reverse()
            : s.entries.slice(s.pointer + 1, targetIdx + 1);

          let hasFailure = false;
          for (const command of steps) {
            if (!(await replayStep(scope, command, direction))) hasFailure = true;
          }

          if (hasFailure) {
            toast({ title: i18n.t('history.jumpToFailed'), variant: 'destructive' });
          }

          set((state) => {
            const current = state.scopes[scope];
            if (!current) return state;
            return { scopes: { ...state.scopes, [scope]: { ...current, pointer: targetIdx } } };
          });
        },

        clearScope: (scope) =>
          set((state) => {
            const newScopes = { ...state.scopes };
            delete newScopes[scope];
            return { scopes: newScopes };
          }),
      };
    },
    {
      name: HISTORY_PERSIST_KEY,
      version: 0,
      // Async IndexedDB storage; a no-op until the user opts into tier B.
      storage: createJSONStorage(() => historyIdbStorage),
      // Persist only the log itself (functions are not serializable anyway).
      partialize: (state) => ({ scopes: state.scopes }),
      // Restored commands predate this session → mark them persisted so they are
      // replay-guarded before re-applying (AgDR-0197 §3.B). AgDR-0050 #2: a
      // structurally-wrong blob is validated-and-dropped here (never crashes merge,
      // never carries malformed commands into replay); onRehydrateStorage clears it.
      merge: (persisted, current) => {
        try {
          const p = persisted as { scopes?: unknown } | undefined;
          if (!p?.scopes || typeof p.scopes !== 'object') return current;
          const scopes: Record<string, HistoryScope> = {};
          for (const [key, scope] of Object.entries(p.scopes as Record<string, unknown>)) {
            const sanitized = sanitizeScope(scope);
            if (sanitized) scopes[key] = sanitized;
          }
          return { ...current, scopes };
        } catch {
          // Unparseable blob — fall back to a clean in-memory state.
          return current;
        }
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          logger.error('History store rehydration failed; clearing persisted log', { error });
          void historyIdbStorage.removeItem(HISTORY_PERSIST_KEY);
        }
      },
    },
  ),
);
