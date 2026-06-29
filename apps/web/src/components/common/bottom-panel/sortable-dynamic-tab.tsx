import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { cn } from '@/lib/utils';
import type { DynamicBottomTab } from '@/stores/bottom-panel-store';

interface SortableDynamicTabProps {
  tab: DynamicBottomTab;
  isActive: boolean;
  isCompact: boolean;
  onClick: () => void;
  /** Keyboard reorder alternative to drag (#307): Alt+Arrow moves by one slot. */
  onMove?: (direction: -1 | 1) => void;
}

export function SortableDynamicTab({
  tab,
  isActive,
  isCompact,
  onClick,
  onMove,
}: Readonly<SortableDynamicTabProps>) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: tab.id,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.15 : undefined,
  };

  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      role="tab"
      aria-selected={isActive}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          onMove?.(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      className={cn(
        'flex items-center gap-1.5 px-3 text-xs font-medium transition-colors select-none',
        isCompact ? 'py-1' : 'py-1.5',
        isActive
          ? 'border-b-2 text-foreground'
          : 'pb-[2px] text-muted-foreground hover:text-foreground',
      )}
      style={
        isActive
          ? {
              ...style,
              borderBottomColor:
                tab.accentColor ?? 'color-mix(in srgb, var(--color-foreground) 25%, transparent)',
            }
          : style
      }
    >
      <DynamicIcon name={tab.icon} className="h-3.5 w-3.5" />
      {t(tab.labelKey)}
    </button>
  );
}
