import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

// ─── Reusable nav item (icon + optional label + tooltip when collapsed) ───

export interface NavItemProps {
  readonly icon: React.ReactNode;
  readonly label?: string;
  readonly active: boolean;
  readonly collapsed: boolean;
  readonly badge?: number;
  readonly onClick: () => void;
}

export function NavItem({ icon, label, active, collapsed, badge, onClick }: NavItemProps) {
  const button = (
    <button
      onClick={onClick}
      className={cn(
        'relative flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors duration-200',
        collapsed && 'justify-center',
        active
          ? 'bg-primary/10 font-medium text-foreground'
          : 'text-foreground/70 hover:bg-muted/50 hover:text-foreground',
      )}
    >
      {icon}
      {!collapsed && label && <span className="truncate">{label}</span>}
      {badge != null && badge > 0 && (
        <span
          className={cn(
            'flex items-center justify-center rounded-full bg-primary text-[9px] leading-none font-bold text-primary-foreground',
            collapsed
              ? 'absolute -top-0.5 -right-0.5 h-3.5 min-w-[14px] px-0.5'
              : 'ml-auto h-4 min-w-[16px] px-1',
          )}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );

  if (collapsed && label) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    );
  }

  return button;
}

// ─── Scrollable nav with scroll shadow indicators ───

export function ScrollFadeNav({ children }: { readonly children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 2);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, [update]);

  const shadows = [
    canScrollUp && 'inset 0 10px 8px -8px hsl(0 0% 0% / 0.15)',
    canScrollDown && 'inset 0 -10px 8px -8px hsl(0 0% 0% / 0.15)',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="relative min-h-0 flex-1">
      <nav ref={ref} onScroll={update} className="h-full space-y-2 overflow-y-auto py-1">
        {children}
      </nav>
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-shadow duration-300"
        style={{
          boxShadow: shadows || 'none',
          maskImage: 'linear-gradient(to right, transparent, black 25%, black 75%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 25%, black 75%, transparent)',
        }}
      />
    </div>
  );
}
