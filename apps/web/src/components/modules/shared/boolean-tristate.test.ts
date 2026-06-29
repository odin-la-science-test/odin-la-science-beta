import { BOOLEAN_TRISTATE_SYMBOL, booleanTriStateSymbol } from './boolean-tristate';

describe('booleanTriStateSymbol', () => {
  it('maps true → present, false → absent, null/undefined → unknown', () => {
    expect(booleanTriStateSymbol(true)).toBe(BOOLEAN_TRISTATE_SYMBOL.present);
    expect(booleanTriStateSymbol(false)).toBe(BOOLEAN_TRISTATE_SYMBOL.absent);
    expect(booleanTriStateSymbol(null)).toBe(BOOLEAN_TRISTATE_SYMBOL.unknown);
    expect(booleanTriStateSymbol(undefined)).toBe(BOOLEAN_TRISTATE_SYMBOL.unknown);
  });

  it('preserves the canonical "+ / − / ?" glyphs the sites previously inlined', () => {
    expect(booleanTriStateSymbol(true)).toBe('+');
    expect(booleanTriStateSymbol(false)).toBe('−');
    expect(booleanTriStateSymbol(null)).toBe('?');
  });
});
