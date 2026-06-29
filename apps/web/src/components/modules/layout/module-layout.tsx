import { type CSSProperties, lazy, type ReactNode, useMemo, useState } from 'react';

import { DotsBackground } from '@/components/common';
import { usePlatform } from '@/contexts/platform-context';
import { PLATFORMS } from '@/lib/accent-colors';
import { cn } from '@/lib/utils';
import { useSidebarStore } from '@/stores';

import { ModuleLayoutContext, type ModuleLayoutContextValue } from './module-layout-context';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE LAYOUT - Compound Component Pattern
// Professional 3-column layout for module pages
//
// The context + useModuleLayout hook live in module-layout-context.ts so the
// lazy-loaded subcomponents below can consume them without importing this file.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Main Layout Container ───
interface ModuleLayoutProps {
  children: ReactNode;
  className?: string;
}

export function ModuleLayout({ children, className }: Readonly<ModuleLayoutProps>) {
  const sidebarOpen = useSidebarStore((state) => state.isOpen);
  const setSidebarOpen = useSidebarStore((state) => state.setOpen);
  const [detailOpen, setDetailOpen] = useState(false);

  // Derive accent + background from platform context
  const platformId = usePlatform();
  const platform = platformId ? PLATFORMS[platformId] : null;
  const Background = platform?.Background ?? DotsBackground;

  // System pages (no platform) use foreground-based neutral accent
  // CSS vars are full color values (e.g. hsl(0 0% 98%)), so reference via var() directly
  const SYSTEM_ACCENT = 'var(--color-foreground)';
  const effectiveAccent = platform?.accent ?? SYSTEM_ACCENT;
  const style: CSSProperties & Record<`--${string}`, string> = platform
    ? {
        '--module-accent': platform.accent,
        '--module-accent-subtle': `color-mix(in srgb, var(--module-accent) 15%, transparent)`,
        '--module-accent-muted': `color-mix(in srgb, var(--module-accent) 30%, transparent)`,
        '--color-ring': platform.accent,
        '--color-primary': platform.accent,
      }
    : {
        '--module-accent': SYSTEM_ACCENT,
        '--module-accent-subtle': `color-mix(in srgb, var(--module-accent) 10%, transparent)`,
        '--module-accent-muted': `color-mix(in srgb, var(--module-accent) 20%, transparent)`,
        '--color-ring': SYSTEM_ACCENT,
        '--color-primary': SYSTEM_ACCENT,
        '--color-primary-foreground': 'var(--color-background)',
      };

  const contextValue = useMemo<ModuleLayoutContextValue>(
    () => ({
      sidebarOpen,
      setSidebarOpen,
      detailOpen,
      setDetailOpen,
      accentColor: effectiveAccent,
    }),
    [sidebarOpen, setSidebarOpen, detailOpen, setDetailOpen, effectiveAccent],
  );

  return (
    <ModuleLayoutContext.Provider value={contextValue}>
      <div className={cn('relative flex h-full flex-col overflow-hidden', className)} style={style}>
        {/* Background */}
        <Background />

        {/* Content */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      </div>
    </ModuleLayoutContext.Provider>
  );
}

// ─── Subcomponents ───
ModuleLayout.Header = lazy(() =>
  import('./module-header').then((m) => ({ default: m.ModuleHeader })),
);
ModuleLayout.Sidebar = lazy(() =>
  import('./module-sidebar').then((m) => ({ default: m.ModuleSidebar })),
);
ModuleLayout.Content = lazy(() =>
  import('./module-content').then((m) => ({ default: m.ModuleContent })),
);
