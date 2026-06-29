import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// ─── Collapsible Section (shared by Explorer sections) ──────────────────

interface CollapsibleSectionProps {
  icon: ReactNode;
  label: string;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function CollapsibleSection({
  icon,
  label,
  count,
  isOpen,
  onToggle,
  children,
}: Readonly<CollapsibleSectionProps>) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-2 px-2 py-1 text-xs font-medium tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
      >
        {icon}
        <span className="flex-1 text-left">{label}</span>
        <span className="text-[10px] tabular-nums">{count}</span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="mt-0.5 space-y-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
