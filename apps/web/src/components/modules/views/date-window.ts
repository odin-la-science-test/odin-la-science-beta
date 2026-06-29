// ═══════════════════════════════════════════════════════════════════════════
// DATE-WINDOW — shared day-grid math for the time-based collection views
// (timeline, gantt). Single source of truth so each renderer no longer
// re-derives day offsets / bar geometry (AgDR-0154 DRY).
// ═══════════════════════════════════════════════════════════════════════════

const MS_PER_DAY = 86_400_000;

/** The `days`-long window starting at `origin`, as an array of Dates (one per day). */
export function buildDayWindow(origin: Date, days: number): Date[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(origin);
    d.setDate(origin.getDate() + i);
    return d;
  });
}

/**
 * Whole-day offset of a date value relative to `origin` (assumed midnight). The
 * value is normalized to midnight so bars snap to day columns. Returns NaN for
 * an unparseable value (callers skip those rows).
 */
export function dayOffset(value: unknown, origin: Date): number {
  if (typeof value !== 'string' && !(value instanceof Date)) return Number.NaN;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return Number.NaN;
  d.setHours(0, 0, 0, 0);
  return (d.getTime() - origin.getTime()) / MS_PER_DAY;
}

export interface BarGeometry {
  leftPct: number;
  widthPct: number;
}

/**
 * Clamp an item's [startOffset, endOffset] day range to a `days`-wide window and
 * express it as left/width percentages. Returns null when the range is invalid
 * (NaN) or falls entirely outside the window — callers skip those rows.
 */
export function barGeometry(
  startOffset: number,
  endOffset: number,
  days: number,
): BarGeometry | null {
  if (Number.isNaN(startOffset) || Number.isNaN(endOffset)) return null;
  const startOff = Math.max(0, Math.min(days, startOffset));
  const endOff = Math.max(0, Math.min(days, endOffset + 1));
  if (endOff <= 0 || startOff >= days) return null;
  return {
    leftPct: (startOff / days) * 100,
    widthPct: ((endOff - startOff) / days) * 100,
  };
}

// ─── Neutral status → tint policy (shared by the gantt + timeline renderers) ───

// Neutral status palette — keyed by a stable hash so any enum value tints, with
// no project-specific domain tokens (AgDR-LOCAL-0021 §2: the shared view
// renderers stay generic). Single source of truth — do NOT re-declare in a renderer.
const STATUS_PALETTE = [
  'bg-[var(--module-accent)]/70',
  'bg-success/70',
  'bg-muted-foreground/30',
  'bg-muted-foreground/20',
];

const ACCENT_TINT = 'bg-[var(--module-accent)]/70';

/** Narrow an unknown status field to a printable string (no base-to-string). */
function statusKey(status: unknown): string {
  if (typeof status === 'string') return status;
  if (typeof status === 'number' || typeof status === 'boolean') return String(status);
  return '';
}

/**
 * Map a status field value to a neutral tint class via a stable char-sum hash.
 * Strings hash into the palette; number/boolean are coerced; empty / null /
 * object fall back to the module accent. Consumed by gantt-view and timeline-view
 * (the one authoritative status→tint decision for the time-based renderers).
 */
export function statusTint(status: unknown): string {
  const key = statusKey(status);
  if (key.length === 0) return ACCENT_TINT;
  let hash = 0;
  for (const char of key) {
    hash = (hash + char.charCodeAt(0)) % STATUS_PALETTE.length;
  }
  return STATUS_PALETTE[hash] ?? ACCENT_TINT;
}
