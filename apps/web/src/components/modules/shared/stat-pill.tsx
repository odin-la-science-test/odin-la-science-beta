import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// STAT PILL — Compact stat badge with label, value, and optional sub-text
// ═══════════════════════════════════════════════════════════════════════════

// Semantic tokens (theme-following) — never raw palette classes for data states
// (CONVENTIONS §Design Direction / State badges), mirroring ModuleContextBar.
const COLOR_MAP = {
  default: 'bg-muted ring-border text-muted-foreground',
  warning: 'bg-warning/10 ring-warning/30 text-warning',
  destructive: 'bg-destructive/10 ring-destructive/30 text-destructive',
  success: 'bg-success/10 ring-success/30 text-success',
} as const;

interface StatPillProps {
  label: string;
  value: string | number;
  sub?: string;
  variant?: keyof typeof COLOR_MAP;
}

export function StatPill({ label, value, sub, variant = 'default' }: Readonly<StatPillProps>) {
  return (
    <div
      className={cn(
        'flex min-w-[64px] flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 ring-1 ring-inset',
        COLOR_MAP[variant],
      )}
    >
      <span className="text-base leading-none font-bold tabular-nums">{value}</span>
      <span className="text-center text-[10px] leading-tight font-medium opacity-70">{label}</span>
      {sub && <span className="text-[9px] tabular-nums opacity-50">{sub}</span>}
    </div>
  );
}
