import { Link } from 'react-router';

import { cn } from '@/lib/utils';

interface ModuleLinkProps {
  /** Route path to navigate to, e.g. '/lab/storage' */
  to: string;
  /** Entity ID to auto-select in the target module */
  entityId?: number;
  /** Optional CSS classes */
  className?: string;
  /** Content to render (usually the entity name/code) */
  children: React.ReactNode;
}

/**
 * Clickable link to another module's page.
 * Styled as inline text link with hover underline.
 * Used for cross-module references (e.g., storage location in inventory items).
 * If entityId is provided, the target module auto-selects and opens the detail panel.
 */
export function ModuleLink({ to, entityId, className, children }: Readonly<ModuleLinkProps>) {
  const href = entityId ? `${to}?selected=${entityId}` : to;

  return (
    <Link
      to={href}
      className={cn(
        'cursor-pointer text-[var(--module-accent)] transition-colors hover:underline',
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </Link>
  );
}
