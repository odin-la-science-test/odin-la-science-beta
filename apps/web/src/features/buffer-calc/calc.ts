// ═══════════════════════════════════════════════════════════════════════════
// BUFFER-CALC — pure calculation engine (no React, fully unit-testable).
// Covers the spec's calculation sections: mass to weigh, volume to draw,
// C1V1=C2V2 dilution, molarity / normality / % / ppm / ppb, unit conversions,
// dilution series, and pH (strong/weak acid-base + Henderson-Hasselbalch).
// All functions are total + side-effect-free; callers handle NaN/empty input.
// ═══════════════════════════════════════════════════════════════════════════

// ── Unit conversion factors (to a canonical base) ──────────────────────────

const VOLUME_TO_L: Record<string, number> = { L: 1, mL: 1e-3, 'µL': 1e-6, nL: 1e-9 };
const MASS_TO_G: Record<string, number> = { g: 1, mg: 1e-3, 'µg': 1e-6, ng: 1e-9 };
const AMOUNT_TO_MOL: Record<string, number> = { mol: 1, mmol: 1e-3, 'µmol': 1e-6, nmol: 1e-9 };
const CONC_TO_M: Record<string, number> = { M: 1, mM: 1e-3, 'µM': 1e-6, nM: 1e-9 };

export const VOLUME_UNITS = Object.keys(VOLUME_TO_L);
export const MASS_UNITS = Object.keys(MASS_TO_G);
export const AMOUNT_UNITS = Object.keys(AMOUNT_TO_MOL);
export const CONC_UNITS = Object.keys(CONC_TO_M);

function convert(value: number, from: string, to: string, table: Record<string, number>): number {
  const f = table[from];
  const t = table[to];
  if (f === undefined || t === undefined) return NaN;
  return (value * f) / t;
}

export const convertVolume = (v: number, from: string, to: string): number =>
  convert(v, from, to, VOLUME_TO_L);
export const convertMass = (v: number, from: string, to: string): number =>
  convert(v, from, to, MASS_TO_G);
export const convertAmount = (v: number, from: string, to: string): number =>
  convert(v, from, to, AMOUNT_TO_MOL);
export const convertConcentration = (v: number, from: string, to: string): number =>
  convert(v, from, to, CONC_TO_M);

// ── Core preparation calculations ──────────────────────────────────────────

/**
 * Mass to weigh (g) for a solid reagent.
 * @param concMolPerL final concentration in mol/L
 * @param volumeL final volume in L
 * @param molarMass g/mol
 * @param purityPct reagent purity (%), default 100
 * @param hydration extra molar mass already included in molarMass? pass 0; or
 *   add water mass via a corrected molarMass by the caller.
 */
export function massToWeigh(
  concMolPerL: number,
  volumeL: number,
  molarMass: number,
  purityPct = 100,
): number {
  if (Number.isNaN(purityPct) || purityPct <= 0) return NaN;
  return (concMolPerL * volumeL * molarMass) / (purityPct / 100);
}

/** Volume (same unit as finalVolume) to draw from a stock to reach finalConc. */
export function volumeToDraw(stockConc: number, finalConc: number, finalVolume: number): number {
  if (Number.isNaN(stockConc) || stockConc <= 0) return NaN;
  return (finalConc * finalVolume) / stockConc;
}

export interface C1V1Inputs {
  c1?: number;
  v1?: number;
  c2?: number;
  v2?: number;
}

/** Solve the single missing variable of C1·V1 = C2·V2. Returns the key+value. */
export function solveC1V1C2V2(i: C1V1Inputs): { key: keyof C1V1Inputs; value: number } | null {
  const keys: (keyof C1V1Inputs)[] = ['c1', 'v1', 'c2', 'v2'];
  const known = keys.filter((k) => i[k] !== undefined && !Number.isNaN(i[k]));
  if (known.length !== 3) return null;
  // The one missing key is the one being solved, so it never appears in its own
  // formula — reading it as NaN here is safe.
  const c1 = i.c1 ?? NaN;
  const v1 = i.v1 ?? NaN;
  const c2 = i.c2 ?? NaN;
  const v2 = i.v2 ?? NaN;
  if (i.c1 === undefined) return { key: 'c1', value: (c2 * v2) / v1 };
  if (i.v1 === undefined) return { key: 'v1', value: (c2 * v2) / c1 };
  if (i.c2 === undefined) return { key: 'c2', value: (c1 * v1) / v2 };
  return { key: 'v2', value: (c1 * v1) / c2 };
}

