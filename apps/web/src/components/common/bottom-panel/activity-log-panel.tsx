import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings, Trash2 } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';

import { ENTRY_TYPE_COLOR, ENTRY_TYPE_ICON, formatTimestamp } from './constants';

export function ActivityLogPanel() {
  const { t } = useTranslation();
  const activityLog = useBottomPanelStore((s) => s.activityLog);
  const clearLog = useBottomPanelStore((s) => s.clearLog);
  const listRef = useRef<HTMLDivElement>(null);

  if (activityLog.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground/60">
        {t('bottomPanel.noOutput')}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header with clear button */}
      <div className="flex items-center justify-end border-b border-border/20 px-3 py-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={clearLog}
              className="flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Trash2 className="h-3 w-3" />
              {t('bottomPanel.clearLog')}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">{t('bottomPanel.clearLog')}</TooltipContent>
        </Tooltip>
      </div>

      {/* Log entries */}
      <div ref={listRef} className="flex-1 overflow-y-auto font-mono text-[11px] leading-relaxed">
        {activityLog.map((entry) => {
          const TypeIcon = ENTRY_TYPE_ICON[entry.type] ?? Settings;
          const typeColor = ENTRY_TYPE_COLOR[entry.type] ?? 'text-muted-foreground';
          return (
            <div
              key={entry.id}
              className="flex items-start gap-2 px-3 py-0.5 transition-colors hover:bg-muted/30"
            >
              <span className="w-16 shrink-0 text-muted-foreground/60 tabular-nums">
                {formatTimestamp(entry.timestamp)}
              </span>
              <TypeIcon className={cn('mt-0.5 h-3 w-3 shrink-0', typeColor)} />
              <span className="flex-1 break-words text-foreground/90">
                {entry.message}
                {entry.detail && (
                  <span className="ml-1 text-muted-foreground/60">{entry.detail}</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
