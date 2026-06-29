import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';

// ─── Detail Panel Content (no portal, no overlay) ───
// Used by detail components rendered within CollectionLayout's portal.
// Provides the same header + content + actions structure as DetailPanel
// but without self-portaling. The parent layout handles positioning.

interface DetailPanelContentProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function DetailPanelContent({
  title,
  subtitle,
  badge,
  children,
  actions,
  className,
}: Readonly<DetailPanelContentProps>) {
  const d = useDensity();

  return (
    <div className={cn('flex h-full flex-col overflow-hidden', className)}>
      {/* Header */}
      <div className={cn('flex items-center gap-2 border-b border-border/50 px-3 py-2')}>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
        {badge}
      </div>
      {subtitle && (
        <div className="border-b border-border/20 bg-muted/20 px-3 py-1">
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
      )}

      {/* Content */}
      <div className={cn('flex-1 overflow-y-auto', d.detailPadding)}>{children}</div>

      {/* Actions */}
      {actions && (
        <div className={cn('@container border-t border-border/50 bg-muted/20', d.detailPadding)}>
          {actions}
        </div>
      )}
    </div>
  );
}

// ─── Detail Section ───
interface DetailSectionProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

export function DetailSection({ title, children, className }: Readonly<DetailSectionProps>) {
  const d = useDensity();

  return (
    <div className={cn(d.detailSectionGap, className)}>
      <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
