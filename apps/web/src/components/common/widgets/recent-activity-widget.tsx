import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Clock } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { formatRelativeTime } from '@/lib/format-time';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores';

import { DashboardWidgetWrapper } from './widget-wrapper';

// ═══════════════════════════════════════════════════════════════════════════
// RECENT ACTIVITY WIDGET - Shows recently visited modules
//
// Container-query responsive:
//   < @xs  → icon + truncated title only
//   >= @xs → full row with timestamp + arrow
// ═══════════════════════════════════════════════════════════════════════════

export function RecentActivityWidget() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { recentModules } = useWorkspaceStore();

  // Filter out action-type recents, show only navigation
  const navRecents = recentModules.filter((r) => r.type !== 'action').slice(0, 5);

  return (
    <DashboardWidgetWrapper>
      <div className="flex h-full flex-col gap-2">
        <h3 className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span className="hidden @3xs:inline">{t('dashboard.widgets.recentActivity')}</span>
        </h3>

        <div className="min-h-0 flex-1 scrollbar-thin overflow-y-auto">
          {navRecents.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground/60">
              <Clock className="mb-2 h-6 w-6 opacity-40" />
              <p className="text-xs">{t('dashboard.noRecentActivity')}</p>
            </div>
          ) : (
            <div className="grid h-full auto-rows-fr gap-0.5">
              {navRecents.map((recent) => (
                <button
                  key={`${recent.path}-${recent.timestamp}`}
                  onClick={() => void navigate(recent.path)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 text-left @xs:gap-2.5 @xs:px-2.5',
                    'text-muted-foreground hover:text-foreground',
                    'group transition-all duration-150 hover:bg-muted/30',
                  )}
                >
                  <span className="shrink-0 opacity-70 transition-opacity group-hover:opacity-100">
                    <DynamicIcon name={recent.icon} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{recent.title}</p>
                  </div>
                  <span className="hidden shrink-0 text-[10px] text-muted-foreground/50 @xs:inline">
                    {formatRelativeTime(recent.timestamp, t)}
                  </span>
                  <ArrowRight className="hidden h-3 w-3 shrink-0 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-50 @xs:block" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardWidgetWrapper>
  );
}
