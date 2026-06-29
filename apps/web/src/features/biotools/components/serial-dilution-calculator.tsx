import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';
import { Input, Label } from '@/components/ui';

export function SerialDilutionCalculator() {
  const { t } = useTranslation();
  const [initialConc, setInitialConc] = useState('');
  const [factor, setFactor] = useState('10');
  const [steps, setSteps] = useState('6');

  const dilutions = useMemo(() => {
    const c0 = parseFloat(initialConc);
    const f = parseFloat(factor);
    const n = parseInt(steps, 10);
    if (isNaN(c0) || isNaN(f) || isNaN(n) || c0 <= 0 || f <= 1 || n < 1 || n > 20) return null;

    const result: { step: number; concentration: number; notation: string }[] = [];
    for (let i = 0; i <= n; i++) {
      const conc = c0 / Math.pow(f, i);
      result.push({
        step: i,
        concentration: conc,
        notation:
          i === 0 ? t('biotools.serialDilution.initial') : `1/${Math.pow(f, i).toLocaleString()}`,
      });
    }
    return result;
  }, [initialConc, factor, steps, t]);

  return (
    <FormSection id="serial-dilution" title={t('biotools.serialDilution.title')} delay={3}>
      <p className="mb-4 text-xs text-muted-foreground">
        {t('biotools.serialDilution.description')}
      </p>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.serialDilution.initialConc')}</Label>
          <Input
            type="number"
            min={0}
            step="any"
            value={initialConc}
            onChange={(e) => setInitialConc(e.target.value)}
            placeholder="mol/L"
            className="text-sm"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.serialDilution.factor')}</Label>
          <Input
            type="number"
            min={2}
            step={1}
            value={factor}
            onChange={(e) => setFactor(e.target.value)}
            className="text-sm"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.serialDilution.steps')}</Label>
          <Input
            type="number"
            min={1}
            max={20}
            step={1}
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            className="text-sm"
          />
        </div>
      </div>

      {dilutions && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-border/30">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/20 bg-muted/30">
                <th className="px-3 py-2 text-left font-medium">
                  {t('biotools.serialDilution.stepHeader')}
                </th>
                <th className="px-3 py-2 text-left font-medium">
                  {t('biotools.serialDilution.dilutionHeader')}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {t('biotools.serialDilution.concHeader')}
                </th>
              </tr>
            </thead>
            <tbody>
              {dilutions.map((d) => (
                <tr key={d.step} className="border-b border-border/10 last:border-0">
                  <td className="px-3 py-1.5">{d.step}</td>
                  <td className="px-3 py-1.5 font-mono">{d.notation}</td>
                  <td className="px-3 py-1.5 text-right font-mono">
                    {d.concentration.toExponential(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </FormSection>
  );
}
