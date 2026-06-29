import { describe, expect, it } from 'vitest';

import { validatedMerge } from './persist-utils';

interface DemoState {
  count: number;
  label: string;
  items: string[];
  nested: { a: number };
  flag: boolean;
  action: () => void;
}

const makeDefaults = (): DemoState => ({
  count: 0,
  label: 'def',
  items: [],
  nested: { a: 1 },
  flag: false,
  action: () => undefined,
});

const merge = validatedMerge<DemoState>();

describe('validatedMerge (AgDR-0050 Tier-1 validate-and-reset)', () => {
  it('resets to defaults when the persisted blob is not a plain object', () => {
    const cur = makeDefaults();
    expect(merge(null, cur)).toBe(cur);
    expect(merge(undefined, cur)).toBe(cur);
    expect(merge('corrupt', cur)).toBe(cur);
    expect(merge(42, cur)).toBe(cur);
    expect(merge([1, 2], cur)).toBe(cur);
  });

  it('applies persisted values whose runtime kind matches the defaults', () => {
    const out = merge({ count: 5, label: 'x', flag: true, items: ['a'] }, makeDefaults());
    expect(out.count).toBe(5);
    expect(out.label).toBe('x');
    expect(out.flag).toBe(true);
    expect(out.items).toEqual(['a']);
  });

  it('keeps the default when a persisted value has the wrong kind', () => {
    const out = merge(
      { count: 'NaN', items: 'not-array', nested: [1], flag: 'yes' },
      makeDefaults(),
    );
    expect(out.count).toBe(0);
    expect(out.items).toEqual([]);
    expect(out.nested).toEqual({ a: 1 });
    expect(out.flag).toBe(false);
  });

  it('ignores persisted keys absent from the defaults', () => {
    const out = merge({ count: 3, bogus: 'nope' }, makeDefaults());
    expect(out.count).toBe(3);
    expect(Object.prototype.hasOwnProperty.call(out, 'bogus')).toBe(false);
  });

  it('takes missing keys from the defaults', () => {
    const out = merge({ count: 9 }, makeDefaults());
    expect(out.label).toBe('def');
    expect(out.items).toEqual([]);
  });

  it('never lets persisted data override a store action', () => {
    const cur = makeDefaults();
    const out = merge({ action: 'hacked' }, cur);
    expect(out.action).toBe(cur.action);
  });
});
