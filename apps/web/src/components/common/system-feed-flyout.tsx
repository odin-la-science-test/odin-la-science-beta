import { type ComponentType, type ReactNode, Suspense } from 'react';
import { useNavigate } from 'react-router';

import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SYSTEM FEED FLYOUT (AgDR-LOCAL-0031) — the ONE generic cluster flyout for a
// SYSTEM aggregator surface (notifications, history, …). Parameterised by the
// feed's recent-items content + its "See all" route — never a per-feed bespoke
// widget (DRY), never a hardcoded module id (the route is resolved by role
// accessor and passed in). The trigger is a neutral Lucide glyph (SYSTEM = no
// brand); clicking opens a dropdown of recent items + a "See all" footer routing
// to the full FEED page.
// ═══════════════════════════════════════════════════════════════════════════

interface SystemFeedFlyoutProps {
  /** Trigger glyph (a generic Lucide icon). */
  icon: ReactNode;
  /** Accessible + tooltip label. */
  label: string;
  /** Unread / attention badge count (0 hides it). */
  badge?: number;
  /** Feature-provided recent-items content (from the role-resolved provider). */
  content?: ComponentType;
  /** Full FEED page route ("See all") — resolved by role accessor upstream. */
  seeAllRoute: string;
  /** "See all" label (feed-specific, e.g. "View all notifications"). */
  seeAllLabel: string;
  className?: string;
}

export function SystemFeedFlyout({
  icon,
  label,
  badge = 0,
  content: Content,
  seeAllRoute,
  seeAllLabel,
  className,
}: Readonly<SystemFeedFlyoutProps>) {
  const navigate = useNavigate();

  const btnClass = cn(
    'relative inline-flex h-6 w-6 items-center justify-center rounded-sm transition-colors',
    'text-foreground/70 hover:bg-muted/40 hover:text-foreground',
  );

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button className={cn(btnClass, className)} aria-label={label}>
              {icon}
              {badge > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-3 min-w-3 items-center justify-center rounded-full bg-primary px-0.5 text-[8px] leading-none font-medium text-primary-foreground">
                  {Math.min(badge, 99)}
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="w-80 max-w-[90vw] p-0">
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {Content ? (
            <Suspense
              fallback={<div className="py-8 text-center text-xs text-muted-foreground">…</div>}
            >
              <Content />
            </Suspense>
          ) : (
            <div className="py-8 text-center text-xs text-muted-foreground">{label}</div>
          )}
        </div>
        <button
          onClick={() => void navigate(seeAllRoute)}
          className="flex w-full items-center justify-center gap-1 border-t border-border/50 py-2 text-xs font-medium text-primary transition-colors hover:bg-muted/40"
        >
          {seeAllLabel}
          <span aria-hidden>→</span>
        </button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
