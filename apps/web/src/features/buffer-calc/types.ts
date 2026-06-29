// ═══════════════════════════════════════════════════════════════════════════
// BUFFER-CALC — Types
// Buffer solution preparation assistant with inventory link.
//
// AvailableSolution is the orval-generated contract type (AgDR-0080). The buffer
// recipes are static client-side data (not an API resource).
// ═══════════════════════════════════════════════════════════════════════════

/** An available solution from inventory */
export type { AvailableSolutionDto as AvailableSolution } from '@/api/generated/schemas';

/** A common buffer recipe */
export interface BufferRecipe {
  name: string;
  translationKey: string;
  components: { name: string; pKa: number }[];
  phRange: [number, number];
}

/** Predefined buffer recipes */
export const BUFFER_RECIPES: BufferRecipe[] = [
  {
    name: 'Phosphate',
    translationKey: 'bufferCalc.recipes.phosphate',
    components: [{ name: 'Phosphate', pKa: 7.2 }],
    phRange: [5.8, 8.0],
  },
  {
    name: 'Acetate',
    translationKey: 'bufferCalc.recipes.acetate',
    components: [{ name: 'Acetate', pKa: 4.76 }],
    phRange: [3.7, 5.6],
  },
  {
    name: 'Tris',
    translationKey: 'bufferCalc.recipes.tris',
    components: [{ name: 'Tris', pKa: 8.06 }],
    phRange: [7.0, 9.0],
  },
  {
    name: 'Citrate',
    translationKey: 'bufferCalc.recipes.citrate',
    components: [
      { name: 'Citrate (pKa1)', pKa: 3.13 },
      { name: 'Citrate (pKa2)', pKa: 4.76 },
      { name: 'Citrate (pKa3)', pKa: 6.4 },
    ],
    phRange: [2.1, 7.4],
  },
  {
    name: 'HEPES',
    translationKey: 'bufferCalc.recipes.hepes',
    components: [{ name: 'HEPES', pKa: 7.55 }],
    phRange: [6.8, 8.2],
  },
  {
    name: 'Carbonate',
    translationKey: 'bufferCalc.recipes.carbonate',
    components: [
      { name: 'Carbonate (pKa1)', pKa: 6.35 },
      { name: 'Carbonate (pKa2)', pKa: 10.33 },
    ],
    phRange: [5.3, 11.3],
  },
];
