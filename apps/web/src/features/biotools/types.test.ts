/**
 * Characterization tests for parseMolecularWeight — the chemical-formula molar-mass
 * parser (tokenize + recursive-descent parseGroup). parseGroup is the
 * sonarjs/cognitive-complexity hotspot (18) flagged in ALIGNMENT.local.md; these
 * pin its observable behaviour through the public entry point so the complexity
 * refactor can proceed safely. parseGroup itself is internal, so it is exercised
 * via parseMolecularWeight.
 */
import { parseMolecularWeight } from './types';

describe('parseMolecularWeight', () => {
  it('returns null for empty / whitespace-only input', () => {
    expect(parseMolecularWeight('')).toBeNull();
    expect(parseMolecularWeight('   ')).toBeNull();
  });

  it('parses a single element', () => {
    expect(parseMolecularWeight('H')).toBeCloseTo(1.008, 3);
    expect(parseMolecularWeight('Na')).toBeCloseTo(22.99, 3);
  });

  it('parses elements with explicit counts', () => {
    // H2O = 2*1.008 + 15.999
    expect(parseMolecularWeight('H2O')).toBeCloseTo(18.015, 3);
    // NaCl = 22.99 + 35.453
    expect(parseMolecularWeight('NaCl')).toBeCloseTo(58.443, 3);
    // C6H12O6 = 6*12.011 + 12*1.008 + 6*15.999
    expect(parseMolecularWeight('C6H12O6')).toBeCloseTo(180.156, 3);
  });

  it('parses parenthesized groups with multipliers (incl. nesting via recursion)', () => {
    // Ca(OH)2 = 40.078 + 2*(15.999 + 1.008)
    expect(parseMolecularWeight('Ca(OH)2')).toBeCloseTo(74.092, 3);
    // Mg3(PO4)2 = 3*24.305 + 2*(30.974 + 4*15.999)
    expect(parseMolecularWeight('Mg3(PO4)2')).toBeCloseTo(262.855, 3);
  });

  it('returns null for an unknown element', () => {
    expect(parseMolecularWeight('Xy')).toBeNull();
  });

  it('returns null for unbalanced parentheses', () => {
    expect(parseMolecularWeight('Ca(OH2')).toBeNull();
    expect(parseMolecularWeight('(H2O')).toBeNull();
  });
});
