import type { ReactNode } from 'react';

// ═══════════════════════════════════════════════════════════════════════════
// OVERVIEW SECTION — Layout helpers for bottom panel overview tabs
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ──────────────────────────────────────────────────────────────

/** Compute rounded percentage, safe for zero total. */
export function pct(count: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((count / total) * 100);
}

// ─── OverviewSection ──────────────────────────────────────────────────────

interface OverviewSectionProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function OverviewSection({ title, subtitle, children }: Readonly<OverviewSectionProps>) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
          {title}
        </span>
        {subtitle && (
          <span className="text-[10px] text-muted-foreground/60 tabular-nums">{subtitle}</span>
        )}
      </div>
      {children}
    </div>
  );
}

// ─── OverviewSeparator ────────────────────────────────────────────────────

export function OverviewSeparator() {
  return <div className="hidden w-px self-stretch bg-border/40 sm:block" />;
}
