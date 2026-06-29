import { type MouseEvent as ReactMouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { motion } from 'motion/react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { getAccentForPath } from '@/lib/accent-colors';
import { cn } from '@/lib/utils';
import { type ActivityBarItem, type ActivityBarPosition } from '@/stores/activity-bar-store';

import { ItemBadge } from './item-badge';
import { getItemLabelKey, useActivityBarDensity } from './utils';

// The tooltip sits on the opposite side of the activity bar (a left rail shows
// its tooltip to the right, etc.). Maps the bar position to the Radix side.
const TOOLTIP_SIDE_BY_BAR: Record<ActivityBarPosition, 'top' | 'bottom' | 'left' | 'right'> = {
  left: 'right',
  right: 'left',
  top: 'bottom',
  bottom: 'top',
};

// ─── Panel Icon (toggle sidebar panel) ──────────────────────────────────

function getIndicatorPositionClass(
  isHorizontal: boolean,
  indicatorOnTop: boolean,
  indicatorSide: 'left' | 'right',
): string {
  if (isHorizontal) {
    return cn('right-1.5 left-1.5 h-[2px]', indicatorOnTop ? 'top-0' : 'bottom-0');
  }
  return cn('top-1.5 bottom-1.5 w-[2px]', indicatorSide === 'right' ? 'right-0' : 'left-0');
}

function getDotPositionClass(
  isHorizontal: boolean,
  indicatorOnTop: boolean,
  indicatorSide: 'left' | 'right',
): string {
  if (isHorizontal) {
    return cn('left-1/2 -translate-x-1/2', indicatorOnTop ? 'top-0.5' : 'bottom-0.5');
  }
  return cn(indicatorSide === 'right' ? 'right-1' : 'left-1', 'top-1/2 -translate-y-1/2');
}

export interface PanelIconProps {
  item: ActivityBarItem;
  isActive: boolean;
  /** Whether this panel is part of a multi-panel stack */
  isStacked?: boolean;
  badge?: number;
  onToggle: (e?: ReactMouseEvent<HTMLElement>) => void;
  /** Side of the active indicator bar. Default: 'left' (panels gauche). Use 'right' for secondary sidebar. */
  indicatorSide?: 'left' | 'right';
  /** Position of the activity bar for tooltip direction */
  barPosition?: ActivityBarPosition;
}

export function PanelIcon({
  item,
  isActive,
  isStacked,
  badge,
  onToggle,
  indicatorSide = 'left',
  barPosition = 'left',
}: Readonly<PanelIconProps>) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { btnSize, iconSize } = useActivityBarDensity();
  const label = t(getItemLabelKey(item.id));
  const isHorizontal = barPosition === 'top' || barPosition === 'bottom';
  const indicatorOnTop = barPosition === 'bottom';

  // Navigation indicator: colored on module pages, neutral on system pages
  const accentColor = getAccentForPath(pathname);
  const indicatorStyle = accentColor ? { backgroundColor: accentColor } : undefined;
  const indicatorClass = accentColor
    ? 'absolute rounded-full'
    : 'absolute rounded-full system-indicator';
  const indicatorPositionClass = getIndicatorPositionClass(
    isHorizontal,
    indicatorOnTop,
    indicatorSide,
  );
  const dotPositionClass = getDotPositionClass(isHorizontal, indicatorOnTop, indicatorSide);
  const dotStyle = accentColor
    ? { backgroundColor: `color-mix(in srgb, ${accentColor} 60%, transparent)` }
    : undefined;

  // When both panels are active (stacked mode), don't use layoutId
  // to avoid motion conflicts with duplicate layoutIds.
  const useAnimatedIndicator = isActive && !isStacked;

  // Badge count is visual-only (rendered in <ItemBadge>); fold it into the
  // accessible name so screen-reader users get the same information. Kept as a
  // bare "label (n)" so no new locale key is required (STRICT: reuse common.*).
  const accessibleLabel = badge && badge > 0 ? `${label} (${badge})` : label;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={(e) => onToggle(e)}
          aria-label={accessibleLabel}
          aria-pressed={isActive}
          className={cn(
            'relative flex items-center justify-center rounded-lg',
            btnSize,
            'group transition-all duration-200',
            isActive
              ? 'text-foreground'
              : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
          )}
        >
          {/* Animated indicator (single active panel — normal/tabs mode) */}
          {useAnimatedIndicator && (
            <motion.div
              layoutId={`activity-bar-indicator-${indicatorSide}`}
              className={cn(indicatorClass, indicatorPositionClass)}
              style={indicatorStyle}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          )}
          {/* Static indicator (both active in stacked mode) */}
          {isActive && isStacked && (
            <div className={cn(indicatorClass, indicatorPositionClass)} style={indicatorStyle} />
          )}
          {/* Stacked dot: in stack but not the visible tab (tabs mode) */}
          {isStacked && !isActive && (
            <div
              className={cn(
                'absolute h-1 w-1 rounded-full',
                accentColor ? '' : 'system-dot',
                dotPositionClass,
              )}
              style={dotStyle}
            />
          )}
          {item.svgIcon ? (
            // Product modules keep their FULL-COLOUR brand icon on the rail — the icon
            // is the module's identity and is never recoloured (app-suite paradigm:
            // Google/Odoo/Slack). The rail is a product app-switcher here, not a mono
            // workbench; the active state is shown by the rail indicator, not an icon
            // tint (AgDR-LOCAL-0031).
            <img
              src={`/module-icons/${item.svgIcon}.svg`}
              alt=""
              aria-hidden
              className={cn(iconSize, 'object-contain', !isActive && 'opacity-80')}
            />
          ) : (
            <DynamicIcon name={item.icon} className={cn(iconSize, isActive && 'text-foreground')} />
          )}
          <ItemBadge count={badge ?? 0} />
        </button>
      </TooltipTrigger>
      <TooltipContent side={TOOLTIP_SIDE_BY_BAR[barPosition]}>{label}</TooltipContent>
    </Tooltip>
  );
}
