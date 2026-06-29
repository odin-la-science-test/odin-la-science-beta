import { formatDate, formatDateTime } from './format';

// The canonical options object that was hand-inlined across ~35 config/detail
// files before extraction (#820, #823, #824). Asserting equivalence to it — rather
// than to a hardcoded string — keeps the test locale-agnostic in CI while proving
// the SSOT refactor is behaviour-preserving.
const CANONICAL_DATE_OPTS = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
} as const;

describe('formatDate', () => {
  it('matches the canonical inlined date-only spec it replaces', () => {
    const iso = '2026-06-05T14:30:00Z';
    expect(formatDate(iso)).toBe(new Date(iso).toLocaleDateString(undefined, CANONICAL_DATE_OPTS));
  });

  it('renders date only — no time component', () => {
    const out = formatDate('2026-06-05T14:30:00Z');
    expect(out).not.toMatch(/\d{2}:\d{2}/);
  });

  it('is the date-only twin of formatDateTime (same date portion)', () => {
    const iso = '2026-01-09T08:05:00Z';
    expect(formatDateTime(iso).startsWith(formatDate(iso))).toBe(true);
  });
});
