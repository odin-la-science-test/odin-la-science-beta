import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';

import { cn } from '@/lib/utils';
import type { PanelZone } from '@/stores/panel-registry-store';

export function SidebarDropZone({
  zone,
  children,
  className,
}: Readonly<{
  zone: PanelZone;
  children: ReactNode;
  className?: string;
}>) {
  const { setNodeRef, isOver } = useDroppable({
    id: `sidebar-drop-${zone}`,
    data: { type: 'sidebar-zone', zone } as const,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex h-full flex-col overflow-hidden transition-all duration-150',
        isOver && 'bg-primary/[0.04] ring-1 ring-primary/30 ring-inset',
        className,
      )}
    >
      {children}
    </div>
  );
}
