import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ExternalLink, Loader2 } from 'lucide-react';

import { useDensity } from '@/hooks/use-density';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SIDEBAR PANEL CHROME — the activity-bar sidebar panels (notes, support, …)
// share the same outer chrome: a density-aware scrollable list area with a
// loading spinner, and a "<Module> — View all" footer link. That chrome is one
// piece of knowledge (it must stay consistent across panels), so it lives here
// once (DRY same-knowledge, AgDR-0154). The quick-capture body above it stays
// per-panel because it encodes each panel's independent create flow.
// ═══════════════════════════════════════════════════════════════════════════

/** Scrollable list region that shows a centred spinner while loading. */
export function SidebarPanelList({
  isLoading,
  children,
}: Readonly<{ isLoading: boolean; children: ReactNode }>) {
  return (
    <div className="flex-1 overflow-y-auto px-2 pt-1 pb-2">
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground/40" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/** "<Module title> — View all" footer link to the module's full page. */
export function SidebarPanelViewAllLink({ to, label }: Readonly<{ to: string; label: string }>) {
  const { density } = useDensity();
  return (
    <div className="border-t border-border/30 p-2">
      <Link
        to={to}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-lg',
          density === 'compact' ? 'px-2 py-1' : 'px-2 py-1.5',
          'text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground',
          'transition-colors',
        )}
      >
        <ExternalLink className="h-3 w-3" />
        {label}
      </Link>
    </div>
  );
}
