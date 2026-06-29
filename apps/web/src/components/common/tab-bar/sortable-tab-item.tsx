import { type CSSProperties, type MouseEvent as ReactMouseEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Pin, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { ModuleIcon } from '@/components/ui/module-icon';
import { getAccentForPath } from '@/lib/accent-colors';
import { cn } from '@/lib/utils';

import type { SortableTabItemProps } from './types';

type SizeMode = SortableTabItemProps['sizeMode'];

function getTabColorClass(isActive: boolean, path: string): string {
  if (!isActive) return 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground';
  return getAccentForPath(path)
    ? 'text-white shadow-sm'
    : 'bg-primary/10 text-foreground shadow-sm';
}

function getPaddingClass(iconOnly: boolean, sizeMode: SizeMode, isCompact: boolean): string {
  if (iconOnly) return isCompact ? 'px-2 py-0.5' : 'px-2.5 py-1.5';
  if (sizeMode === 'mini') return isCompact ? 'px-1.5 py-0.5' : 'px-2 py-1.5';
  if (sizeMode === 'shrunk') return isCompact ? 'px-2 py-0.5' : 'px-2.5 py-1.5';
  return isCompact ? 'px-2 py-0.5' : 'px-3 py-1.5';
}

function getGapClass(iconOnly: boolean, sizeMode: SizeMode, isCompact: boolean): string {
  if (iconOnly || sizeMode === 'mini') return 'gap-1';
  return isCompact ? 'gap-2' : 'gap-2.5';
}

function getMaxTitleWidth(
  iconOnly: boolean,
  sizeMode: SizeMode,
  isCompact: boolean,
): number | undefined {
  if (iconOnly) return undefined;
  if (sizeMode === 'mini') return isCompact ? 32 : 40;
  if (sizeMode === 'shrunk') return isCompact ? 56 : 72;
  return isCompact ? 100 : 120;
}

interface TabCloseButtonProps {
  isActive: boolean;
  isCompact: boolean;
  iconOnly: boolean;
  onClose: (e: ReactMouseEvent<HTMLElement>) => void;
}

function TabCloseButton({ isActive, isCompact, iconOnly, onClose }: Readonly<TabCloseButtonProps>) {
  const { t } = useTranslation();
  const iconOnlyActiveClass = isActive
    ? 'bg-accent text-white'
    : 'bg-muted text-muted-foreground hover:text-foreground';
  const inlineActiveClass = isActive
    ? 'text-white/60 hover:bg-white/20 hover:text-white'
    : 'text-muted-foreground hover:bg-muted hover:text-foreground';
  const closeButtonClass = iconOnly
    ? cn('absolute -top-1 -right-1 shrink-0 rounded p-0.5 transition-colors', iconOnlyActiveClass)
    : cn('shrink-0 rounded p-0.5 transition-colors', inlineActiveClass);
  let closeIconClass: string;
  if (iconOnly) {
    closeIconClass = 'h-2 w-2';
  } else if (isCompact) {
    closeIconClass = 'h-2.5 w-2.5';
  } else {
    closeIconClass = 'h-3 w-3';
  }
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.1 }}
      onClick={onClose}
      aria-label={t('tabs.closeTab')}
      className={closeButtonClass}
    >
      <X className={closeIconClass} aria-hidden="true" />
    </motion.button>
  );
}

