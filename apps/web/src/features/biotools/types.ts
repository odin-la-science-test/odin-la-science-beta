// ═══════════════════════════════════════════════════════════════════════════
// BIOTOOLS — Types
// Scientific calculators (dilutions, concentrations, molar mass, etc.)
// Frontend-only module, no backend entities.
// ═══════════════════════════════════════════════════════════════════════════

/** Atomic elements with their molar mass (g/mol) */
export const ATOMIC_WEIGHTS: Record<string, number> = {
  H: 1.008,
  He: 4.003,
  Li: 6.941,
  Be: 9.012,
  B: 10.81,
  C: 12.011,
  N: 14.007,
  O: 15.999,
  F: 18.998,
  Ne: 20.18,
  Na: 22.99,
  Mg: 24.305,
  Al: 26.982,
  Si: 28.086,
  P: 30.974,
  S: 32.065,
  Cl: 35.453,
  Ar: 39.948,
  K: 39.098,
  Ca: 40.078,
  Ti: 47.867,
  Cr: 51.996,
  Mn: 54.938,
  Fe: 55.845,
  Co: 58.933,
  Ni: 58.693,
  Cu: 63.546,
  Zn: 65.38,
  Br: 79.904,
  Se: 78.971,
  Mo: 95.95,
  Ag: 107.868,
  Sn: 118.71,
  I: 126.904,
  Ba: 137.33,
  Pt: 195.08,
  Au: 196.967,
  Hg: 200.59,
  Pb: 207.2,
};

/**
 * Parses a chemical formula and returns the molar mass.
 * Supports: NaCl, H2O, C6H12O6, Ca(OH)2, Mg3(PO4)2
 */
export function parseMolecularWeight(formula: string): number | null {
  if (!formula.trim()) return null;

  try {
    const tokens = tokenize(formula.trim());
    const result = parseGroup(tokens, 0);
    if (result.pos !== tokens.length) return null;
    return result.weight;
  } catch {
    return null;
  }
}

type Token =
  | { type: 'element'; value: string }
  | { type: 'number'; value: number }
  | { type: 'open' }
  | { type: 'close' };

function parseElement(formula: string, start: number): { token: Token; end: number } {
  let elem = formula[start]!;
  let i = start + 1;
  while (i < formula.length && formula[i]! >= 'a' && formula[i]! <= 'z') {
    elem += formula[i]!;
    i++;
  }
  return { token: { type: 'element', value: elem }, end: i };
}

function parseNumber(formula: string, start: number): { token: Token; end: number } {
  let num = '';
  let i = start;
  while (i < formula.length && formula[i]! >= '0' && formula[i]! <= '9') {
    num += formula[i]!;
    i++;
  }
  return { token: { type: 'number', value: Number.parseInt(num, 10) }, end: i };
}

function tokenize(formula: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < formula.length) {
    const ch = formula[i]!;
    if (ch === '(') {
      tokens.push({ type: 'open' });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'close' });
      i++;
    } else if (ch >= 'A' && ch <= 'Z') {
      const { token, end } = parseElement(formula, i);
      tokens.push(token);
      i = end;
    } else if (ch >= '0' && ch <= '9') {
      const { token, end } = parseNumber(formula, i);
      tokens.push(token);
      i = end;
    } else {
      throw new Error(`Unexpected character: ${ch}`);
    }
  }
  return tokens;
}

/** Read an optional multiplier following an element or group: 'O2' → 2, 'O' → 1. */
function readCount(tokens: Token[], pos: number): { count: number; pos: number } {
  const next = tokens[pos];
  if (next?.type === 'number') return { count: next.value, pos: pos + 1 };
  return { count: 1, pos };
}

function parseGroup(tokens: Token[], pos: number): { weight: number; pos: number } {
  let weight = 0;
  while (pos < tokens.length) {
    const tok = tokens[pos]!;
    if (tok.type === 'close') break;

    if (tok.type === 'element') {
      const aw = ATOMIC_WEIGHTS[tok.value];
      if (aw === undefined) throw new Error(`Unknown element: ${tok.value}`);
      const { count, pos: after } = readCount(tokens, pos + 1);
      weight += aw * count;
      pos = after;
    } else if (tok.type === 'open') {
      const inner = parseGroup(tokens, pos + 1);
      pos = inner.pos;
      if (pos >= tokens.length || tokens[pos]!.type !== 'close') throw new Error('Missing )');
      const { count, pos: after } = readCount(tokens, pos + 1);
      weight += inner.weight * count;
      pos = after;
    } else {
      pos++;
    }
  }
  return { weight, pos };
}
