import { type ComponentType, isValidElement, type ReactNode } from 'react';
import { type LucideIcon, Search } from 'lucide-react';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// EMPTY STATE - Placeholder when no data
// ═══════════════════════════════════════════════════════════════════════════

interface EmptyStateProps {
  /** Lucide icon component OR pre-rendered ReactNode (e.g. DynamicIcon) */
  readonly icon?: LucideIcon | ReactNode;
  readonly title: string;
  readonly description?: string;
  readonly action?: ReactNode;
  readonly className?: string;
}

function resolveIconElement(icon: LucideIcon | ReactNode | undefined): ReactNode {
  if (!icon) {
    return <Search className="h-8 w-8 text-muted-foreground/50" />;
  }
  // Already a rendered element (e.g. <Bell/>, <DynamicIcon/>) — render as-is.
  if (isValidElement(icon)) {
    return icon;
  }
  // A component TYPE — a plain function OR a forwardRef/memo object. Lucide icons
  // are forwardRef objects (`{$$typeof, render}`), so a `typeof === 'function'`
  // test alone misses them and the bare object would be rendered as an invalid
  // React child (crash). Instantiate any component type here.
  if (typeof icon === 'function' || (typeof icon === 'object' && '$$typeof' in icon)) {
    const Icon = icon as ComponentType<{ className?: string }>;
    return <Icon className="h-8 w-8 text-muted-foreground/50" />;
  }
  return icon;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  const iconElement = resolveIconElement(icon);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex flex-col items-center justify-center px-4 py-16 text-center', className)}
    >
      <div className="mb-4 rounded-full bg-muted/30 p-4">{iconElement}</div>
      <h3 className="mb-1 text-lg font-medium text-foreground">{title}</h3>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}
