import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * Shared "no data" chrome for the collection views (DataTable + DataCardGrid):
 * a card surface (`overflow-hidden rounded-xl bg-card`) wrapping a centred muted
 * message. Single source of truth for the empty-shell look (radius, surface,
 * vertical rhythm, muted tone) — do NOT re-inline. `bordered` adds the card-grid's
 * surface border; further caller tweaks go via `className`.
 */
export function CollectionEmpty({
  message,
  className,
  bordered = false,
}: {
  readonly message: ReactNode;
  readonly className?: string;
  readonly bordered?: boolean;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl bg-card',
        bordered && 'border border-border',
        className,
      )}
    >
      <div className="flex items-center justify-center py-16 text-muted-foreground">{message}</div>
    </div>
  );
}
