import { describe, expect, it } from 'vitest';

import { randomBase36 } from './random-id';

describe('randomBase36', () => {
  it('returns a string of the requested length', () => {
    expect(randomBase36(5)).toHaveLength(5);
    expect(randomBase36(7)).toHaveLength(7);
    expect(randomBase36(0)).toBe('');
  });

  it('contains only base36 characters', () => {
    expect(randomBase36(64)).toMatch(/^[0-9a-z]*$/);
  });

  it('is overwhelmingly unique across calls', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => randomBase36(7)));
    expect(ids.size).toBeGreaterThan(995);
  });
});
