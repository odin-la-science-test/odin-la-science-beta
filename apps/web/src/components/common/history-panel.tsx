import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Database, Redo2, Trash2, Undo2 } from 'lucide-react';

import { IconButtonWithTooltip, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { formatRelativeTime } from '@/lib/format-time';
import {
  disableHistoryPersistence,
  enableHistoryPersistence,
  isHistoryPersistenceEnabled,
} from '@/lib/history/idb-storage';
import type { HistoryActionType } from '@/lib/history/types';
import { registry } from '@/lib/module-registry/registry';
import { cn } from '@/lib/utils';
import { HISTORY_PERSIST_KEY, useHistoryStore } from '@/stores/history-store';

// ═══════════════════════════════════════════════════════════════════════════
// HISTORY PANEL — Activity bar panel for the undo/redo command log (AgDR-0197)
//
// Shows the command log for the currently active module scope (built client-side
// as the user acts). Entries after the pointer are grayed out (undone). A toggle
// opts into tier-B IndexedDB persistence; restored commands flagged stale (their
// server state drifted) are shown view-only. Click an entry to jumpTo it.
// ═══════════════════════════════════════════════════════════════════════════

const GLOBAL_SCOPE = '__global__';

/**
 * Static i18n key for the generic fallback label of an action type. Exhaustive
 * switch — no key interpolation, so the keys are extractable and a new action
 * type fails the type-check rather than surfacing a raw key at runtime.
 */
function genericLabelKey(actionType: HistoryActionType): string {
  switch (actionType) {
    case 'CREATE':
      return 'history.generic.create';
    case 'UPDATE':
      return 'history.generic.update';
    case 'DELETE':
      return 'history.generic.delete';
  }
}

function useActiveScope(): string {
  const { pathname } = useLocation();
  return registry.getByRoute(pathname)?.id ?? GLOBAL_SCOPE;
}

export function HistoryPanel() {
  const { t } = useTranslation();
  const scope = useActiveScope();

  const scopeState = useHistoryStore((s) => s.scopes[scope]);
  const entries = scopeState?.entries ?? [];
  const pointer = scopeState?.pointer ?? -1;
  const canUndo = pointer >= 0;
  const canRedo = scopeState ? pointer < scopeState.entries.length - 1 : false;

  const [persistOn, setPersistOn] = useState(isHistoryPersistenceEnabled);

  const handleUndo = useCallback(() => {
    void useHistoryStore.getState().undo(scope);
  }, [scope]);

  const handleRedo = useCallback(() => {
    void useHistoryStore.getState().redo(scope);
  }, [scope]);

  const handleClear = useCallback(() => {
    useHistoryStore.getState().clearScope(scope);
  }, [scope]);

  const handleJumpTo = useCallback(
    (entryId: number) => {
      void useHistoryStore.getState().jumpTo(scope, entryId);
    },
    [scope],
  );

  const handleTogglePersist = useCallback(() => {
    setPersistOn((on) => {
      if (on) {
        void disableHistoryPersistence(HISTORY_PERSIST_KEY);
        return false;
      }
      enableHistoryPersistence();
      // Flush the current in-memory log to IndexedDB now (persist writes on change).
      useHistoryStore.setState((s) => ({ scopes: { ...s.scopes } }));
      return true;
    });
  }, []);

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-border/30 px-2 py-1.5">
        <IconButtonWithTooltip
          icon={<Undo2 className="h-4 w-4" strokeWidth={1.5} />}
          tooltip={t('history.undo')}
          onClick={handleUndo}
          disabled={!canUndo}
          side="bottom"
        />
        <IconButtonWithTooltip
          icon={<Redo2 className="h-4 w-4" strokeWidth={1.5} />}
          tooltip={t('history.redo')}
          onClick={handleRedo}
          disabled={!canRedo}
          side="bottom"
        />
        <div className="flex-1" />
        <IconButtonWithTooltip
          icon={
            <Database
              className={cn('h-4 w-4', persistOn && 'text-[hsl(var(--primary))]')}
              strokeWidth={1.5}
            />
          }
          tooltip={t(persistOn ? 'history.persistOn' : 'history.persistOff')}
          onClick={handleTogglePersist}
          side="bottom"
        />
        <IconButtonWithTooltip
          icon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
          tooltip={t('history.clear')}
          onClick={handleClear}
          disabled={entries.length === 0}
          side="bottom"
        />
      </div>

      {/* Entry list */}
      <div className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2">
        {entries.length === 0 && (
          <p className="py-8 text-center text-xs text-muted-foreground">{t('history.empty')}</p>
        )}
        {entries.length > 0 &&
          // Render newest first (reversed)
          [...entries].reverse().map((entry, reversedIdx) => {
            const realIdx = entries.length - 1 - reversedIdx;
            const isActive = realIdx === pointer;
            const isUndone = realIdx > pointer;

            const button = (
              <button
                onClick={() => handleJumpTo(entry.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors duration-200',
                  'hover:bg-muted/50',
                  isActive &&
                    'border-l-2 border-[var(--module-accent,hsl(var(--primary)))] bg-muted/30',
                  isUndone && 'opacity-40',
                  !isActive && !isUndone && 'border-l-2 border-transparent',
                  entry.stale && 'text-muted-foreground line-through decoration-1',
                )}
              >
                {entry.icon && (
                  <DynamicIcon
                    name={entry.icon}
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.5}
                  />
                )}
                <span className="flex-1 truncate">
                  {t(entry.labelKey, {
                    defaultValue: t(genericLabelKey(entry.descriptor.actionType)),
                  })}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {formatRelativeTime(entry.timestamp, t)}
                </span>
              </button>
            );

            // Stale entries explain why they are view-only via the shared Tooltip
            // primitive (HTML title= is forbidden for tooltips).
            return entry.stale ? (
              <Tooltip key={entry.id}>
                <TooltipTrigger asChild>{button}</TooltipTrigger>
                <TooltipContent side="bottom">{t('history.staleHint')}</TooltipContent>
              </Tooltip>
            ) : (
              <div key={entry.id}>{button}</div>
            );
          })}
      </div>
    </div>
  );
}
