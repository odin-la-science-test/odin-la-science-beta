import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { X } from 'lucide-react';

import type { DragMeta } from '@/components/common/shell-dnd-context';
import { cn } from '@/lib/utils';

import type { SortableTabProps } from './types';

export function SortableTab({
  panel,
  zone,
  isActive,
  density,
  onClick,
  onClose,
  onMove,
  showClose,
  multiTab,
}: Readonly<SortableTabProps>) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `sidebar-tab-${zone}-${panel.id}`,
    data: { type: 'sidebar-panel', id: panel.id, source: zone } satisfies DragMeta,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      role="tab"
      aria-selected={isActive}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick();
          return;
        }
        // Keyboard reorder alternative to drag (#307): Alt+Arrow moves the panel
        // tab by one slot within its zone.
        if (onMove && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          onMove(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      {...listeners}
      onClick={onClick}
      className={cn(
        'group/tab relative flex min-w-0 flex-1 cursor-pointer items-center gap-1 transition-colors select-none',
        density === 'compact' ? 'px-2 py-0.5' : 'px-2.5 py-1',
        isActive ? 'text-foreground' : 'text-muted-foreground/70 hover:text-muted-foreground',
        isDragging && 'z-50 opacity-30',
        'cursor-grab active:cursor-grabbing',
      )}
    >
      <span className="min-w-0 flex-1 truncate text-[10px] font-medium tracking-wider uppercase">
        {panel.label}
      </span>
      {showClose && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label={t('common.close')}
          className="shrink-0 rounded p-0.5 text-muted-foreground opacity-0 transition-all group-hover/tab:opacity-100 hover:bg-muted/40 hover:text-foreground focus-visible:opacity-100"
        >
          <X className="h-2.5 w-2.5" aria-hidden="true" />
        </button>
      )}
      {/* Active indicator — only shown when multiple tabs */}
      {multiTab && (
        <div
          className={cn(
            'absolute right-1 bottom-0 left-1 h-[1.5px] rounded-full transition-all',
            isActive ? 'opacity-100' : 'opacity-0',
          )}
          style={
            isActive ? { backgroundColor: panel.accentColor ?? 'hsl(var(--primary))' } : undefined
          }
        />
      )}
    </div>
  );
}
