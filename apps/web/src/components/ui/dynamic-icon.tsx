// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
import { lazy, Suspense, useMemo } from 'react';
import type { LucideProps } from 'lucide-react';
import { HelpCircle } from 'lucide-react';
import dynamicIconImports from 'lucide-react/dynamicIconImports';

// ═══════════════════════════════════════════════════════════════════════════
// DYNAMIC ICON — Renders a Lucide icon by kebab-case name with lazy loading
//
// Uses lucide-react/dynamicIconImports: each icon is code-split and loaded
// on demand, then cached. No manual registry to maintain.
//
// Usage:
//   <DynamicIcon name="flask-conical" className="h-4 w-4" />
// ═══════════════════════════════════════════════════════════════════════════

/** All valid Lucide icon names (kebab-case) */
export type IconName = keyof typeof dynamicIconImports;

/** Type guard: narrows an arbitrary string to a known Lucide icon name. */
function isIconName(name: string): name is IconName {
  return name in dynamicIconImports;
}

const iconCache = new Map<string, React.LazyExoticComponent<React.ComponentType<LucideProps>>>();

function getLazyIcon(
  name: string,
): React.LazyExoticComponent<React.ComponentType<LucideProps>> | null {
  if (!isIconName(name)) return null;
  if (!iconCache.has(name)) {
    iconCache.set(name, lazy(dynamicIconImports[name]));
  }
  return iconCache.get(name)!;
}

interface DynamicIconProps extends LucideProps {
  /** Lucide icon name in kebab-case (e.g. 'flask-conical', 'microscope') */
  name: string;
}

/**
 * Renders a Lucide icon by name with lazy loading and caching.
 * Falls back to HelpCircle for unknown icon names.
 */
export function DynamicIcon({ name, ...props }: Readonly<DynamicIconProps>) {
  const LazyIcon = useMemo(() => getLazyIcon(name), [name]);

  if (!LazyIcon) {
    return <HelpCircle {...props} />;
  }

  return (
    <Suspense fallback={<div className={props.className} />}>
      <LazyIcon {...props} />
    </Suspense>
  );
}
