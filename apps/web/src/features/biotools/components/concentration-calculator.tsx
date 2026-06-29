import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';
import { Input, Label } from '@/components/ui';

export function ConcentrationCalculator() {
  const { t } = useTranslation();
  const [mass, setMass] = useState('');
  const [volume, setVolume] = useState('');
  const [molarMass, setMolarMass] = useState('');

  const results = useMemo(() => {
    const m = parseFloat(mass);
    const v = parseFloat(volume);
    const mm = parseFloat(molarMass);
    if (isNaN(m) || isNaN(v) || m <= 0 || v <= 0) return null;

    const gPerL = (m / v) * 1000; // mass in g, volume in mL → g/L
    const molPerL = !isNaN(mm) && mm > 0 ? gPerL / mm : null;

    return { gPerL, molPerL };
  }, [mass, volume, molarMass]);

  return (
    <FormSection id="concentration" title={t('biotools.concentration.title')} delay={1}>
      <p className="mb-4 text-xs text-muted-foreground">
        {t('biotools.concentration.description')}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.concentration.mass')}</Label>
          <Input
            type="number"
            min={0}
            step="any"
            value={mass}
            onChange={(e) => setMass(e.target.value)}
            placeholder="g"
            className="text-sm"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.concentration.volume')}</Label>
          <Input
            type="number"
            min={0}
            step="any"
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            placeholder="mL"
            className="text-sm"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.concentration.molarMass')}</Label>
          <Input
            type="number"
            min={0}
            step="any"
            value={molarMass}
            onChange={(e) => setMolarMass(e.target.value)}
            placeholder="g/mol"
            className="text-sm"
          />
        </div>
      </div>

      {results && (
        <div className="mt-4 space-y-1 rounded-lg border border-primary/15 bg-primary/5 p-3">
          <p className="text-xs text-muted-foreground">{t('biotools.common.result')}</p>
          <p className="text-sm font-semibold">{results.gPerL.toPrecision(6)} g/L</p>
          {results.molPerL !== null && (
            <p className="text-sm font-semibold">{results.molPerL.toPrecision(6)} mol/L</p>
          )}
        </div>
      )}
    </FormSection>
  );
}
