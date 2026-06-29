import { describe, expect, it } from 'vitest';

import {
  baseAcidRatio,
  convertConcentration,
  convertMass,
  convertVolume,
  customDilutionSeries,
  dilutionSeries,
  hendersonHasselbalch,
  massToWeigh,
  molarity,
  normality,
  percentMassVolume,
  pHStrongAcid,
  pHStrongBase,
  pHWeakAcid,
  solveC1V1C2V2,
  volumeToDraw,
} from './calc';

describe('unit conversions', () => {
  it('converts volume', () => {
    expect(convertVolume(1, 'L', 'mL')).toBe(1000);
    expect(convertVolume(500, 'mL', 'L')).toBe(0.5);
    expect(convertVolume(1, 'mL', 'µL')).toBeCloseTo(1000, 6);
  });
  it('converts mass and concentration', () => {
    expect(convertMass(1, 'g', 'mg')).toBe(1000);
    expect(convertConcentration(1, 'M', 'mM')).toBe(1000);
  });
});

describe('massToWeigh', () => {
  it('computes g for 0.1 mol/L, 1 L, MM 58.44 (NaCl)', () => {
    expect(massToWeigh(0.1, 1, 58.44)).toBeCloseTo(5.844, 3);
  });
  it('corrects for purity', () => {
    expect(massToWeigh(0.1, 1, 58.44, 90)).toBeCloseTo(6.4933, 3);
  });
});

describe('volumeToDraw', () => {
  it('draws stock volume', () => {
    // 1 M stock → 0.1 M in 100 mL needs 10 mL
    expect(volumeToDraw(1, 0.1, 100)).toBeCloseTo(10, 6);
  });
});

describe('solveC1V1C2V2', () => {
  it('solves v1', () => {
    expect(solveC1V1C2V2({ c1: 10, c2: 1, v2: 100 })).toEqual({ key: 'v1', value: 10 });
  });
  it('solves c2', () => {
    expect(solveC1V1C2V2({ c1: 10, v1: 5, v2: 50 })).toEqual({ key: 'c2', value: 1 });
  });
  it('returns null unless exactly 3 knowns', () => {
    expect(solveC1V1C2V2({ c1: 10, v1: 5 })).toBeNull();
  });
});

describe('concentration helpers', () => {
  it('molarity / normality / percent', () => {
    expect(molarity(0.5, 1)).toBe(0.5);
    expect(normality(0.5, 2)).toBe(1);
    expect(percentMassVolume(5, 100)).toBe(5);
  });
});

describe('dilution series', () => {
  it('geometric 1:10', () => {
    const s = dilutionSeries(100, 10, 3);
    expect(s.map((x) => x.concentration)).toEqual([100, 10, 1]);
  });
  it('custom factors', () => {
    const s = customDilutionSeries(100, [2, 5]);
    expect(s.map((x) => x.concentration)).toEqual([100, 50]);
  });
});

describe('pH', () => {
  it('Henderson-Hasselbalch round-trips', () => {
    const ratio = baseAcidRatio(7.4, 7.2);
    expect(hendersonHasselbalch(7.2, ratio)).toBeCloseTo(7.4, 6);
  });
  it('strong acid / base', () => {
    expect(pHStrongAcid(0.01)).toBeCloseTo(2, 6);
    expect(pHStrongBase(0.01)).toBeCloseTo(12, 6);
  });
  it('weak acid (acetic, pKa 4.76, 0.1 M)', () => {
    expect(pHWeakAcid(4.76, 0.1)).toBeCloseTo(2.88, 2);
  });
});
