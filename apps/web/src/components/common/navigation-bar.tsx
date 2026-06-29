import { type ReactNode, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useRouteHistoryStore } from '@/stores/route-history-store';

// ═══════════════════════════════════════════════════════════════════════════
// NAVIGATION BAR — Address bar with back/forward + breadcrumbs
//
// Like a browser address bar: [←][→] + route breadcrumbs.
// Used standalone in classic mode (gap Arc) and embedded in TitleBar (IDE).
// Undo/redo is NOT here — it is the global Ctrl+Z/Y keybinding in both modes
// (AgDR-LOCAL-0024: classic = keyboard-only, no toolbar button; the IDE adds
// the History Panel browser). The cluster top-right is utility-nav only (NN/g).
// ═══════════════════════════════════════════════════════════════════════════

interface NavigationBarProps {
  /** Additional class names for the container */
  className?: string;
  /** Compact mode (smaller buttons) — used when embedded in TitleBar */
  compact?: boolean;
  /** Right-zone slot — the utility cluster in classic mode (account/settings/bell) */
  rightSlot?: ReactNode;
}

export function NavigationBar({ className, compact, rightSlot }: Readonly<NavigationBarProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canGoBack = useRouteHistoryStore((s) => s.canGoBack());
  const canGoForward = useRouteHistoryStore((s) => s.canGoForward());

  const handleBack = useCallback(() => {
    const path = useRouteHistoryStore.getState().goBack();
    if (path) void navigate(path);
  }, [navigate]);

  const handleForward = useCallback(() => {
    const path = useRouteHistoryStore.getState().goForward();
    if (path) void navigate(path);
  }, [navigate]);

  const iconSize = compact ? 'h-3 w-3' : 'h-3.5 w-3.5';
  const btnSize = compact ? 'h-5 w-5' : 'h-6 w-6';
  const btnClass = cn(
    'inline-flex items-center justify-center rounded-sm transition-colors',
    'text-foreground/70 hover:bg-muted/40 hover:text-foreground',
    'disabled:cursor-default disabled:opacity-30',
    btnSize,
  );

  return (
    <div className={cn('flex min-w-0 items-center gap-1', className)}>
      {/* Back / Forward buttons */}
      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={handleBack}
              disabled={!canGoBack}
              className={btnClass}
              aria-label={t('navigation.back')}
            >
              <ArrowLeft className={iconSize} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            {t('navigation.back')}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={handleForward}
              disabled={!canGoForward}
              className={btnClass}
              aria-label={t('navigation.forward')}
            >
              <ArrowRight className={iconSize} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            {t('navigation.forward')}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Breadcrumbs */}
      <Breadcrumbs className="min-w-0 flex-1" forceVisible />

      {/* Utility cluster (account/settings/bell) — classic header, top-right (NN/g) */}
      {rightSlot}
    </div>
  );
}
