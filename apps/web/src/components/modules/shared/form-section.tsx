import { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// FORM SECTION - Animated card with optional header for settings/form pages
// ═══════════════════════════════════════════════════════════════════════════

interface FormSectionProps {
  readonly id?: string;
  /** Stable, grep-able tour anchor (CONVENTIONS §"Guided tour"); rendered as data-tour. */
  readonly dataTour?: string;
  readonly title?: string;
  readonly description?: string;
  readonly icon?: LucideIcon;
  readonly delay?: number;
  readonly headerAction?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}

function getHeaderPadding(density: string): string {
  if (density === 'compact') return 'px-4 py-2.5';
  if (density === 'comfortable') return 'px-7 py-5';
  return 'px-6 py-4';
}

function getBodyPadding(density: string): string {
  if (density === 'compact') return 'p-4';
  if (density === 'comfortable') return 'p-7';
  return 'p-6';
}

export function FormSection({
  id,
  dataTour,
  title,
  description,
  delay = 0,
  headerAction,
  children,
  className,
}: FormSectionProps) {
  const d = useDensity();
  return (
    <motion.div
      id={id}
      data-tour={dataTour}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: delay * 0.05 }}
      className={cn('scroll-mt-16 rounded-xl border border-border/30 bg-card', className)}
    >
      {title && (
        <div
          className={cn(
            'flex items-center justify-between border-b border-border/30',
            getHeaderPadding(d.density),
          )}
        >
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {headerAction}
        </div>
      )}
      <div className={cn(getBodyPadding(d.density))}>{children}</div>
    </motion.div>
  );
}
