import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';

import { cn } from '@/lib/utils';

import { BottomPanelOverlay } from './bottom-panel-overlay';
import { MobileCreateFab } from './mobile-create-fab';
import { MobileSidebarOverlay } from './mobile-sidebar-overlay';

// ═══════════════════════════════════════════════════════════════════════════
// Mobile Layout — responsive mobile view with media query detection
// ═══════════════════════════════════════════════════════════════════════════

export interface MobileLayoutProps {
  isMinimalShell: boolean;
}

export function MobileLayout({ isMinimalShell }: Readonly<MobileLayoutProps>) {
  // Only mount the Outlet on mobile to avoid double-mounting the module page
  // (DesktopResizableLayout already mounts its own Outlet for desktop).
  const [isMobile, setIsMobile] = useState(
    () => !globalThis.matchMedia('(min-width: 1024px)').matches,
  );

  useEffect(() => {
    const mq = globalThis.matchMedia('(min-width: 1024px)');
    const update = () => setIsMobile(!mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  if (!isMobile) return null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden lg:hidden">
      <div
        className={cn(
          'relative flex-1',
          isMinimalShell ? 'h-screen overflow-auto' : 'overflow-hidden',
        )}
      >
        <Outlet />
      </div>
      <MobileSidebarOverlay />
      <BottomPanelOverlay />
      <MobileCreateFab />
    </div>
  );
}
