import { motion } from 'motion/react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// BIOCHEM BAR — Animated vertical bar with gradient color thresholds
// ═══════════════════════════════════════════════════════════════════════════

interface BiochemBarProps {
  readonly label: string;
  readonly fullLabel: string;
  readonly percentage: number | null;
  /** Custom thresholds for color breakpoints (defaults: high=70, medium=40) */
  readonly thresholds?: { high: number; medium: number };
}

function getBarColor(
  percentage: number | null,
  thresholds: { high: number; medium: number },
): string {
  if (percentage === null) return 'bg-muted';
  if (percentage >= thresholds.high) {
    return 'bg-gradient-to-t from-emerald-500 to-emerald-400 dark:from-emerald-600 dark:to-emerald-500';
  }
  if (percentage >= thresholds.medium) {
    return 'bg-gradient-to-t from-amber-500 to-amber-400 dark:from-amber-600 dark:to-amber-500';
  }
  return 'bg-gradient-to-t from-rose-500 to-rose-400 dark:from-rose-600 dark:to-rose-500';
}

export function BiochemBar({
  label,
  fullLabel,
  percentage,
  thresholds = { high: 70, medium: 40 },
}: BiochemBarProps) {
  const barColor = getBarColor(percentage, thresholds);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="group flex flex-col items-center gap-1">
          {/* Bar container */}
          <div className="relative h-8 w-6 overflow-hidden rounded-md bg-muted/40 ring-1 ring-border/20 ring-inset dark:bg-muted/20">
            {percentage !== null && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${percentage}%` }}
                transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
                className={cn('absolute inset-x-0 bottom-0 rounded-b-[3px]', barColor)}
              />
            )}
          </div>
          {/* Label */}
          <span className="text-[9px] leading-none font-medium text-muted-foreground transition-colors group-hover:text-foreground">
            {label}
          </span>
          {/* Value */}
          <span className="text-[10px] leading-none text-muted-foreground/80 tabular-nums">
            {percentage !== null ? `${percentage}%` : '—'}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="top">{`${fullLabel}: ${percentage ?? '—'}%`}</TooltipContent>
    </Tooltip>
  );
}