export function SortableTabItem({
  tab,
  isActive,
  sizeMode,
  isCompact,
  groupColor,
  onActivate,
  onClose,
  onContextMenu,
  onMove,
  groupId,
}: Readonly<SortableTabItemProps>) {
  const [isHovered, setIsHovered] = useState(false);
  const isPinned = tab.pinned ?? false;
  const iconOnly = sizeMode === 'icon-only';

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: tab.id,
    data: { type: 'tab', id: tab.id, source: groupId } as const,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.15 : undefined,
  };

  const paddingClass = getPaddingClass(iconOnly, sizeMode, isCompact);
  const gapClass = getGapClass(iconOnly, sizeMode, isCompact);
  const textSizeClass = isCompact || sizeMode !== 'full' ? 'text-xs' : 'text-sm';
  const maxTitleWidth = getMaxTitleWidth(iconOnly, sizeMode, isCompact);

  const tabElement = (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      role="tab"
      aria-selected={isActive}
      tabIndex={isActive ? 0 : -1}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onActivate();
          return;
        }
        // Keyboard reorder alternative to drag (#307): Alt+Arrow moves the
        // focused tab by one slot (plain arrows stay reserved for roving focus).
        if (onMove && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          onMove(e.key === 'ArrowLeft' ? -1 : 1);
          return;
        }
        // APG tabs keyboard contract (#318): roving focus via arrow keys so
        // inactive tabs (tabIndex=-1) are reachable. Left/Right move + activate
        // (focus-follows-selection); Home/End jump to the first/last tab.
        // Sibling-aware via the DOM so no prop threading through the parent is
        // needed; activating a sibling fires its own onActivate via .click().
        const NAV_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!NAV_KEYS.includes(e.key)) return;
        e.preventDefault();
        const current = e.currentTarget;
        const siblings = Array.from(
          current.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [],
        );
        const index = siblings.indexOf(current);
        if (index === -1) return;
        let nextIndex: number;
        if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = siblings.length - 1;
        else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + siblings.length) % siblings.length;
        else nextIndex = (index + 1) % siblings.length;
        const target = siblings[nextIndex];
        target?.focus();
        target?.click();
      }}
      {...listeners}
      data-active={isActive ? 'true' : undefined}
      className={cn(
        'relative flex cursor-pointer items-center rounded-t-lg',
        'shrink-0 border-b-0 transition-all duration-150 select-none',
        gapClass,
        paddingClass,
        textSizeClass,
        getTabColorClass(isActive, tab.path),
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onActivate}
      onContextMenu={onContextMenu}
      onMouseDown={(e) => {
        if (e.button === 1) {
          e.preventDefault();
          if (!isPinned) onClose(e);
        }
      }}
    >
      {/* Active background (colored for modules, neutral for system) */}
      {isActive && getAccentForPath(tab.path) && (
        <div
          className="absolute inset-0 rounded-t-lg"
          style={{ backgroundColor: getAccentForPath(tab.path)! }}
        />
      )}

      {/* Group color stripe */}
      {groupColor && (
        <div
          className="absolute top-0 right-0 left-0 z-10 h-[2px] rounded-t-lg"
          style={{ backgroundColor: groupColor }}
        />
      )}

      {/* Content */}
      <div className={cn('relative z-10 flex items-center', gapClass)}>
        {isPinned && iconOnly ? (
          <Pin className={cn('shrink-0', isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5')} />
        ) : (
          <ModuleIcon
            icon={tab.icon}
            svgIcon={tab.svgIcon}
            className={isCompact ? 'h-3 w-3 shrink-0' : 'h-4 w-4 shrink-0'}
            noScale
          />
        )}

        {!iconOnly && (
          <span className="truncate" style={{ maxWidth: maxTitleWidth }}>
            {tab.title}
          </span>
        )}

        {isPinned && !iconOnly && (
          <Pin
            className={cn(
              'shrink-0 text-muted-foreground/60',
              isCompact ? 'h-2 w-2' : 'h-2.5 w-2.5',
            )}
          />
        )}

        {/* Close button */}
        <AnimatePresence>
          {!isPinned && (isHovered || isActive) && (
            <TabCloseButton
              isActive={isActive}
              isCompact={isCompact}
              iconOnly={iconOnly}
              onClose={onClose}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  if (!iconOnly) return tabElement;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{tabElement}</TooltipTrigger>
      <TooltipContent side="bottom">{tab.title}</TooltipContent>
    </Tooltip>
  );
}
