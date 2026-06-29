import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// DANGER ZONE — Visually distinct container for destructive container actions
//
// AgDR-0202 (settings extension): destructive scope changes live in a
// dedicated, clearly bounded section (GitHub Danger-Zone pattern), separated
// from routine settings, with labeled triggers + confirmation behind them.
// ═══════════════════════════════════════════════════════════════════════════

interface DangerZoneProps {
  children: ReactNode;
  /** Section title. Default: t('common.dangerZone') */
  title?: string;
  className?: string;
}

export function DangerZone({ children, title, className }: Readonly<DangerZoneProps>) {
  const { t } = useTranslation();
  return (
    <section
      aria-label={title ?? t('common.dangerZone')}
      className={cn('@container rounded-md border border-destructive/30 p-3', className)}
    >
      <h3 className="mb-2 text-xs font-semibold text-destructive">
        {title ?? t('common.dangerZone')}
      </h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
