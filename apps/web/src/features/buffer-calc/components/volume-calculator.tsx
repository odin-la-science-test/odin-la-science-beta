import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';

import type { BufferRecipe } from '../types';

interface VolumeCalculatorProps {
  recipe: BufferRecipe | null;
  desiredPh: string;
  desiredVolume: string;
  desiredConcentration: string;
}

interface CalculationResult {
  acidVolume: number;
  baseVolume: number;
  waterVolume: number;
  totalVolume: number;
}

export function VolumeCalculator({
  recipe,
  desiredPh,
  desiredVolume,
  desiredConcentration,
}: Readonly<VolumeCalculatorProps>) {
  const { t } = useTranslation();

  const result = useMemo<CalculationResult | null>(() => {
    if (!recipe) return null;
    const ph = parseFloat(desiredPh);
    const totalVol = parseFloat(desiredVolume);
    const conc = parseFloat(desiredConcentration);
    if (isNaN(ph) || isNaN(totalVol) || isNaN(conc) || totalVol <= 0 || conc <= 0) return null;
    if (!recipe.components.length) return null;

    // Use the first (or closest) pKa for Henderson-Hasselbalch
    const pKa = recipe.components.reduce(
      (best, c) => (Math.abs(c.pKa - ph) < Math.abs(best.pKa - ph) ? c : best),
      recipe.components[0]!,
    ).pKa;

    // Henderson-Hasselbalch: pH = pKa + log10([A-]/[HA])
    // ratio = [A-]/[HA] = 10^(pH - pKa)
    const ratio = Math.pow(10, ph - pKa);

    // Total buffer moles = conc * totalVol / 1000 (mL -> L)
    const totalMoles = conc * (totalVol / 1000);

    // [HA] + [A-] = totalMoles, [A-] = ratio * [HA]
    // HA = totalMoles / (1 + ratio)
    const acidMoles = totalMoles / (1 + ratio);
    const baseMoles = totalMoles - acidMoles;

    // Assuming 1 M stock solutions, volume (mL) = moles * 1000
    const acidVolume = acidMoles * 1000;
    const baseVolume = baseMoles * 1000;
    const waterVolume = Math.max(0, totalVol - acidVolume - baseVolume);

    return { acidVolume, baseVolume, waterVolume, totalVolume: totalVol };
  }, [recipe, desiredPh, desiredVolume, desiredConcentration]);

  return (
    <FormSection id="volume-calc" title={t('bufferCalc.sections.volumes')} delay={1}>
      <p className="mb-4 font-mono text-[11px] text-muted-foreground/70">
        pH = pKa + log₁₀([A⁻]/[HA])
      </p>

      {!result ? (
        <p className="text-xs text-muted-foreground">{t('bufferCalc.sections.volumesEmpty')}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border/30">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/30 text-xs text-muted-foreground">
                <th className="px-4 py-2 text-left font-medium">
                  {t('bufferCalc.table.component')}
                </th>
                <th className="px-4 py-2 text-right font-medium">
                  {t('bufferCalc.table.volume')} {'(mL)'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              <tr>
                <td className="px-4 py-2">{t('bufferCalc.table.acidComponent')}</td>
                <td className="px-4 py-2 text-right font-mono">{result.acidVolume.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="px-4 py-2">{t('bufferCalc.table.baseComponent')}</td>
                <td className="px-4 py-2 text-right font-mono">{result.baseVolume.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="px-4 py-2">{t('bufferCalc.table.water')}</td>
                <td className="px-4 py-2 text-right font-mono">{result.waterVolume.toFixed(2)}</td>
              </tr>
              <tr className="bg-primary/5 font-semibold">
                <td className="px-4 py-2">{t('bufferCalc.table.total')}</td>
                <td className="px-4 py-2 text-right font-mono">{result.totalVolume.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {result && result.waterVolume < 0 && (
        <p className="mt-2 text-xs text-destructive">{t('bufferCalc.sections.volumesWarning')}</p>
      )}
    </FormSection>
  );
}
