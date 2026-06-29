import { useTranslation } from 'react-i18next';
import { Check, ChevronDown } from 'lucide-react';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { ToggleGroup } from '@/components/ui/toggle-group';
import type { ViewType } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';
import { useCollectionViewStore } from '@/stores/collection-view-store';

import { getViewEntry } from './registry';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION VIEW TOGGLE (AgDR-LOCAL-0021 + AgDR-0207 trip-wire (a)) — the
// representation control over a module's *declared* views (the standard
// catalogue subset + any module-specific custom views).
//
// AgDR-LOCAL-0025 (compact, weight ∝ frequency):
//   • exactly 2 views → a tiny icon-only segmented control (both visible, 1 click);
//   • 3+ views        → a single compact trigger (active view's icon) + a menu,
//                       opened on demand, so the band width stays ~1 icon instead
//                       of n×icon.
// Writes the chosen view id to the per-(user, collection) store; the dispatcher
// (CollectionView) renders the match. Direct imports (no barrels) keep views/
// cycle-free (dependency-cruiser no-circular, AgDR-0023).
// ═══════════════════════════════════════════════════════════════════════════

interface CollectionViewToggleProps {
  /** Persistence key (the module key, or moduleKey:collectionId). */
  collectionKey: string;
  /** The module's declared standard view subset (AgDR-0207 catalogue). */
  views: ViewType[];
  /** Module-specific custom view ids (AgDR-0207 trip-wire (a)), appended after `views`. */
  customViews?: string[];
  /** The currently active view id. */
  view: string;
}

export function CollectionViewToggle({
  collectionKey,
  views,
  customViews,
  view,
}: Readonly<CollectionViewToggleProps>) {
  const { t } = useTranslation();
  const setView = useCollectionViewStore((s) => s.setView);

  const ids: string[] = [...views, ...(customViews ?? [])];
  if (ids.length < 2) return null;

  const label = (id: string): string => {
    const entry = getViewEntry(id);
    return entry ? t(entry.labelKey, { defaultValue: entry.fallbackLabel }) : id;
  };
  const ariaLabel = t('common.viewMode', { defaultValue: 'View mode' });

  // Exactly 2 views → compact icon-only segmented control (both visible).
  if (ids.length === 2) {
    return (
      <ToggleGroup
        options={ids.map((id) => ({ value: id, label: label(id), icon: getViewEntry(id)?.icon }))}
        value={view}
        onChange={(v) => setView(collectionKey, v)}
        size="sm"
        iconOnly
        aria-label={ariaLabel}
      />
    );
  }

  // 3+ views → single compact trigger + menu (opened on demand).
  const current = getViewEntry(view);
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-muted-foreground hover:text-foreground"
              aria-label={ariaLabel}
            >
              {current?.icon && <DynamicIcon name={current.icon} className="h-4 w-4" />}
              <ChevronDown className="h-3 w-3 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{label(view)}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-[160px] glass-popover py-1">
        {ids.map((id) => {
          const entry = getViewEntry(id);
          const active = id === view;
          return (
            <DropdownMenuItem
              key={id}
              onClick={() => setView(collectionKey, id)}
              className="flex items-center gap-2"
            >
              {entry?.icon && (
                <DynamicIcon
                  name={entry.icon}
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
              )}
              <span className="flex-1">{label(id)}</span>
              {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
