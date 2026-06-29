import { type ReactNode } from 'react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// WIDGET WRAPPER - Consistent container for all dashboard widgets
// Provides uniform card styling (border, bg, padding)
// Fills the grid cell provided by react-grid-layout
//
// Uses CSS @container so child widgets can use container query variants
// (@xs:, @sm:, @md:, @lg:) to adapt to their own size, not the viewport.
// ═══════════════════════════════════════════════════════════════════════════

interface DashboardWidgetWrapperProps {
  children: ReactNode;
  className?: string;
}

export function DashboardWidgetWrapper({
  children,
  className,
}: Readonly<DashboardWidgetWrapperProps>) {
  return (
    <div className={cn('@container h-full w-full overflow-hidden rounded-xl bg-card', className)}>
      <div className="h-full overflow-hidden p-2.5 @xs:p-3 @sm:p-4">{children}</div>
    </div>
  );
}
