import { formatRelativeTime } from './format-time';

const mockT = (key: string, opts?: { count?: number }) => {
  if (key === 'dashboard.timeJustNow') return 'just now';
  if (key === 'dashboard.timeMinutes') return `${opts?.count}m ago`;
  if (key === 'dashboard.timeHours') return `${opts?.count}h ago`;
  if (key === 'dashboard.timeDays') return `${opts?.count}d ago`;
  return key;
};

describe('formatRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-10T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "just now" for less than 1 minute ago', () => {
    const thirtySecondsAgo = Date.now() - 30_000;
    expect(formatRelativeTime(thirtySecondsAgo, mockT)).toBe('just now');
  });

  it('returns minutes for 1-59 minutes ago', () => {
    const fiveMinutesAgo = Date.now() - 5 * 60_000;
    expect(formatRelativeTime(fiveMinutesAgo, mockT)).toBe('5m ago');
  });

  it('returns hours for 1-23 hours ago', () => {
    const threeHoursAgo = Date.now() - 3 * 3_600_000;
    expect(formatRelativeTime(threeHoursAgo, mockT)).toBe('3h ago');
  });

  it('returns days for 24+ hours ago', () => {
    const twoDaysAgo = Date.now() - 2 * 86_400_000;
    expect(formatRelativeTime(twoDaysAgo, mockT)).toBe('2d ago');
  });

  it('accepts ISO string input', () => {
    const isoString = new Date(Date.now() - 10 * 60_000).toISOString();
    expect(formatRelativeTime(isoString, mockT)).toBe('10m ago');
  });

  it('accepts timestamp number input', () => {
    const timestamp = Date.now() - 60_000;
    expect(formatRelativeTime(timestamp, mockT)).toBe('1m ago');
  });
});
