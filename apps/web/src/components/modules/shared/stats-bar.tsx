import { Fragment, type ReactNode } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';

import type { StatItem } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE CONTEXT BAR - Context slot + quick statistics display
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleContextBarProps {
  stats: StatItem[];
  /** Optional ReactNode rendered on the left, before stats (e.g. CollectionSelector) */
  leadingSlot?: ReactNode;
  /** Optional ReactNode rendered on the right, after stats (e.g. view toggle) */
  trailingSlot?: ReactNode;
  className?: string;
}

export function ModuleContextBar({
  stats,
  leadingSlot,
  trailingSlot,
  className,
}: Readonly<ModuleContextBarProps>) {
  const d = useDensity();

  return (
    <div
      data-tour="stats-bar"
      className={cn(
        'flex flex-wrap items-center',
        d.statsBarGap,
        d.statsBarPadding,
        'rounded-xl',
        'bg-card',
        className,
      )}
    >
      {leadingSlot && (
        <div
          className={cn(
            'w-full border-b border-border/30 pb-2 md:w-auto md:border-b-0 md:pb-0',
            d.contextBarLeadingPadding,
          )}
        >
          {leadingSlot}
        </div>
      )}
      {leadingSlot && stats.length > 0 && <div className="hidden h-8 w-px bg-border/50 md:block" />}
      {stats.map((stat, index) => (
        <Fragment key={stat.label}>
          <StatCard stat={stat} index={index} />
          {index < stats.length - 1 && <div className="hidden h-8 w-px bg-border/50 md:block" />}
        </Fragment>
      ))}
      {trailingSlot && (
        <>
          {(Boolean(leadingSlot) || stats.length > 0) && (
            <div className="hidden h-8 w-px bg-border/50 md:block" />
          )}
          <div className="ml-auto">{trailingSlot}</div>
        </>
      )}
    </div>
  );
}

// ─── Single Stat Card ───
interface StatCardProps {
  stat: StatItem;
  index: number;
}

function StatCard({ stat, index }: Readonly<StatCardProps>) {
  const Icon = stat.icon;

  const getTrendIcon = () => {
    if (!stat.trend) return null;
    switch (stat.trend.direction) {
      case 'up':
        return <TrendingUp className="h-3 w-3" />;
      case 'down':
        return <TrendingDown className="h-3 w-3" />;
      default:
        return <Minus className="h-3 w-3" />;
    }
  };

  const getTrendColor = () => {
    if (!stat.trend) return '';
    switch (stat.trend.direction) {
      case 'up':
        return 'text-success';
      case 'down':
        return 'text-destructive';
      default:
        return 'text-muted-foreground';
    }
  };

  const getValueColor = () => {
    switch (stat.color) {
      case 'success':
        return 'text-success';
      case 'warning':
        return 'text-warning';
      case 'destructive':
        return 'text-destructive';
      default:
        return 'text-foreground';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex items-center gap-3"
    >
      {Icon && (
        <div className="rounded-lg bg-primary/10 p-2">
          <Icon className="h-4 w-4 text-primary" />
        </div>
      )}
      <div>
        <div className="flex items-baseline gap-2">
          <span className={cn('text-xl font-bold', getValueColor())}>{stat.value}</span>
          {stat.trend && (
            <span className={cn('flex items-center gap-0.5 text-xs font-medium', getTrendColor())}>
              {getTrendIcon()}
              {stat.trend.value}%
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground">{stat.label}</span>
      </div>
    </motion.div>
  );
}