export const molarity = (moles: number, volumeL: number): number =>
  volumeL > 0 ? moles / volumeL : NaN;

export const molality = (moles: number, solventKg: number): number =>
  solventKg > 0 ? moles / solventKg : NaN;

/** Normality = molarity × equivalents per mole. */
export const normality = (molarityM: number, equivalents: number): number =>
  molarityM * equivalents;

export const percentMassVolume = (massG: number, volumeMl: number): number =>
  volumeMl > 0 ? (massG / volumeMl) * 100 : NaN;

export const percentVolumeVolume = (soluteMl: number, totalMl: number): number =>
  totalMl > 0 ? (soluteMl / totalMl) * 100 : NaN;

/** ppm from a mass concentration (mg/L ≈ ppm in dilute aqueous solution). */
export const ppmFromMgPerL = (mgPerL: number): number => mgPerL;
export const ppbFromMgPerL = (mgPerL: number): number => mgPerL * 1000;

/** mg/L for a target molarity. */
export const mgPerLFromMolarity = (concMolPerL: number, molarMass: number): number =>
  concMolPerL * molarMass * 1000;

// ── Dilution series ─────────────────────────────────────────────────────────

export interface DilutionStep {
  step: number;
  factor: number;
  concentration: number;
}

/** Geometric series: each step divides the previous concentration by `factor`. */
export function dilutionSeries(stockConc: number, factor: number, steps: number): DilutionStep[] {
  if (Number.isNaN(factor) || factor <= 0 || steps < 1) return [];
  const out: DilutionStep[] = [];
  let conc = stockConc;
  for (let i = 1; i <= steps; i++) {
    out.push({ step: i, factor, concentration: conc });
    conc /= factor;
  }
  return out;
}

/** Custom per-step factors (cumulative). */
export function customDilutionSeries(stockConc: number, factors: number[]): DilutionStep[] {
  const out: DilutionStep[] = [];
  let conc = stockConc;
  factors.forEach((factor, idx) => {
    conc = idx === 0 ? stockConc : conc / factors[idx - 1]!;
    out.push({ step: idx + 1, factor, concentration: conc });
  });
  return out;
}

// ── pH calculations ──────────────────────────────────────────────────────────

/** Henderson-Hasselbalch: pH from pKa and the base/acid ratio [A⁻]/[HA]. */
export const hendersonHasselbalch = (pKa: number, ratio: number): number =>
  ratio > 0 ? pKa + Math.log10(ratio) : NaN;

/** Base/acid ratio [A⁻]/[HA] needed to hit a target pH at a given pKa. */
export const baseAcidRatio = (pH: number, pKa: number): number => Math.pow(10, pH - pKa);

export const pHStrongAcid = (concMolPerL: number): number =>
  concMolPerL > 0 ? -Math.log10(concMolPerL) : NaN;

export const pHStrongBase = (concMolPerL: number): number =>
  concMolPerL > 0 ? 14 + Math.log10(concMolPerL) : NaN;

/** Weak acid pH via [H⁺] ≈ √(Ka·C) (valid when Ka ≪ C). */
export function pHWeakAcid(pKa: number, concMolPerL: number): number {
  if (Number.isNaN(concMolPerL) || concMolPerL <= 0) return NaN;
  const ka = Math.pow(10, -pKa);
  return -Math.log10(Math.sqrt(ka * concMolPerL));
}

/** Weak base pH via pOH ≈ ½(pKb − log C), pH = 14 − pOH. */
export function pHWeakBase(pKb: number, concMolPerL: number): number {
  if (Number.isNaN(concMolPerL) || concMolPerL <= 0) return NaN;
  const kb = Math.pow(10, -pKb);
  const poh = -Math.log10(Math.sqrt(kb * concMolPerL));
  return 14 - poh;
}
