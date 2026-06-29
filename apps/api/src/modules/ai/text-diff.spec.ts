// cspell:disable
import { computeCorrections } from './text-diff';

describe('computeCorrections', () => {
  it('returns no corrections when texts are identical', () => {
    expect(computeCorrections('abc def', 'abc def')).toEqual([]);
  });

  it('maps each changed word back onto the original by offset', () => {
    const original = 'Les chercheur on analyser';
    const corrected = 'Les chercheurs ont analysé';
    const corrections = computeCorrections(original, corrected);

    expect(corrections.length).toBeGreaterThan(0);
    for (const c of corrections) {
      expect(c.original).toBe(original.slice(c.offset, c.offset + c.length));
      expect(c.replacements).toHaveLength(1);
    }
    expect(corrections.some((c) => c.original === 'chercheur')).toBe(true);
    // Corrections are emitted in ascending offset order (frontend assumption).
    const offsets = corrections.map((c) => c.offset);
    expect([...offsets].sort((a, b) => a - b)).toEqual(offsets);
  });

  it('represents a pure insertion as a zero-length correction', () => {
    const corrections = computeCorrections('bonjour monde', 'bonjour le monde');
    expect(corrections.some((c) => c.length === 0)).toBe(true);
  });
});
