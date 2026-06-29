import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

import { cn } from '@/lib/utils';

// ─── Expandable List Item (panels activity bar) ─────────────────────────
// Shared component for expandable items in sidebar panels.
// The summary is always visible; children are shown on click.

export interface ExpandableListItemProps {
  expanded: boolean;
  onToggle: () => void;
  onCollapse?: () => void;
  summary: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ExpandableListItem({
  expanded,
  onToggle,
  onCollapse,
  summary,
  children,
  className,
}: Readonly<ExpandableListItemProps>) {
  return (
    <div className={cn('rounded-lg transition-colors', expanded && 'bg-muted/20', className)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && expanded) {
            e.stopPropagation();
            (onCollapse ?? onToggle)();
          }
        }}
        className="w-full text-left"
      >
        {summary}
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
