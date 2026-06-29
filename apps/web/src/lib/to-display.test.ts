import { toDisplay } from './to-display';

describe('toDisplay', () => {
  it('returns the fallback for null and undefined', () => {
    expect(toDisplay(null)).toBe('');
    expect(toDisplay(undefined)).toBe('');
    expect(toDisplay(null, '—')).toBe('—');
    expect(toDisplay(undefined, '-')).toBe('-');
  });

  it('returns strings as-is', () => {
    expect(toDisplay('hello')).toBe('hello');
    expect(toDisplay('')).toBe('');
  });

  it('stringifies primitives', () => {
    expect(toDisplay(42)).toBe('42');
    expect(toDisplay(0)).toBe('0');
    expect(toDisplay(true)).toBe('true');
    expect(toDisplay(false)).toBe('false');
    expect(toDisplay(10n)).toBe('10');
  });

  it('JSON-stringifies objects and arrays instead of "[object Object]"', () => {
    expect(toDisplay({ a: 1 })).toBe('{"a":1}');
    expect(toDisplay(['a', 'b'])).toBe('["a","b"]');
    expect(toDisplay([])).toBe('[]');
  });

  it('falls back to a marker on circular references', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(toDisplay(circular)).toBe('[object]');
  });
});
