/**
 * Human-readable byte size in binary units (B / KB / MB / GB).
 *
 * Single source of truth — feature modules must NOT re-implement this. It was
 * previously duplicated (with inconsistent "Ko"/"KB" units) across mail,
 * quickshare, and file-storage.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/**
 * Canonical user-facing date-time format (e.g. "05 Jun 2026, 14:30").
 *
 * Single source of truth — feature detail panels must NOT re-implement this. It
 * was previously hand-inlined as a private `formatDate` helper in ~31 detail
 * panels. Uses the browser locale (no hardcoded locale).
 */
export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Canonical user-facing date-only format (e.g. "05 Jun 2026").
 *
 * Single source of truth — the date-only twin of {@link formatDateTime}. Feature
 * config/detail panels must NOT re-implement this: the same options object
 * (`{ day: '2-digit', month: 'short', year: 'numeric' }`) was hand-inlined across
 * ~35 config/detail files (#820, #823, #824), reproducing the exact locale-drift
 * risk this helper exists to prevent. Uses the browser locale (no hardcoded
 * locale).
 */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Canonical monetary amount formatter (locale-aware `Intl.NumberFormat`).
 *
 * Single source of truth — the budget feature must NOT re-implement this. It was
 * previously a private `formatAmount` duplicated across config, budget-detail,
 * expense-detail, budget-chart (which clamped to whole units) and expenses-page.
 *
 * @param maximumFractionDigits pass `0` for whole-unit display (chart axes).
 */
export function formatCurrency(
  amount: number,
  currency = 'EUR',
  maximumFractionDigits?: number,
): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits,
  }).format(amount);
}

/**
 * Compose a user's display name from first/last name.
 *
 * Single source of truth — drops empty parts (no leading/trailing space when a
 * name is missing), replacing the two divergent inline formulas
 * (`` `${first} ${last}`.trim() `` and `[first, last].filter(Boolean).join(' ')`).
 */
export function formatUserName(user: {
  firstName?: string | null;
  lastName?: string | null;
}): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}
